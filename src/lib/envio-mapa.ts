/**
 * Proyección al mapa de /zona-de-cobertura. Va aparte de envio-geo.ts para que el navegador
 * pueda ubicar el pin sin descargar los polígonos (esos se usan solo en el servidor).
 */

/**
 * Encuadre exacto de public/mapa/zona-oeste.webp (Web Mercator, sin rotación). Si se vuelve a
 * renderizar la imagen, estos valores salen del mismo render (map.getBounds()).
 */
export const MAPA = {
  ancho: 2400,
  alto: 1960,
  oeste: -58.81886246737015,
  este: -58.469817532628696,
  norte: -34.55340812984437,
  sur: -34.78784589426436,
} as const;

function mercatorY(lat: number): number {
  const rad = (lat * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + rad / 2));
}

/** Si el punto [lon, lat] entra en el encuadre del mapa. */
export function dentroDelMapa(lon: number, lat: number): boolean {
  return lon > MAPA.oeste && lon < MAPA.este && lat > MAPA.sur && lat < MAPA.norte;
}

/** Coordenadas [lon, lat] → píxeles dentro de la imagen del mapa. */
export function proyectar(lon: number, lat: number): [number, number] {
  const x = ((lon - MAPA.oeste) / (MAPA.este - MAPA.oeste)) * MAPA.ancho;
  const y = ((mercatorY(MAPA.norte) - mercatorY(lat)) / (mercatorY(MAPA.norte) - mercatorY(MAPA.sur))) * MAPA.alto;
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}
