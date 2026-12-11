/**
 * Páginas por localidad (/zona-de-cobertura/[slug]).
 *
 * Una página por localidad solo suma si tiene información propia y real; si no, Google la
 * trata como "doorway page" (la misma página con otro nombre) y puede perjudicar al sitio.
 * Por eso cada entrada arranca con `published: false` y la ruta genera solo las publicadas.
 *
 * Para publicar una localidad hace falta, como mínimo, un `intro` escrito con datos reales
 * del cliente (eventos que hicieron ahí, salones o barrios donde trabajan seguido, cómo se
 * cotiza el traslado) y, si hay, fotos de eventos en esa zona.
 */
export type Localidad = {
  slug: string;
  name: string;
  partido: string;
  published: boolean;
  /** 2 o 3 párrafos con información propia de la localidad. Sin esto no se publica. */
  intro?: string[];
  /** Salones, clubes o barrios donde el cliente ya armó juegos (solo si lo confirma). */
  lugares?: string[];
  /** Fotos reales de eventos en la zona, en /public. */
  fotos?: { src: string; alt: string }[];
};

export const localidades: Localidad[] = [
  { slug: "moron", name: "Morón", partido: "Morón", published: false },
  { slug: "castelar", name: "Castelar", partido: "Morón", published: false },
  { slug: "haedo", name: "Haedo", partido: "Morón", published: false },
  { slug: "ituzaingo", name: "Ituzaingó", partido: "Ituzaingó", published: false },
  { slug: "ramos-mejia", name: "Ramos Mejía", partido: "La Matanza", published: false },
];

export function getPublishedLocalidades(): Localidad[] {
  return localidades.filter((localidad) => localidad.published && (localidad.intro?.length ?? 0) > 0);
}

export function getLocalidadBySlug(slug: string): Localidad | undefined {
  return getPublishedLocalidades().find((localidad) => localidad.slug === slug);
}
