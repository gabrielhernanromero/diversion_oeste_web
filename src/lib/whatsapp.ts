import { formatPrecio } from "@/lib/combo";

// TODO por cliente: reemplazar por el número real de WhatsApp Business antes de lanzar (negocio nuevo, todavía sin número).
const DEFAULT_WHATSAPP_NUMBER = "5491100000000";

function getWhatsAppNumber(): string {
  return process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || DEFAULT_WHATSAPP_NUMBER;
}

export function buildWhatsAppLink(message: string): string {
  return `https://wa.me/${getWhatsAppNumber()}?text=${encodeURIComponent(message)}`;
}

// Mensajes pre-armados para los botones de WhatsApp. Terminan pidiendo fecha y zona (los dos
// datos que el negocio necesita para confirmar disponibilidad y traslado) para que el cliente
// los complete en el mismo chat, sin pasar por un formulario antes.
const PEDIDO_DE_DATOS = "\n\nFecha del evento: \nZona / localidad: ";

export function generalWhatsAppMessage(): string {
  return `¡Hola! Quiero consultar por el alquiler de juegos para mi evento.${PEDIDO_DE_DATOS}`;
}

export function gameWhatsAppMessage(game: { name: string; precio: number }): string {
  return `¡Hola! Quiero consultar disponibilidad de ${game.name} ($${formatPrecio(game.precio)} por 6 hs).${PEDIDO_DE_DATOS}`;
}

export function comboWhatsAppMessage(gameNames: string[], precioFinal: number, descuento: number): string {
  const lista = gameNames.map((name) => `• ${name}`).join("\n");
  const precio = `$${formatPrecio(precioFinal)} por 6 hs${descuento > 0 ? ` (con ${descuento}% de descuento)` : ""}`;
  return `¡Hola! Armé este combo en la web:\n${lista}\nPrecio: ${precio}.${PEDIDO_DE_DATOS}`;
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
  message?: string;
};

export function buildContactWhatsAppMessage(data: ContactWhatsAppData): string {
  const lines = [
    `Hola! Soy ${data.name}.`,
    `Teléfono: ${data.phone}`,
    `Zona: ${data.zone}`,
    data.eventDate ? `Fecha del evento: ${data.eventDate}` : null,
    data.games.length ? `Juegos de interés: ${data.games.join(", ")}` : null,
    data.message ? `Mensaje: ${data.message}` : null,
  ].filter((line): line is string => line !== null);
  return lines.join("\n");
}
