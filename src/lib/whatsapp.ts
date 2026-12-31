import { armarPresupuesto, presupuestoEnTexto, type EnvioElegido, type JuegoPresupuestado } from "@/lib/presupuesto";

// TODO por cliente: reemplazar por el número real de WhatsApp Business antes de lanzar (negocio nuevo, todavía sin número).
const DEFAULT_WHATSAPP_NUMBER = "5491100000000";

function getWhatsAppNumber(): string {
  return process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || DEFAULT_WHATSAPP_NUMBER;
}

export function buildWhatsAppLink(message: string): string {
  return `https://wa.me/${getWhatsAppNumber()}?text=${encodeURIComponent(message)}`;
}

/** Marca que ve el negocio en el chat cuando la consulta viene de una visita de Google Ads. */
export const AD_VISIT_MARK = "· G";

/**
 * Agrega la marca al final de la primera línea del mensaje, no al final: los mensajes terminan
 * en un dato para completar ("Fecha del evento: ") y WhatsApp deja el cursor al final del texto.
 * Si el link ya la tiene, o no es de wa.me, lo devuelve igual.
 */
export function withAdVisitMark(link: string): string {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return link;
  }
  if (url.hostname !== "wa.me") return link;
  const [first, ...rest] = (url.searchParams.get("text") ?? "").split("\n");
  if (first.endsWith(AD_VISIT_MARK)) return link;
  const marked = [`${first} ${AD_VISIT_MARK}`.trimStart(), ...rest].join("\n");
  return `https://wa.me${url.pathname}?text=${encodeURIComponent(marked)}`;
}

// Mensajes pre-armados para los botones de WhatsApp. Terminan pidiendo fecha y zona (los dos
// datos que el negocio necesita para confirmar disponibilidad y traslado) para que el cliente
// los complete en el mismo chat, sin pasar por un formulario antes.
const PEDIDO_DE_DATOS = "\n\nFecha del evento: \nZona / localidad: ";

/** Con el envío ya calculado sabemos la localidad: solo falta la fecha. */
function pedidoDeDatos(envio: EnvioElegido | null): string {
  return envio ? "\n\nFecha del evento: " : PEDIDO_DE_DATOS;
}

export function generalWhatsAppMessage(): string {
  return `¡Hola! Quiero consultar por el alquiler de juegos para mi evento.${PEDIDO_DE_DATOS}`;
}

// Los dos llevan por separado cuánto es de juegos y cuánto de envío (ver lib/presupuesto.ts).
export function gameWhatsAppMessage(game: JuegoPresupuestado, envio: EnvioElegido | null = null): string {
  const detalle = presupuestoEnTexto(armarPresupuesto([game], envio));
  return `¡Hola! Quiero consultar disponibilidad de ${game.name}.\n\n${detalle}${pedidoDeDatos(envio)}`;
}

export function comboWhatsAppMessage(juegos: JuegoPresupuestado[], envio: EnvioElegido | null = null): string {
  const lista = juegos.map((juego) => `• ${juego.name}`).join("\n");
  const detalle = presupuestoEnTexto(armarPresupuesto(juegos, envio));
  return `¡Hola! Armé este combo en la web:\n${lista}\n\n${detalle}${pedidoDeDatos(envio)}`;
}

export function coverageWhatsAppMessage(): string {
  return "¡Hola! Quiero saber si llegan a mi zona.\n\nLocalidad: \nFecha del evento: ";
}

/**
 * Consulta desde la calculadora de envío. Lleva la localidad y el precio que le mostró la web
 * (o que hay que cotizarlo), nunca la dirección exacta: esa la comparte la persona si quiere.
 * `estimado` es para los precios por distancia, que el negocio confirma en el chat.
 */
export function envioWhatsAppMessage(localidad: string, envio: string | null, estimado = false): string {
  const precio = envio === "Sin cargo" ? "es sin cargo" : `es de ${envio}`;
  const detalle = !envio
    ? "¿Me cotizan el envío?"
    : estimado
      ? `Según la web, el envío estimado ${precio}. ¿Me lo confirman?`
      : `Según la web, el envío ${precio}.`;
  return `¡Hola! Quiero alquilar juegos para un evento en ${localidad}. ${detalle}\n\nFecha del evento: \nJuegos que me interesan: `;
}

export type ContactWhatsAppData = {
  name: string;
  phone: string;
  zone: string;
  eventDate?: string;
  games: string[];
  /** Cuánto es de juegos y cuánto de envío, si eligió algún juego. */
  detalle?: string;
  message?: string;
};

export function buildContactWhatsAppMessage(data: ContactWhatsAppData): string {
  const lines = [
    `Hola! Soy ${data.name}.`,
    `Teléfono: ${data.phone}`,
    `Zona: ${data.zone}`,
    data.eventDate ? `Fecha del evento: ${data.eventDate}` : null,
    data.games.length ? `Juegos de interés: ${data.games.join(", ")}` : null,
    data.detalle ? `\n${data.detalle}` : null,
    data.message ? `\nMensaje: ${data.message}` : null,
  ].filter((line): line is string => line !== null);
  return lines.join("\n");
}
