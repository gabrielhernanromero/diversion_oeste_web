import "server-only";
import { precioPorDistancia, type LimitesKm } from "@/lib/envio";

/**
 * Envío estimado por distancia en auto, para las direcciones que no están en una localidad con
 * precio fijo.
 *
 * La distancia nunca sale de este archivo: al navegador llega solo el precio. Se mide desde un
 * punto de referencia cercano a la base, que vive en las variables de entorno junto con los límites
 * de cada zona (el repo es público):
 *
 *   ENVIO_BASE        "lat,lon" de una esquina cercana, NO la dirección exacta
 *   ENVIO_LIMITES_KM  hasta dónde llegan las zonas 0 a 3 y, último, el tope para estimar
 *   ORS_API_KEY       clave de OpenRouteService. Sin ella se aproxima en línea recta
 *
 * Si faltan las dos primeras, no se estima nada y el sitio sigue ofreciendo cotizar por WhatsApp.
 */

// Desde el 25/11/2026 es el único host: api.openrouteservice.org dejó de existir.
const ORS_URL = "https://api.heigit.org/openrouteservice/v2/directions/driving-car";
const ORS_TIMEOUT_MS = 5000;

// Cuánto más larga es la ruta en auto que la línea recta en el oeste y sur del GBA. Se ajustó con
// las distancias que midió el cliente; alcanza como respaldo, con un error típico cercano al 7%.
const FACTOR_RUTA = 1.25;

type Punto = [lon: number, lat: number];
type Config = { base: Punto; limites: LimitesKm };

function leerConfig(): Config | null {
  const { ENVIO_BASE, ENVIO_LIMITES_KM } = process.env;
  if (!ENVIO_BASE || !ENVIO_LIMITES_KM) return null;

  const [lat, lon] = ENVIO_BASE.split(",").map(Number);
  const limites = ENVIO_LIMITES_KM.split(",").map(Number);
  const baseValida = lat > -36 && lat < -33 && lon > -60 && lon < -57;
  const limitesValidos = limites.length === 5 && limites.every((km, i) => km > (limites[i - 1] ?? 0));
  if (!baseValida || !limitesValidos) {
    // Sin los valores: los logs no tienen que mostrar la ubicación.
    console.error("[envio] ENVIO_BASE o ENVIO_LIMITES_KM tienen un formato inválido; no se estima el envío.");
    return null;
  }
  return { base: [lon, lat], limites: limites as unknown as LimitesKm };
}

/** ~100 m de precisión: a OpenRouteService no le mandamos la ubicación exacta de nadie. */
function redondear([lon, lat]: Punto): Punto {
  return [Math.round(lon * 1000) / 1000, Math.round(lat * 1000) / 1000];
}

function kmEnLineaRecta([lon1, lat1]: Punto, [lon2, lat2]: Punto): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

/** Ruta más corta en auto y sin peajes (la tarifa no los contempla), o null si el servicio falla. */
async function kmEnAuto(origen: Punto, destino: Punto): Promise<number | null> {
  const clave = process.env.ORS_API_KEY;
  if (!clave) return null;
  try {
    const res = await fetch(ORS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: clave },
      body: JSON.stringify({
        coordinates: [origen, destino],
        preference: "shortest",
        units: "km",
        instructions: false,
        geometry: false,
        options: { avoid_features: ["tollways"] },
      }),
      signal: AbortSignal.timeout(ORS_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`[envio] OpenRouteService respondió ${res.status}; se usa la distancia aproximada.`);
      return null;
    }
    const datos = (await res.json()) as { routes?: { summary?: { distance?: number } }[] };
    const km = datos.routes?.[0]?.summary?.distance;
    return typeof km === "number" && Number.isFinite(km) ? km : null;
  } catch {
    console.error("[envio] OpenRouteService no respondió; se usa la distancia aproximada.");
    return null;
  }
}

/** Precio estimado del envío hasta un punto, o null si hay que cotizarlo a mano. */
export async function estimarEnvio(punto: Punto): Promise<number | null> {
  const config = leerConfig();
  if (!config) return null;

  const origen = redondear(config.base);
  const destino = redondear(punto);
  const recta = kmEnLineaRecta(origen, destino);
  // La ruta nunca es más corta que la línea recta: si ya pasa el tope, no hace falta consultarla.
  if (recta > config.limites[4]) return null;

  const ruta = await kmEnAuto(origen, destino);
  return precioPorDistancia(ruta ?? recta * FACTOR_RUTA, config.limites);
}
