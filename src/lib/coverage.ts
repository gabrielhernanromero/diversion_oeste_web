/**
 * Zonas de cobertura. Las localidades son las que el cliente informó como habituales; el
 * agrupado por partido sirve para la página /zona-de-cobertura y para el JSON-LD.
 * Si se suma una localidad, va acá y se refleja sola en el Home, la página de cobertura,
 * el JSON-LD y llms.txt.
 */
export type CoverageGroup = {
  partido: string;
  localities: string[];
};

export const COVERAGE_GROUPS: CoverageGroup[] = [
  { partido: "Morón", localities: ["Morón", "Castelar", "El Palomar", "Haedo"] },
  { partido: "Hurlingham", localities: ["Hurlingham", "Villa Tesei"] },
  { partido: "Ituzaingó", localities: ["Ituzaingó"] },
  { partido: "Merlo", localities: ["Merlo", "Libertad", "Pontevedra"] },
  {
    partido: "La Matanza",
    localities: ["San Justo", "Ramos Mejía", "Isidro Casanova", "Villa Luzuriaga", "Castillo"],
  },
  { partido: "Tres de Febrero", localities: ["Caseros", "Ciudadela"] },
];

export const LOCALITIES: string[] = COVERAGE_GROUPS.flatMap((group) => group.localities);

/** Además de Zona Oeste, el negocio llega a estas zonas (cotizando el traslado). */
export const EXTENDED_COVERAGE = ["Ciudad Autónoma de Buenos Aires", "Resto del Gran Buenos Aires"];
