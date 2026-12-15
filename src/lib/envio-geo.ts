import poligonosData from "@/data/envio-poligonos.json";
import { proyectar } from "@/lib/envio-mapa";

/**
 * Geometría de las localidades del mapa y proyección al mapa de /zona-de-cobertura.
 *
 * Los límites de cada localidad salen de OpenStreetMap (© colaboradores de OpenStreetMap,
 * licencia ODbL), simplificados a unos 3 m. La imagen de fondo (public/mapa/zona-oeste.webp) es
 * un render de OpenFreeMap/OpenMapTiles sobre esos mismos datos. Cómo regenerar ambos:
 * scripts/envio/README.md.
 */

type Anillo = [number, number][];
type Geometria = { type: "Polygon"; coordinates: Anillo[] } | { type: "MultiPolygon"; coordinates: Anillo[][] };
type PoligonoLocalidad = { etiqueta: [number, number]; geometria: Geometria };

const POLIGONOS = poligonosData as unknown as Record<string, PoligonoLocalidad>;

// De la más grande a la más chica. Parque Leloir queda dentro de Villa Udaondo: en el mapa se dibuja
// encima, y al ubicar un punto gana la más chica que lo contiene.
const DE_MAYOR_A_MENOR = Object.entries(POLIGONOS).sort(([, a], [, b]) => superficie(b.geometria) - superficie(a.geometria));
const DE_MENOR_A_MAYOR = [...DE_MAYOR_A_MENOR].reverse();

/** Superficie en grados cuadrados: solo sirve para comparar localidades entre sí. */
function superficie(g: Geometria): number {
  return poligonosDe(g).reduce((total, [exterior]) => {
    const doble = exterior.reduce((suma, [x, y], i) => {
      const [x0, y0] = exterior[(i || exterior.length) - 1];
      return suma + x0 * y - x * y0;
    }, 0);
    return total + Math.abs(doble) / 2;
  }, 0);
}

function poligonosDe(g: Geometria): Anillo[][] {
  return g.type === "MultiPolygon" ? g.coordinates : [g.coordinates];
}

function dentroDeAnillo(lon: number, lat: number, anillo: Anillo): boolean {
  let dentro = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i];
    const [xj, yj] = anillo[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

function dentroDe(lon: number, lat: number, g: Geometria): boolean {
  return poligonosDe(g).some(
    ([exterior, ...huecos]) => dentroDeAnillo(lon, lat, exterior) && !huecos.some((h) => dentroDeAnillo(lon, lat, h)),
  );
}

// Metros por grado a la latitud de Zona Oeste: alcanza para medir distancias cortas.
const M_POR_GRADO_LON = 111320 * Math.cos((-34.67 * Math.PI) / 180);
const M_POR_GRADO_LAT = 110540;

function distanciaABorde(lon: number, lat: number, g: Geometria): number {
  let min = Infinity;
  const px = lon * M_POR_GRADO_LON;
  const py = lat * M_POR_GRADO_LAT;
  for (const poligono of poligonosDe(g)) {
    for (const anillo of poligono) {
      for (let i = 1; i < anillo.length; i++) {
        const ax = anillo[i - 1][0] * M_POR_GRADO_LON;
        const ay = anillo[i - 1][1] * M_POR_GRADO_LAT;
        const dx = anillo[i][0] * M_POR_GRADO_LON - ax;
        const dy = anillo[i][1] * M_POR_GRADO_LAT - ay;
        const largo = dx * dx + dy * dy;
        const t = largo === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / largo));
        min = Math.min(min, Math.hypot(px - (ax + t * dx), py - (ay + t * dy)));
      }
    }
  }
  return min;
}

/**
 * Slug de la localidad del mapa que contiene el punto, o null si cae fuera de todas.
 * Si cae justo en una rendija entre dos polígonos simplificados (o sobre la calle que hace de
 * límite), se toma la localidad más cercana a menos de 60 m.
 */
export function localidadEnPunto(lon: number, lat: number): string | null {
  for (const [slug, { geometria }] of DE_MENOR_A_MAYOR) {
    if (dentroDe(lon, lat, geometria)) return slug;
  }
  let mejor: { slug: string; d: number } | null = null;
  for (const [slug, { geometria }] of DE_MENOR_A_MAYOR) {
    const d = distanciaABorde(lon, lat, geometria);
    if (d < 60 && (!mejor || d < mejor.d)) mejor = { slug, d };
  }
  return mejor?.slug ?? null;
}

export type LocalidadEnMapa = { slug: string; path: string; etiqueta: [number, number] };

function pathDe(g: Geometria): string {
  return poligonosDe(g)
    .flatMap((poligono) => poligono.map((anillo) => `M${anillo.map(([lon, lat]) => proyectar(lon, lat).join(" ")).join("L")}Z`))
    .join("");
}

/**
 * Path SVG (en píxeles de la imagen, para dibujar con fill-rule evenodd) y punto de etiqueta de cada
 * localidad con polígono. A la que contiene a otra se le suma el contorno de la de adentro: con
 * evenodd queda calada, y los dos colores no se mezclan.
 */
export function localidadesEnMapa(): LocalidadEnMapa[] {
  return DE_MAYOR_A_MENOR.map(([slug, { etiqueta, geometria }], i) => {
    const adentro = DE_MAYOR_A_MENOR.slice(i + 1).filter(([, otra]) => {
      const [lon, lat] = poligonosDe(otra.geometria)[0][0].reduce(
        ([x, y], [px, py], _, { length }) => [x + px / length, y + py / length],
        [0, 0],
      );
      return dentroDe(lon, lat, geometria);
    });
    const path = [geometria, ...adentro.map(([, otra]) => otra.geometria)].map(pathDe).join("");
    return { slug, path, etiqueta: proyectar(etiqueta[0], etiqueta[1]) };
  });
}
