import { calcularPrecioFinal, formatPrecio, getDescuentoPorCantidad } from "@/lib/combo";
import { JUEGOS_CON_FLETE, ZONAS, localidadExacta, precioTexto } from "@/lib/envio";

/**
 * Cuánto es de juegos, cuánto de envío y cuánto en total. Es la misma cuenta para lo que ve el
 * cliente en la web y para el WhatsApp que le llega al negocio, así no pueden decir cosas distintas.
 */

/** Envío ya calculado. Solo la localidad, nunca la dirección. `precio` null = hay que cotizarlo. */
export type EnvioElegido = { lugar: string; precio: number | null; estimado: boolean };

export type JuegoPresupuestado = { slug: string; name: string; precio: number };

export type Presupuesto = {
  cantidad: number;
  precioLista: number;
  descuento: number;
  /** Alquiler de los juegos, con el descuento aplicado. */
  juegos: number;
  /** null si todavía no sabemos la localidad. */
  envio: { lugar: string; monto: number | null; estimado: boolean; texto: string } | null;
  /** Hay un juego que viaja en flete además de los que van con el envío común. */
  fleteAparte: boolean;
  /** null mientras falte el envío o haya que cotizarlo. */
  total: { rotulo: string; monto: number } | null;
};

export function armarPresupuesto(juegos: JuegoPresupuestado[], envio: EnvioElegido | null): Presupuesto {
  const precioLista = juegos.reduce((suma, juego) => suma + juego.precio, 0);
  const descuento = getDescuentoPorCantidad(juegos.length);
  const precioJuegos = calcularPrecioFinal(precioLista, descuento);

  const conFlete = juegos.filter((juego) => JUEGOS_CON_FLETE.includes(juego.slug)).length;
  const soloFlete = conFlete > 0 && conFlete === juegos.length;
  const fleteAparte = conFlete > 0 && !soloFlete;

  const base = { cantidad: juegos.length, precioLista, descuento, juegos: precioJuegos, fleteAparte };
  if (!envio) return { ...base, envio: null, total: null };

  const monto = soloFlete ? null : envio.precio;
  const texto =
    monto === null
      ? soloFlete
        ? "A cotizar, va en flete"
        : "A cotizar"
      : `${precioTexto(monto)}${envio.estimado && monto > 0 ? " (estimado)" : ""}`;

  return {
    ...base,
    envio: { lugar: envio.lugar, monto, estimado: envio.estimado && monto !== null, texto },
    total:
      monto === null
        ? null
        : {
            rotulo: fleteAparte ? "Total sin el flete del pool" : envio.estimado ? "Total estimado" : "Total",
            monto: precioJuegos + monto,
          },
  };
}

/** El envío para una zona escrita a mano (formulario de contacto), solo si es una localidad con precio fijo. */
export function envioDeZonaEscrita(zona: string): EnvioElegido | null {
  const localidad = localidadExacta(zona);
  return localidad ? { lugar: localidad.nombre, precio: ZONAS[localidad.zona].precio, estimado: false } : null;
}

/** El detalle en texto, para el WhatsApp. Los asteriscos son la negrita de WhatsApp. */
export function presupuestoEnTexto(p: Presupuesto): string {
  const detalleJuegos = p.descuento > 0 ? `6 hs, con ${p.descuento}% de descuento` : "6 hs";
  return [
    `Alquiler ${p.cantidad === 1 ? "del juego" : "de los juegos"}: $${formatPrecio(p.juegos)} (${detalleJuegos})`,
    p.envio ? `Envío a ${p.envio.lugar}: ${p.envio.texto.charAt(0).toLowerCase()}${p.envio.texto.slice(1)}` : "Envío: a confirmar según mi localidad",
    p.envio && p.fleteAparte ? "Flete de la mesa de pool: a cotizar" : null,
    p.total ? `*${p.total.rotulo}: $${formatPrecio(p.total.monto)}*` : null,
  ]
    .filter((linea) => linea !== null)
    .join("\n");
}
