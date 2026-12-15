type GtagWindow = Window & { gtag?: (command: "event", name: string, params?: Record<string, unknown>) => void };

/**
 * Evento de GA4. Si GA no cargó (sin consentimiento o sin NEXT_PUBLIC_GA_ID) no hace nada.
 * `generate_lead` es el evento recomendado por Google para marcarlo como conversión.
 */
export function trackEvent(name: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  (window as GtagWindow).gtag?.("event", name, params);
}

/** Dónde está el botón de WhatsApp que se tocó: sirve para comparar qué ubicación consigue más consultas. */
export type WhatsAppLocation =
  | "hero"
  | "navbar"
  | "mobile_menu"
  | "float"
  | "cta_band"
  | "game_card"
  | "game_page"
  | "combo"
  | "combo_bar"
  | "coverage"
  | "envio"
  | "footer";

/**
 * Clic en un botón de WhatsApp (abre el chat con el mensaje pre-armado). Es el paso medible más
 * cercano a la consulta: que el cliente después envíe el mensaje solo se ve en WhatsApp. Conviene
 * marcarlo como evento clave en GA4. `value` se manda solo cuando hay un precio concreto (combo o juego).
 */
export function trackWhatsAppClick(params: { location: WhatsAppLocation; games?: string[]; value?: number }) {
  trackEvent("whatsapp_click", {
    location: params.location,
    ...(params.games?.length ? { games: params.games.join(", "), games_count: params.games.length } : {}),
    ...(params.value ? { value: params.value, currency: "ARS" } : {}),
  });
}

/**
 * Cotización de envío mostrada en la calculadora. Manda la localidad y la zona (nunca la
 * dirección) para ver desde dónde consulta la gente y cuánto pesa cada zona. "estimado" es un precio
 * por distancia; "consultar", que la web no pudo dar ninguno.
 */
export function trackShippingQuote(params: { locality: string; zone: number | "estimado" | "consultar"; method: "localidad" | "direccion" | "mapa" }) {
  trackEvent("shipping_quote", { locality: params.locality, zone: String(params.zone), method: params.method });
}
