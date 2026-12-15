import "server-only";
import gbaData from "@/data/gba-localidades.json";
import {
  LOCALIDADES_ENVIO,
  LOCALIDADES_POR_DISTANCIA,
  LOCALIDADES_SEGUN_DIRECCION,
  nombresDe,
  normalizar,
  type LocalidadEnvio,
  type LocalidadSegunDireccion,
} from "@/lib/envio";

/**
 * Reconoce de qué lugar habla la persona ("Banfield", "Maipú 300, Lomas de Zamora") en todo el Gran
 * Buenos Aires y Capital, no solo en la zona con precio fijo. Corre en el servidor para no mandarle
 * al navegador la lista completa de localidades.
 */
export type Lugar =
  | { tipo: "fijo"; localidad: LocalidadEnvio }
  | { tipo: "segunDireccion"; localidad: LocalidadSegunDireccion }
  | { tipo: "distancia"; nombre: string; partido: string; centro: [number, number] | null; precioEstimado?: number }
  | { tipo: "partido"; partido: string };

type LocalidadGba = { nombre: string; partido: string; centro: [number, number]; alias?: string[] };
const LOCALIDADES_GBA = gbaData as unknown as LocalidadGba[];

// Partidos que la gente escribe distinto del nombre oficial.
const ALIAS_PARTIDO: Record<string, string[]> = {
  CABA: ["capital federal", "capital", "ciudad de buenos aires", "ciudad autonoma de buenos aires"],
  "General San Martín": ["san martin"],
  "José C. Paz": ["jose c paz"],
};

const PARTIDOS = [
  ...new Set([...LOCALIDADES_ENVIO, ...LOCALIDADES_POR_DISTANCIA, ...LOCALIDADES_GBA].map((l) => l.partido)),
];

const ENTRADAS: { nombres: string[]; lugar: Lugar }[] = [
  ...LOCALIDADES_ENVIO.map((localidad) => ({ nombres: nombresDe(localidad), lugar: { tipo: "fijo" as const, localidad } })),
  ...LOCALIDADES_SEGUN_DIRECCION.map((localidad) => ({
    nombres: nombresDe(localidad),
    lugar: { tipo: "segunDireccion" as const, localidad },
  })),
  ...LOCALIDADES_POR_DISTANCIA.map((l) => ({
    nombres: nombresDe(l),
    lugar: { tipo: "distancia" as const, nombre: l.nombre, partido: l.partido, centro: l.centro ?? null, precioEstimado: l.precioEstimado },
  })),
  ...LOCALIDADES_GBA.map((l) => ({
    nombres: nombresDe(l),
    lugar: { tipo: "distancia" as const, nombre: l.nombre, partido: l.partido, centro: l.centro },
  })),
];

const ENTRADAS_PARTIDO: { nombres: string[]; lugar: Lugar }[] = PARTIDOS.map((partido) => ({
  nombres: nombresDe({ nombre: partido, alias: ALIAS_PARTIDO[partido] }),
  lugar: { tipo: "partido", partido },
}));

/** Los lugares con el nombre más largo que aparece entero en el texto: "Villa Libertad" le gana a "Libertad". */
function nombrados(texto: string, entradas: { nombres: string[]; lugar: Lugar }[]): { lugares: Lugar[]; largo: number } {
  const q = ` ${normalizar(texto)} `;
  let largo = 0;
  let lugares: Lugar[] = [];
  for (const { nombres, lugar } of entradas) {
    const mejor = Math.max(0, ...nombres.filter((n) => q.includes(` ${n} `)).map((n) => n.length));
    if (mejor === 0 || mejor < largo) continue;
    if (mejor > largo) lugares = [];
    largo = mejor;
    lugares.push(lugar);
  }
  return { lugares, largo };
}

/** Lugares nombrados en el texto que acompaña a la dirección ("..., Banfield"). Vacío si no hay ninguno conocido. */
export function lugaresEnTexto(texto: string): Lugar[] {
  const localidades = nombrados(texto, ENTRADAS);
  const partidos = nombrados(texto, ENTRADAS_PARTIDO);
  // "Lomas de Zamora" es localidad y partido: en una dirección vale el partido entero, porque mucha
  // gente lo escribe viviendo en otra localidad (Temperley, Turdera).
  if (partidos.largo > localidades.largo) return partidos.lugares;
  return partidos.largo === localidades.largo ? [...localidades.lugares, ...partidos.lugares] : localidades.lugares;
}

/** Lugares para quien escribe solo su localidad: el nombre completo o, si no, el comienzo. */
export function buscarLugares(texto: string): Lugar[] {
  const q = normalizar(texto);
  if (q.length < 2) return [];
  const exactas = ENTRADAS.filter((e) => e.nombres.includes(q));
  if (exactas.length) return exactas.map((e) => e.lugar);

  const partido = ENTRADAS_PARTIDO.find((e) => e.nombres.includes(q));
  if (partido) return [partido.lugar];

  const completas = nombrados(q, ENTRADAS).lugares;
  if (completas.length) return completas;

  if (q.length < 3) return [];
  return ENTRADAS.filter((e) =>
    e.nombres.some((n) => n.startsWith(q) || n.split(" ").some((parte) => parte.startsWith(q))),
  ).map((e) => e.lugar);
}

/** Una localidad del partido para usar de ejemplo en los mensajes. */
export function ejemploDePartido(partido: string): string {
  const fija = LOCALIDADES_ENVIO.find((l) => l.partido === partido && l.nombre !== partido && partido !== "CABA");
  if (fija) return fija.nombre;
  const delGba = LOCALIDADES_GBA.filter((l) => l.partido === partido);
  return (delGba.find((l) => l.nombre === "Caballito") ?? delGba[0])?.nombre ?? "Banfield";
}
