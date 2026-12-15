"use server";

import { z } from "zod";
import { getLocalidadEnvio, getLocalidadSegunDireccion, normalizar } from "@/lib/envio";
import { estimarEnvio } from "@/lib/envio-distancia";
import { localidadEnPunto } from "@/lib/envio-geo";
import { buscarLugares, ejemploDePartido, lugaresEnTexto, type Lugar } from "@/lib/envio-lugares";

/**
 * Ubica una dirección ("Belgrano 450", "Maipú 300, Banfield") con la API Georef del Estado
 * argentino (apis.datos.gob.ar, gratis y sin clave, interpola la altura sobre las calles del INDEC)
 * y la cruza con los polígonos de las localidades para saber el precio del envío. Si no cae en
 * ninguna con precio fijo, se estima por distancia (src/lib/envio-distancia.ts).
 *
 * Son server actions (POST) y no rutas GET a propósito: la dirección de la persona no queda en
 * URLs, logs de acceso ni caché. Tampoco se guarda ni se manda a Analytics.
 */

const GEOREF_URL = "https://apis.datos.gob.ar/georef/api/direcciones";

// Donde buscamos la calle si no dicen la localidad. Georef necesita el partido para no confundir el
// "Belgrano 450" de Morón con el de Tres Arroyos; por eso se consulta en todos a la vez y se
// muestran las opciones. Fuera de acá hace falta que la persona nombre su localidad.
const PARTIDOS_CERCANOS = ["Morón", "Ituzaingó", "Hurlingham", "La Matanza", "Merlo", "Tres de Febrero", "Moreno", "CABA"];
const MAX_CANDIDATOS = 6;
const MAX_LOCALIDADES = 8;
// Una calle se repite en varias localidades del mismo partido: nos quedamos con la que está a menos
// de esta distancia del centro de la localidad que escribieron.
const RADIO_LOCALIDAD_KM = 3.5;

// Palabras que no identifican la calle: títulos y prefijos que Georef abrevia distinto ("Almirante
// Brown" figura como "ALMTE GUILLERMO BROWN").
const PALABRAS_GENERICAS = new Set([
  "av", "avda", "avenida", "calle", "pasaje", "pje", "diagonal", "boulevard", "bv", "camino", "ruta",
  "de", "del", "la", "las", "los", "el", "y",
  "gral", "general", "pte", "pres", "presidente", "dr", "doctor", "ing", "ingeniero", "cnel", "coronel",
  "tte", "teniente", "alte", "almte", "almirante", "cap", "capitan", "comodoro", "gob", "gobernador",
  "san", "santa", "santo", "fray", "padre", "monseñor", "mons", "intendente", "int",
]);

// Lo que suele acompañar a una dirección sin ser una localidad.
const PALABRAS_SIN_LUGAR = new Set([
  "piso", "depto", "departamento", "dpto", "timbre", "casa", "lote", "manzana", "torre", "edificio", "planta",
  "baja", "alta", "fondo", "frente", "local", "barrio", "partido", "localidad", "provincia", "pcia", "prov",
  "buenos", "aires", "argentina", "gran", "conurbano", "zona", "oeste",
]);

const entradaSchema = z.string().trim().min(2).max(120);

export type CandidatoDireccion = {
  /** Dirección tal como la reconoce Georef, en minúsculas prolijas ("Gral. Manuel Belgrano 450"). */
  direccion: string;
  partido: string;
  /** Localidad, barrio o partido para mostrar ("Banfield", "Capital Federal"). */
  lugar: string;
  /** Localidad con envío fijo donde cae el punto, o null si se estima por distancia. */
  slug: string | null;
  /** Solo sin precio fijo: estimado en pesos, o null si hay que cotizarlo a mano. */
  precioEstimado: number | null;
  punto: [number, number];
};

/** Por qué las opciones pueden no ser lo que buscaba: no conocemos el lugar, o ahí no está esa calle. */
export type AvisoDireccion = { tipo: "lugarDesconocido" | "otroLugar"; lugar: string };

export type ResultadoDireccion =
  | { ok: true; candidatos: CandidatoDireccion[]; aviso: AvisoDireccion | null }
  | { ok: false; error: "sin_altura" | "no_encontrada" | "servicio" };

export type OpcionLocalidad =
  | { tipo: "fijo"; slug: string }
  | { tipo: "segunDireccion"; slug: string }
  | { tipo: "distancia"; nombre: string; partido: string; precioEstimado: number | null };

export type ResultadoLocalidad =
  | { ok: true; opciones: OpcionLocalidad[] }
  | { ok: false; error: "no_encontrada" }
  /** Escribió un partido entero: hay que saber la localidad. */
  | { ok: false; error: "partido"; partido: string; ejemplo: string };

type GeorefDireccion = {
  calle?: { nombre?: string | null };
  altura?: { valor?: number | string | null };
  departamento?: { nombre?: string | null };
  ubicacion?: { lat?: number | null; lon?: number | null };
};

type GeorefRespuesta = { resultados?: { direcciones?: GeorefDireccion[] }[] };

/** "Av. Rivadavia 17.000, Haedo" → { calle: "Av. Rivadavia", altura: 17000, resto: "Haedo" }. */
function separarDireccion(texto: string): { calle: string; altura: number; resto: string } | null {
  const limpio = texto
    .replace(/(\d)\.(\d{3})\b/g, "$1$2")
    .replace(/\b(n[°ºro.]*|nro\.?|numero|número|al)\s+(?=\d)/gi, "")
    .trim();
  const match = limpio.match(/^(.+?)\s+(\d{1,5})(?!\d)/);
  if (!match) return null;
  // "Banfield, Maipú 300": lo que está antes de la última coma es el lugar, no la calle.
  const partes = match[1].replace(/[,;\s]+$/, "").split(/[,;]/);
  const calle = (partes.pop() ?? "").trim();
  const altura = Number(match[2]);
  if (calle.length < 2 || !Number.isFinite(altura) || altura <= 0) return null;
  const resto = [limpio.slice(match[0].length), ...partes]
    .join(", ")
    .replace(/\b(entre|e\/|esq|esquina)\b[^,;]*/gi, "")
    .replace(/^[\s,;.-]+|[\s,;.-]+$/g, "");
  return { calle, altura, resto };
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

function partidoDe(lugar: Lugar): string {
  return lugar.tipo === "fijo" || lugar.tipo === "segunDireccion" ? lugar.localidad.partido : lugar.partido;
}

function nombreDe(lugar: Lugar): string {
  if (lugar.tipo === "partido") return nombrePartido(lugar.partido);
  return lugar.tipo === "distancia" ? lugar.nombre : lugar.localidad.nombre;
}

function nombrePartido(partido: string): string {
  return partido === "CABA" ? "Capital Federal" : partido;
}

/** Distancia en km, suficiente para comparar puntos del GBA. */
function km([lon1, lat1]: [number, number], [lon2, lat2]: [number, number]): number {
  return Math.hypot((lon1 - lon2) * 91.5, (lat1 - lat2) * 110.5);
}

type Ubicada = Omit<CandidatoDireccion, "precioEstimado">;

/** Busca la calle en cada partido, o null si Georef no responde. */
async function ubicar(calle: string, altura: number, partidos: string[]): Promise<Ubicada[] | null> {
  const direccion = `${calle} ${altura}`;
  const campos = "ubicacion,calle.nombre,altura.valor,departamento.nombre";
  const direcciones = partidos.map((partido) =>
    partido === "CABA"
      ? { direccion, provincia: "Ciudad Autónoma de Buenos Aires", max: 4, campos }
      : { direccion, provincia: "Buenos Aires", departamento: partido, max: 4, campos },
  );

  let datos: GeorefRespuesta;
  try {
    const res = await fetch(GEOREF_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ direcciones }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    datos = (await res.json()) as GeorefRespuesta;
  } catch {
    return null;
  }

  const clave = palabrasClave(calle);
  const ubicadas: Ubicada[] = [];
  (datos.resultados ?? []).forEach((resultado, i) => {
    const partido = partidos[i];
    for (const d of resultado.direcciones ?? []) {
      const lat = d.ubicacion?.lat;
      const lon = d.ubicacion?.lon;
      const nombre = d.calle?.nombre ?? "";
      if (typeof lat !== "number" || typeof lon !== "number" || !coincideCalle(clave, nombre)) continue;
      // Georef busca el partido por parecido: "Pilar" también trae direcciones de "Pila".
      if (partido !== "CABA" && normalizar(d.departamento?.nombre ?? partido) !== normalizar(partido)) continue;
      const slug = localidadEnPunto(lon, lat);
      const fija = slug ? getLocalidadEnvio(slug) : undefined;
      const segunDireccion = slug ? getLocalidadSegunDireccion(slug) : undefined;
      ubicadas.push({
        direccion: prolijo(`${nombre} ${d.altura?.valor ?? altura}`),
        partido,
        lugar: fija?.nombre ?? segunDireccion?.nombre ?? nombrePartido(partido),
        slug: fija?.slug ?? null,
        punto: [lon, lat],
      });
    }
  });
  return ubicadas;
}

/**
 * Las direcciones que están en alguno de los lugares que escribió la persona o, si no hay, las del
 * mismo partido. Estas últimas no son `exactas`: si puso "Castelar" y la calle está en Morón, el
 * precio puede ser otro y conviene que confirme.
 */
function filtrarPorLugar(ubicadas: Ubicada[], lugares: Lugar[]): { enElLugar: Ubicada[]; exactas: boolean } {
  const enLocalidad = ubicadas.flatMap((u) => {
    for (const lugar of lugares) {
      if (lugar.tipo === "fijo" && u.slug === lugar.localidad.slug) return [u];
      if (lugar.tipo === "segunDireccion" && u.lugar === lugar.localidad.nombre) return [u];
      if (lugar.tipo === "distancia" && lugar.centro && u.partido === lugar.partido && km(u.punto, lugar.centro) <= RADIO_LOCALIDAD_KM) {
        return [u.slug ? u : { ...u, lugar: lugar.nombre }];
      }
    }
    return [];
  });
  if (enLocalidad.length) return { enElLugar: enLocalidad, exactas: true };
  const partidos = new Set(lugares.map(partidoDe));
  return { enElLugar: ubicadas.filter((u) => partidos.has(u.partido)), exactas: lugares.some((l) => l.tipo === "partido") };
}

export async function buscarDireccion(texto: string): Promise<ResultadoDireccion> {
  const parsed = entradaSchema.safeParse(texto);
  if (!parsed.success) return { ok: false, error: "no_encontrada" };

  const partes = separarDireccion(parsed.data);
  if (!partes) return { ok: false, error: "sin_altura" };

  const lugares = lugaresEnTexto(partes.resto);
  const partidosPedidos = [...new Set(lugares.map(partidoDe))];
  const esLejos = partidosPedidos.length > 0 && partidosPedidos.every((p) => !PARTIDOS_CERCANOS.includes(p));
  // Si nombró un lugar de Zona Oeste igual buscamos en toda la zona: mucha gente escribe la
  // localidad de al lado o una que queda cruzando el límite del partido.
  const partidos = esLejos ? partidosPedidos : [...new Set([...PARTIDOS_CERCANOS, ...partidosPedidos])];

  const ubicadas = await ubicar(partes.calle, partes.altura, partidos);
  if (!ubicadas) return { ok: false, error: "servicio" };

  let elegidas = ubicadas;
  let aviso: AvisoDireccion | null = null;
  if (lugares.length) {
    const { enElLugar, exactas } = filtrarPorLugar(ubicadas, lugares);
    if (enElLugar.length) elegidas = enElLugar;
    if (!enElLugar.length || !exactas) aviso = { tipo: "otroLugar", lugar: nombreDe(lugares[0]) };
  } else if (normalizar(partes.resto).split(" ").some((p) => p.length >= 4 && !/\d/.test(p) && !PALABRAS_SIN_LUGAR.has(p))) {
    aviso = { tipo: "lugarDesconocido", lugar: partes.resto };
  }

  // Una misma calle puede tener dos tramos con esa altura en la misma localidad: para quien elige da
  // igual cuál, así que mostramos uno solo.
  const unicas = elegidas.filter((u, i) => i === elegidas.findIndex((o) => o.direccion === u.direccion && o.lugar === u.lugar));
  if (unicas.length === 0) return { ok: false, error: "no_encontrada" };

  // Primero las que tienen precio fijo (de la más barata a la más cara), después las estimadas.
  const zona = (u: Ubicada) => (u.slug ? (getLocalidadEnvio(u.slug)?.zona ?? 9) : 9);
  const visibles = unicas.sort((a, b) => zona(a) - zona(b)).slice(0, MAX_CANDIDATOS);

  const candidatos = await Promise.all(
    visibles.map(async (u) => ({ ...u, precioEstimado: u.slug ? null : await estimarEnvio(u.punto) })),
  );
  return { ok: true, candidatos, aviso };
}

/** Para quien escribe solo su localidad, sin dirección: "Banfield", "Caballito". */
export async function buscarLocalidad(texto: string): Promise<ResultadoLocalidad> {
  const parsed = entradaSchema.safeParse(texto);
  if (!parsed.success) return { ok: false, error: "no_encontrada" };

  const lugares = buscarLugares(parsed.data);
  if (lugares.length === 0) return { ok: false, error: "no_encontrada" };
  if (lugares[0].tipo === "partido") {
    const { partido } = lugares[0];
    return { ok: false, error: "partido", partido: nombrePartido(partido), ejemplo: ejemploDePartido(partido) };
  }

  const opciones = await Promise.all(
    lugares.slice(0, MAX_LOCALIDADES).map(async (lugar): Promise<OpcionLocalidad[]> => {
      if (lugar.tipo === "fijo" || lugar.tipo === "segunDireccion") return [{ tipo: lugar.tipo, slug: lugar.localidad.slug }];
      if (lugar.tipo === "partido") return [];
      const precioEstimado = lugar.precioEstimado ?? (lugar.centro ? await estimarEnvio(lugar.centro) : null);
      return [{ tipo: "distancia", nombre: lugar.nombre, partido: lugar.partido, precioEstimado }];
    }),
  );
  return { ok: true, opciones: opciones.flat() };
}
