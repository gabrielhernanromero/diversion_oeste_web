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
  { slug: "paso-del-rey", nombre: "Paso del Rey", partido: "Moreno", zona: 3 },
];

/** Localidades donde trabajan pero que quedan fuera de las zonas con precio fijo: el envío se cotiza. */
export const LOCALIDADES_A_CONSULTAR: { nombre: string; partido: string; alias?: string[] }[] = [
  { nombre: "Ciudad Evita", partido: "La Matanza", alias: ["evita"] },
  { nombre: "Tapiales", partido: "La Matanza" },
  { nombre: "Moreno", partido: "Moreno" },
  { nombre: "Pontevedra", partido: "Merlo" },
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

/** "Sin cargo" o "$20.000". */
export function precioEnvioTexto(zona: ZonaId): string {
  const { precio } = ZONAS[zona];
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

type CoincidenciaLocalidad =
  | { tipo: "envio"; localidad: LocalidadEnvio }
  | { tipo: "consultar"; nombre: string; partido: string };

function nombresDe(l: { nombre: string; alias?: string[] }): string[] {
  return [normalizar(l.nombre), ...(l.alias ?? []).map(normalizar)];
}

/**
 * Localidades cuyo nombre (o alias) empieza con lo escrito o aparece dentro del texto.
 * Sirve tanto para sugerir mientras se escribe ("ram" → Ramos Mejía) como para detectar la
 * localidad en una dirección completa ("Belgrano 450, Castelar").
 */
export function buscarLocalidades(texto: string): CoincidenciaLocalidad[] {
  const q = normalizar(texto);
  if (q.length < 2) return [];
  const contiene = (nombre: string) => ` ${q} `.includes(` ${nombre} `);
  const empieza = (nombre: string) => nombre.startsWith(q) || nombre.split(" ").some((parte) => parte.startsWith(q));

  const resultados: { c: CoincidenciaLocalidad; puntaje: number }[] = [];
  for (const localidad of LOCALIDADES_ENVIO) {
    const nombres = nombresDe(localidad);
    if (nombres.some((n) => n === q)) resultados.push({ c: { tipo: "envio", localidad }, puntaje: 3 });
    else if (nombres.some(contiene)) resultados.push({ c: { tipo: "envio", localidad }, puntaje: 2 });
    else if (nombres.some(empieza)) resultados.push({ c: { tipo: "envio", localidad }, puntaje: 1 });
  }
  for (const l of LOCALIDADES_A_CONSULTAR) {
    const nombres = nombresDe(l);
    const puntaje = nombres.some((n) => n === q) ? 3 : nombres.some(contiene) ? 2 : nombres.some(empieza) ? 1 : 0;
    if (puntaje) resultados.push({ c: { tipo: "consultar", nombre: l.nombre, partido: l.partido }, puntaje });
  }
  // Ganan las coincidencias más fuertes: si escribió "Merlo" exacto no le sugerimos también
  // "Ramos Mejía" por empezar parecido.
  const max = Math.max(0, ...resultados.map((r) => r.puntaje));
  return resultados.filter((r) => r.puntaje === max).map((r) => r.c);
}
