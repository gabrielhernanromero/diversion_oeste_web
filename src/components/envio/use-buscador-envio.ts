"use client";

import { useState, useTransition, type FormEvent } from "react";
import { trackShippingQuote } from "@/lib/analytics";
import {
  ZONAS,
  getLocalidadEnvio,
  getLocalidadSegunDireccion,
  localidadExacta,
  partidoTexto,
  precioEnvioTexto,
  precioTexto,
  sugerirLocalidades,
  type LocalidadEnvio,
} from "@/lib/envio";
import { buscarDireccion, buscarLocalidad, type AvisoDireccion, type CandidatoDireccion, type OpcionLocalidad } from "./actions";
import { setEnvioElegido } from "./envio-elegido";

export type Seleccion =
  /** Localidad con precio fijo. */
  | { tipo: "envio"; slug: string; direccion?: string; punto?: [number, number] }
  /** Localidad del mapa sin un precio único: falta la dirección. */
  | { tipo: "faltaDireccion"; slug: string; nombre: string; direccion?: undefined; punto?: undefined }
  /** Precio por distancia, o null si queda demasiado lejos y hay que cotizarlo a mano. */
  | { tipo: "distancia"; nombre: string; partido: string; precio: number | null; direccion?: string; punto?: [number, number] };

export type Opcion = { clave: string; titulo: string; detalle: string; seleccion: Seleccion };
export type Opciones = { titulo: string; items: Opcion[]; esDireccion: boolean };

const MENSAJES = {
  sinCoincidencia:
    "No encontramos esa localidad. Probá con calle, número y localidad (por ejemplo, Belgrano 450, Morón) o escribinos y te cotizamos el envío.",
  sinAltura: "Sumale la altura a la calle, por ejemplo: Belgrano 450, Morón.",
  esquina:
    "Las esquinas no las podemos ubicar. Escribí una de las dos calles con la altura aproximada, por ejemplo: Rivadavia 17500, Morón.",
  noEncontrada:
    "No encontramos esa dirección. Revisá cómo está escrita y sumale tu localidad (por ejemplo, Maipú 300, Banfield), o escribinos y te cotizamos.",
  ninguna:
    "Sumale tu localidad a la dirección, por ejemplo: Maipú 300, Banfield. Si ya la pusiste y no aparece, escribinos y te cotizamos el envío.",
  servicio: "No pudimos buscar direcciones en este momento. Escribí el nombre de tu localidad o consultanos por WhatsApp.",
};

function precioEstimadoTexto(precio: number | null): string {
  return precio === null ? "a consultar" : `${precioTexto(precio)} (estimado)`;
}

function opcionDeLocalidad(o: OpcionLocalidad): Opcion[] {
  if (o.tipo === "distancia") {
    return [
      {
        clave: `${o.nombre}|${o.partido}`,
        titulo: o.nombre,
        detalle: `${partidoTexto(o.partido)} · ${precioEstimadoTexto(o.precioEstimado)}`,
        seleccion: { tipo: "distancia", nombre: o.nombre, partido: o.partido, precio: o.precioEstimado },
      },
    ];
  }
  if (o.tipo === "segunDireccion") {
    const l = getLocalidadSegunDireccion(o.slug);
    if (!l) return [];
    return [
      {
        clave: l.slug,
        titulo: l.nombre,
        detalle: `${partidoTexto(l.partido)} · según tu dirección`,
        seleccion: { tipo: "faltaDireccion", slug: l.slug, nombre: l.nombre },
      },
    ];
  }
  const l = getLocalidadEnvio(o.slug);
  if (!l) return [];
  return [
    {
      clave: l.slug,
      titulo: l.nombre,
      detalle: `${partidoTexto(l.partido)} · ${precioEnvioTexto(l.zona)}`,
      seleccion: { tipo: "envio", slug: l.slug },
    },
  ];
}

function opcionDeCandidato(c: CandidatoDireccion): Opcion {
  const localidad = c.slug ? getLocalidadEnvio(c.slug) : undefined;
  // "Banfield (Partido de Lomas de Zamora)", pero "Partido de Quilmes" a secas si no sabemos la localidad.
  const lugar = c.lugar === c.partido && !localidad ? partidoTexto(c.partido) : c.partido === "CABA" && !localidad ? c.lugar : `${c.lugar} (${partidoTexto(c.partido)})`;
  return {
    clave: `${c.punto[0]},${c.punto[1]}`,
    titulo: c.direccion,
    detalle: `${lugar} · ${localidad ? precioEnvioTexto(localidad.zona) : precioEstimadoTexto(c.precioEstimado)}`,
    seleccion: localidad
      ? { tipo: "envio", slug: localidad.slug, direccion: c.direccion, punto: c.punto }
      : { tipo: "distancia", nombre: c.lugar, partido: c.partido, precio: c.precioEstimado, direccion: c.direccion, punto: c.punto },
  };
}

function tituloDeOpciones(aviso: AvisoDireccion | null, cantidad: number): string {
  const unica = cantidad === 1;
  if (aviso?.tipo === "lugarDesconocido") {
    return `No reconocimos «${aviso.lugar}». ¿Tu dirección es ${unica ? "esta" : "alguna de estas"}?`;
  }
  if (aviso?.tipo === "otroLugar") {
    return `No encontramos esa calle en ${aviso.lugar}, pero sí acá. ¿Es ${unica ? "esta" : "alguna de estas"}?`;
  }
  return "Encontramos esa calle en más de un lugar. ¿Cuál es la tuya?";
}

/**
 * Buscador del envío por localidad o dirección: lo usan la calculadora con mapa (EnvioCotizador) y
 * la versión corta de los juegos y el combo (EnvioCompacto).
 */
export function useBuscadorEnvio() {
  const [texto, setTexto] = useState("");
  const [seleccion, setSeleccion] = useState<Seleccion | null>(null);
  const [opciones, setOpciones] = useState<Opciones | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [buscando, startTransition] = useTransition();

  const tieneAltura = /\d/.test(texto);
  const sugerencias =
    !tieneAltura && texto.trim().length >= 2 && !seleccion && !opciones
      ? sugerirLocalidades(texto).slice(0, 6)
      : [];

  function elegir(sel: Seleccion, metodo: "localidad" | "direccion" | "mapa") {
    setSeleccion(sel);
    setOpciones(null);
    setMensaje(null);
    if (sel.tipo === "envio") {
      const l = getLocalidadEnvio(sel.slug);
      if (!l) return;
      setEnvioElegido({ lugar: l.nombre, precio: ZONAS[l.zona].precio, estimado: false });
      trackShippingQuote({ locality: l.nombre, zone: l.zona, method: metodo });
    } else if (sel.tipo === "distancia") {
      setEnvioElegido({ lugar: sel.nombre, precio: sel.precio, estimado: true });
      trackShippingQuote({ locality: sel.nombre, zone: sel.precio === null ? "consultar" : "estimado", method: metodo });
    }
  }

  /** Cambia el texto del buscador; lo que se había encontrado con el texto anterior deja de valer. */
  function escribir(valor: string) {
    setTexto(valor);
    if (seleccion || opciones || mensaje) limpiarResultado();
  }

  function elegirOpcion(opcion: Opcion) {
    elegir(opcion.seleccion, opcion.seleccion.direccion ? "direccion" : "localidad");
  }

  function elegirSugerencia(l: LocalidadEnvio) {
    setTexto(l.nombre);
    elegir({ tipo: "envio", slug: l.slug }, "localidad");
  }

  function ningunaDeEstas() {
    setOpciones(null);
    setMensaje(MENSAJES.ninguna);
  }

  function limpiarResultado() {
    setSeleccion(null);
    setOpciones(null);
    setMensaje(null);
  }

  function buscar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = texto.trim();
    if (q.length < 2) return;
    limpiarResultado();

    const esDireccion = /\d/.test(q);
    const exacta = esDireccion ? undefined : localidadExacta(q);
    if (exacta) {
      elegir({ tipo: "envio", slug: exacta.slug }, "localidad");
      return;
    }
    if (!esDireccion && /\s(y|e|esq\.?|esquina)\s/i.test(` ${q} `)) {
      setMensaje(MENSAJES.esquina);
      return;
    }

    startTransition(async () => {
      try {
        await (esDireccion ? buscarPorDireccion(q) : buscarPorLocalidad(q));
      } catch {
        // Sin conexión o con el servidor caído: que quede un mensaje y no la página de error.
        setMensaje(MENSAJES.servicio);
      }
    });
  }

  async function buscarPorLocalidad(q: string) {
    const resultado = await buscarLocalidad(q);
    if (!resultado.ok) {
      setMensaje(
        resultado.error === "partido"
          ? `En ${resultado.partido} el envío cambia según dónde sea. Escribí tu barrio o localidad (por ejemplo, ${resultado.ejemplo}) o tu dirección con calle y número.`
          : MENSAJES.sinCoincidencia,
      );
      return;
    }
    const items = resultado.opciones.flatMap(opcionDeLocalidad);
    if (items.length === 1) elegir(items[0].seleccion, "localidad");
    else setOpciones({ titulo: "¿Cuál es la tuya?", items, esDireccion: false });
  }

  async function buscarPorDireccion(q: string) {
    const resultado = await buscarDireccion(q);
    if (!resultado.ok) {
      setMensaje(
        resultado.error === "sin_altura" ? MENSAJES.sinAltura : resultado.error === "servicio" ? MENSAJES.servicio : MENSAJES.noEncontrada,
      );
      return;
    }
    const items = resultado.candidatos.map(opcionDeCandidato);
    // Con un aviso, la única opción puede no ser la que buscaba: que la confirme.
    if (items.length === 1 && !resultado.aviso) elegir(items[0].seleccion, "direccion");
    else setOpciones({ titulo: tituloDeOpciones(resultado.aviso, items.length), items, esDireccion: true });
  }

  return {
    texto,
    setTexto,
    escribir,
    seleccion,
    opciones,
    mensaje,
    buscando,
    sugerencias,
    buscar,
    elegir,
    elegirOpcion,
    elegirSugerencia,
    ningunaDeEstas,
    limpiarResultado,
  };
}
