import { formatPrecio } from "@/lib/combo";

/**
 * Envío por zona. Precio fijo por evento según la localidad: cubre llevar y retirar los juegos
 * (el armado y desarmado ya están en el precio de cada juego).
 *
 * Las zonas salen de la planilla "Zonas y costos de envío" del cliente (11/12/2026). Por
 * decisión del cliente, Morón y las tres localidades que la rodean van sin cargo.
 *
 * Esta lista es la fuente de la zona de cobertura en todo el sitio (Home, /zona-de-cobertura,
 * FAQ, JSON-LD y llms.txt). Para sumar una localidad con precio hace falta también su polígono
 * en src/data/envio-poligonos.json (ver scripts/envio/README.md).
 */

export type ZonaId = 0 | 1 | 2 | 3;

export type Zona = {
  id: ZonaId;
  /** Precio del envío por evento, en pesos. 0 = sin cargo. */
  precio: number;
  /**
   * Relleno en el mapa: verde para "sin cargo" y una sola escala de naranja que se oscurece con
   * el precio (validada para daltonismo; el precio también va siempre escrito, nunca solo el color).
   */
  color: string;
};

// Las distancias de cada zona no van ni en la web ni en el repo (que es público): junto con el
// mapa alcanzarían para ubicar la casa desde donde se mide.
export const ZONAS: Record<ZonaId, Zona> = {
  0: { id: 0, precio: 0, color: "#059669" },
  1: { id: 1, precio: 10000, color: "#fb923c" },
  2: { id: 2, precio: 20000, color: "#ea580c" },
  3: { id: 3, precio: 35000, color: "#9a3412" },
};

export const ZONAS_EN_ORDEN: Zona[] = [ZONAS[0], ZONAS[1], ZONAS[2], ZONAS[3]];

/**
 * Juegos que no entran en el envío común: viajan en flete y su traslado se cotiza aparte (planilla
 * del cliente). Si cambia, alcanza con vaciar esta lista y el texto de /zona-de-cobertura.
 */
export const JUEGOS_CON_FLETE: readonly string[] = ["pool"];

/** Relleno en el mapa de las localidades sin precio fijo: gris, fuera de la escala de precios. */
export const COLOR_POR_DISTANCIA = "#64748b";

/**
 * Envío de una dirección que no está en ninguna localidad con precio fijo (fórmula de la planilla
 * del cliente): dentro de las zonas se usa el mismo precio que el resto, y más lejos se cobra por
 * km lo que pasa de la zona sin cargo, redondeado para arriba.
 */
export const TARIFA_POR_DISTANCIA = { porKm: 3000, redondeo: 5000 } as const;

/** Hasta dónde llega cada zona (0 a 3) y, último, hasta dónde se estima. Salen de ENVIO_LIMITES_KM. */
export type LimitesKm = readonly [number, number, number, number, number];

/** Precio en pesos, o null si queda más lejos que el tope y hay que cotizarlo a mano. */
export function precioPorDistancia(km: number, limites: LimitesKm): number | null {
  const tope = limites[4];
  if (km > tope) return null;
  const zona = limites.slice(0, 4).findIndex((limite) => km <= limite);
  if (zona !== -1) return ZONAS[zona as ZonaId].precio;
  const { porKm, redondeo } = TARIFA_POR_DISTANCIA;
  return Math.ceil(((km - limites[0]) * porKm) / redondeo) * redondeo;
}

export type LocalidadEnvio = {
  slug: string;
  nombre: string;
  /** Nombre corto para la etiqueta del mapa, si el completo no entra. */
  nombreCorto?: string;
  partido: string;
  zona: ZonaId;
  /** Otras formas en que la gente escribe la localidad (sin tildes ni mayúsculas). */
  alias?: string[];
};

// Dentro de cada zona, primero las más conocidas: son las que se nombran como ejemplo.
export const LOCALIDADES_ENVIO: LocalidadEnvio[] = [
  { slug: "moron", nombre: "Morón", partido: "Morón", zona: 0 },
  { slug: "haedo", nombre: "Haedo", partido: "Morón", zona: 0 },
  { slug: "castelar", nombre: "Castelar", partido: "Morón", zona: 0 },
  { slug: "villa-luzuriaga", nombre: "Villa Luzuriaga", partido: "La Matanza", zona: 0, alias: ["luzuriaga"] },

  { slug: "ituzaingo", nombre: "Ituzaingó", partido: "Ituzaingó", zona: 1 },
  { slug: "rafael-castillo", nombre: "Rafael Castillo", partido: "La Matanza", zona: 1, alias: ["castillo"] },

  { slug: "ramos-mejia", nombre: "Ramos Mejía", partido: "La Matanza", zona: 2, alias: ["ramos"] },
  { slug: "san-justo", nombre: "San Justo", partido: "La Matanza", zona: 2 },
  { slug: "el-palomar", nombre: "El Palomar", partido: "Morón", zona: 2, alias: ["palomar"] },
  { slug: "isidro-casanova", nombre: "Isidro Casanova", partido: "La Matanza", zona: 2, alias: ["casanova"] },
  { slug: "villa-tesei", nombre: "Villa Tesei", partido: "Hurlingham", zona: 2, alias: ["tesei"] },
  { slug: "villa-sarmiento", nombre: "Villa Sarmiento", nombreCorto: "V. Sarmiento", partido: "Morón", zona: 2 },
  { slug: "libertad", nombre: "Libertad", partido: "Merlo", zona: 2 },
  {
    slug: "san-antonio-de-padua",
    nombre: "San Antonio de Padua",
    nombreCorto: "Padua",
    partido: "Merlo",
    zona: 2,
    alias: ["padua"],
  },
  { slug: "parque-leloir", nombre: "Parque Leloir", partido: "Ituzaingó", zona: 2, alias: ["leloir"] },

  { slug: "merlo", nombre: "Merlo", partido: "Merlo", zona: 3 },
  { slug: "hurlingham", nombre: "Hurlingham", partido: "Hurlingham", zona: 3 },
  { slug: "caseros", nombre: "Caseros", partido: "Tres de Febrero", zona: 3 },
  { slug: "ciudadela", nombre: "Ciudadela", partido: "Tres de Febrero", zona: 3 },
  {
    slug: "ciudad-jardin",
    nombre: "Ciudad Jardín Lomas del Palomar",
    nombreCorto: "Ciudad Jardín",
    partido: "Tres de Febrero",
    zona: 3,
    alias: ["ciudad jardin", "lomas del palomar"],
  },
  { slug: "lomas-del-mirador", nombre: "Lomas del Mirador", nombreCorto: "L. del Mirador", partido: "La Matanza", zona: 3 },
  {
    slug: "william-morris",
    nombre: "William C. Morris",
    nombreCorto: "W. C. Morris",
    partido: "Hurlingham",
    zona: 3,
    alias: ["william morris", "morris"],
  },
  { slug: "liniers", nombre: "Liniers", partido: "CABA", zona: 3 },
  {
    slug: "laferrere",
    nombre: "Gregorio de Laferrere",
    nombreCorto: "Laferrere",
    partido: "La Matanza",
    zona: 3,
    alias: ["laferrere"],
  },
  { slug: "aldo-bonzi", nombre: "Aldo Bonzi", partido: "La Matanza", zona: 3 },
  { slug: "villa-bosch", nombre: "Villa Bosch", partido: "Tres de Febrero", zona: 3 },
  {
    slug: "martin-coronado",
    nombre: "Martín Coronado",
    nombreCorto: "M. Coronado",
    partido: "Tres de Febrero",
    zona: 3,
    alias: ["coronado"],
  },
  { slug: "paso-del-rey", nombre: "Paso del Rey", partido: "Moreno", zona: 3 },
];

export type LocalidadSegunDireccion = Omit<LocalidadEnvio, "zona">;

/**
 * Localidades del mapa que quedan a caballo de dos zonas: no tienen un precio único, depende de la
 * dirección. Tienen polígono, como las de precio fijo.
 */
export const LOCALIDADES_SEGUN_DIRECCION: LocalidadSegunDireccion[] = [
  {
    slug: "villa-udaondo",
    nombre: "Villa Udaondo",
    nombreCorto: "V. Udaondo",
    partido: "Ituzaingó",
    alias: ["udaondo", "gobernador udaondo"],
  },
];

/**
 * Localidades donde trabajan, más allá de las zonas con precio fijo. `precioEstimado` es la tarifa
 * por distancia hasta el centro, con lo que midió el cliente; con una dirección se calcula en el
 * momento. El resto del GBA está en src/data/gba-localidades.json.
 */
export const LOCALIDADES_POR_DISTANCIA: {
  nombre: string;
  partido: string;
  precioEstimado?: number;
  /** [lon, lat], si no tiene precioEstimado. */
  centro?: [number, number];
  alias?: string[];
}[] = [
  { nombre: "Ciudad Evita", partido: "La Matanza", precioEstimado: 40000, alias: ["evita"] },
  { nombre: "Tapiales", partido: "La Matanza", precioEstimado: 45000 },
  { nombre: "Moreno", partido: "Moreno", precioEstimado: 45000 },
  { nombre: "Pontevedra", partido: "Merlo", centro: [-58.7013, -34.7503] },
];

export const LOCALIDADES_SIN_CARGO = LOCALIDADES_ENVIO.filter((l) => l.zona === 0);

/** "Morón, Haedo, Castelar y Villa Luzuriaga": para textos corridos. */
export const SIN_CARGO_TEXTO = listaConY(LOCALIDADES_SIN_CARGO.map((l) => l.nombre));

export function localidadesDeZona(zona: ZonaId): LocalidadEnvio[] {
  return LOCALIDADES_ENVIO.filter((l) => l.zona === zona);
}

export function getLocalidadEnvio(slug: string): LocalidadEnvio | undefined {
  return LOCALIDADES_ENVIO.find((l) => l.slug === slug);
}

export function getLocalidadSegunDireccion(slug: string): LocalidadSegunDireccion | undefined {
  return LOCALIDADES_SEGUN_DIRECCION.find((l) => l.slug === slug);
}

/**
 * "Morón" es la localidad y también el partido: aclara cuáles son del partido pero no van sin cargo,
 * para que nadie lea "sin cargo en Morón" como todo el partido.
 */
export function aclaracionSinCargo(): string {
  const conPrecio = LOCALIDADES_ENVIO.filter((l) => l.partido === "Morón" && l.zona !== 0);
  const detalle = conPrecio.map((l) => `${l.nombre} (${precioEnvioTexto(l.zona)})`);
  return `${listaConY(detalle)} son del partido de Morón, pero no entran en el envío sin cargo.`;
}

/** "Sin cargo" o "$20.000". */
export function precioEnvioTexto(zona: ZonaId): string {
  return precioTexto(ZONAS[zona].precio);
}

export function precioTexto(precio: number): string {
  return precio === 0 ? "Sin cargo" : `$${formatPrecio(precio)}`;
}

/** "Partido de Morón" o "CABA". */
export function partidoTexto(partido: string): string {
  return partido === "CABA" ? "CABA" : `Partido de ${partido}`;
}

export function listaConY(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}

/** Minúsculas, sin tildes ni signos: para comparar lo que escribe la gente. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Todas las formas de escribir un lugar, ya normalizadas. */
export function nombresDe(l: { nombre: string; alias?: readonly string[] }): string[] {
  return [normalizar(l.nombre), ...(l.alias ?? []).map(normalizar)];
}

/** Localidad con precio fijo escrita tal cual ("ramos mejia", "Padua"). */
export function localidadExacta(texto: string): LocalidadEnvio | undefined {
  const q = normalizar(texto);
  return LOCALIDADES_ENVIO.find((l) => nombresDe(l).includes(q));
}

/** Localidades con precio fijo para sugerir mientras se escribe ("ram" → Ramos Mejía). */
export function sugerirLocalidades(texto: string): LocalidadEnvio[] {
  const q = normalizar(texto);
  if (q.length < 2) return [];
  const exacta = localidadExacta(q);
  if (exacta) return [exacta];
  return LOCALIDADES_ENVIO.filter((l) =>
    nombresDe(l).some((n) => n.startsWith(q) || n.split(" ").some((parte) => parte.startsWith(q))),
  );
}
