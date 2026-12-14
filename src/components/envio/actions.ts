"use server";

import { z } from "zod";
import { buscarLocalidades, getLocalidadEnvio, normalizar } from "@/lib/envio";
import { localidadEnPunto } from "@/lib/envio-geo";

/**
 * Ubica una dirección ("Belgrano 450", "Av. Rivadavia 17.000, Haedo") con la API Georef del
 * Estado argentino (apis.datos.gob.ar, gratis y sin clave, interpola la altura sobre las calles
 * del INDEC) y la cruza con los polígonos de las localidades para saber el precio del envío.
 *
 * Es una server action (POST) y no una ruta GET a propósito: la dirección de la persona no queda
 * en URLs, logs de acceso ni caché. Tampoco se guarda ni se manda a Analytics.
 */

const GEOREF_URL = "https://apis.datos.gob.ar/georef/api/direcciones";

// Partidos donde buscamos la calle. Georef necesita el partido para no confundir el "Belgrano 450"
// de Morón con el de Tres Arroyos; por eso se consulta en todos a la vez y se muestran las opciones.
const PARTIDOS_BUSQUEDA = ["Morón", "Ituzaingó", "Hurlingham", "La Matanza", "Merlo", "Tres de Febrero", "Moreno"];
const MAX_CANDIDATOS = 6;

// Palabras que no identifican la calle: títulos y prefijos que Georef abrevia distinto ("Almirante
// Brown" figura como "ALMTE GUILLERMO BROWN").
const PALABRAS_GENERICAS = new Set([
  "av", "avda", "avenida", "calle", "pasaje", "pje", "diagonal", "boulevard", "bv", "camino", "ruta",
  "de", "del", "la", "las", "los", "el", "y",
  "gral", "general", "pte", "pres", "presidente", "dr", "doctor", "ing", "ingeniero", "cnel", "coronel",
  "tte", "teniente", "alte", "almte", "almirante", "cap", "capitan", "comodoro", "gob", "gobernador",
  "san", "santa", "santo", "fray", "padre", "monseñor", "mons", "intendente", "int",
]);

const entradaSchema = z.string().trim().min(3).max(120);

export type CandidatoDireccion = {
  /** Dirección tal como la reconoce Georef, en minúsculas prolijas ("Grl Manuel Belgrano 450"). */
  direccion: string;
  partido: string;
  /** Localidad con envío fijo donde cae el punto, o null si queda fuera (se cotiza). */
  slug: string | null;
  punto: [number, number];
};

export type ResultadoDireccion =
  | { ok: true; candidatos: CandidatoDireccion[] }
  | { ok: false; error: "sin_altura" | "no_encontrada" | "servicio" };

type GeorefDireccion = {
  nomenclatura?: string;
  calle?: { nombre?: string | null };
  altura?: { valor?: number | string | null };
  departamento?: { nombre?: string | null };
  ubicacion?: { lat?: number | null; lon?: number | null };
};

type GeorefRespuesta = { resultados?: { direcciones?: GeorefDireccion[] }[] };

/** "Av. Rivadavia 17.000, Haedo" → { calle: "Av. Rivadavia", altura: 17000 }. */
function separarCalleYAltura(texto: string): { calle: string; altura: number } | null {
  const limpio = texto
    .replace(/(\d)\.(\d{3})\b/g, "$1$2")
    .replace(/\b(n[°ºro.]*|nro\.?|numero|número|al)\s+(?=\d)/gi, "")
    .trim();
  const match = limpio.match(/^(.+?)\s+(\d{1,5})(?!\d)/);
  if (!match) return null;
  const calle = match[1].replace(/[,;]+$/, "").trim();
  const altura = Number(match[2]);
  if (calle.length < 2 || !Number.isFinite(altura) || altura <= 0) return null;
  return { calle, altura };
}

function palabrasClave(calle: string): string[] {
  return normalizar(calle)
    .split(" ")
    .filter((p) => p.length >= 3 && !PALABRAS_GENERICAS.has(p) && !/^\d+$/.test(p));
}

/** Georef devuelve calles parecidas ("Fray Luis Beltrán" para "Belgrano"): nos quedamos con las que comparten una palabra. */
function coincideCalle(clave: string[], nombreGeoref: string): boolean {
  if (clave.length === 0) return true;
  const palabras = normalizar(nombreGeoref).split(" ");
  return clave.some((c) => palabras.some((p) => p === c || (c.length >= 5 && p.startsWith(c))));
}

const MINUSCULAS = new Set(["de", "del", "la", "las", "los", "y", "e"]);
const ABREVIATURAS: Record<string, string> = { av: "Av.", grl: "Gral.", gral: "Gral.", pte: "Pte.", dr: "Dr.", ing: "Ing.", almte: "Alte.", cnel: "Cnel." };
/** "GRL MANUEL BELGRANO 450" → "Gral. Manuel Belgrano 450". */
function prolijo(texto: string): string {
  return texto
    .toLowerCase()
    .split(" ")
    .map((p, i) => ABREVIATURAS[p] ?? (i > 0 && MINUSCULAS.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(" ");
}

export async function buscarDireccion(texto: string): Promise<ResultadoDireccion> {
  const parsed = entradaSchema.safeParse(texto);
  if (!parsed.success) return { ok: false, error: "no_encontrada" };

  const partes = separarCalleYAltura(parsed.data);
  if (!partes) return { ok: false, error: "sin_altura" };

  const direccion = `${partes.calle} ${partes.altura}`;
  const campos = "nomenclatura,ubicacion,calle.nombre,altura.valor,departamento.nombre";
  const consultas = [
    ...PARTIDOS_BUSQUEDA.map((departamento) => ({ direccion, provincia: "Buenos Aires", departamento, max: 3, campos })),
    { direccion, provincia: "Ciudad Autónoma de Buenos Aires", max: 3, campos },
  ];

  let datos: GeorefRespuesta;
  try {
    const res = await fetch(GEOREF_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ direcciones: consultas }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, error: "servicio" };
    datos = (await res.json()) as GeorefRespuesta;
  } catch {
    return { ok: false, error: "servicio" };
  }

  const clave = palabrasClave(partes.calle);
  const vistos = new Set<string>();
  let candidatos: CandidatoDireccion[] = [];

  (datos.resultados ?? []).forEach((resultado, i) => {
    const partido = i < PARTIDOS_BUSQUEDA.length ? PARTIDOS_BUSQUEDA[i] : "CABA";
    for (const d of resultado.direcciones ?? []) {
      const lat = d.ubicacion?.lat;
      const lon = d.ubicacion?.lon;
      const calle = d.calle?.nombre ?? "";
      if (typeof lat !== "number" || typeof lon !== "number" || !coincideCalle(clave, calle)) continue;
      const direccionProlija = prolijo(`${calle} ${d.altura?.valor ?? partes.altura}`);
      const slug = localidadEnPunto(lon, lat);
      // Una misma calle puede tener dos tramos con esa altura en la misma localidad: para quien
      // elige da igual cuál, así que mostramos uno solo.
      const id = `${direccionProlija}|${slug ?? partido}`;
      if (vistos.has(id)) continue;
      vistos.add(id);
      candidatos.push({ direccion: direccionProlija, partido, slug, punto: [lon, lat] });
    }
  });

  if (candidatos.length === 0) return { ok: false, error: "no_encontrada" };

  // Si escribió la localidad o el partido ("..., Castelar"), priorizamos esas opciones.
  const pistas = buscarLocalidades(parsed.data.slice(parsed.data.search(/\d/)));
  if (pistas.length) {
    const slugs = new Set(pistas.flatMap((p) => (p.tipo === "envio" ? [p.localidad.slug] : [])));
    const partidos = new Set(pistas.map((p) => (p.tipo === "envio" ? p.localidad.partido : p.partido)));
    const porLocalidad = candidatos.filter((c) => c.slug && slugs.has(c.slug));
    const porPartido = candidatos.filter((c) => partidos.has(c.partido));
    if (porLocalidad.length) candidatos = porLocalidad;
    else if (porPartido.length) candidatos = porPartido;
  }

  // Primero las que tienen precio fijo (de la más barata a la más cara), después las que se cotizan.
  const zona = (c: CandidatoDireccion) => (c.slug ? (getLocalidadEnvio(c.slug)?.zona ?? 9) : 9);
  candidatos.sort((a, b) => zona(a) - zona(b));

  return { ok: true, candidatos: candidatos.slice(0, MAX_CANDIDATOS) };
}
