import { LOCALIDADES_ENVIO, LOCALIDADES_POR_DISTANCIA, LOCALIDADES_SEGUN_DIRECCION } from "@/lib/envio";

/**
 * Zona de cobertura agrupada por partido, para el JSON-LD y llms.txt. Sale de la lista de envío
 * (src/lib/envio.ts): para sumar una localidad, se agrega allá y se refleja sola acá.
 */
export type CoverageGroup = {
  partido: string;
  /** "Partido de Morón" o "Ciudad Autónoma de Buenos Aires". */
  nombre: string;
  localities: string[];
};

const ORDEN_PARTIDOS = ["Morón", "Ituzaingó", "Hurlingham", "La Matanza", "Merlo", "Tres de Febrero", "Moreno", "CABA"];

export const COVERAGE_GROUPS: CoverageGroup[] = ORDEN_PARTIDOS.map((partido) => ({
  partido,
  nombre: partido === "CABA" ? "Ciudad Autónoma de Buenos Aires" : `Partido de ${partido}`,
  localities: [...LOCALIDADES_ENVIO, ...LOCALIDADES_SEGUN_DIRECCION, ...LOCALIDADES_POR_DISTANCIA]
    .filter((l) => l.partido === partido)
    .map((l) => l.nombre),
})).filter((group) => group.localities.length > 0);

export const LOCALITIES: string[] = COVERAGE_GROUPS.flatMap((group) => group.localities);

/** Además de Zona Oeste, el negocio llega a estas zonas (con el envío según la distancia). */
export const EXTENDED_COVERAGE = ["Ciudad Autónoma de Buenos Aires", "Resto del Gran Buenos Aires"];
