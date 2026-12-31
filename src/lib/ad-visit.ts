/**
 * Si la visita llegó desde un anuncio de Google Ads. Ads marca cada clic con gclid (o gbraid /
 * wbraid en iPhone) en la URL de llegada. Se lee una vez, en la página de llegada, y queda solo
 * en memoria mientras la pestaña está abierta: no usa cookies ni guarda nada en el navegador,
 * así que funciona aunque el visitante no acepte cookies. Si recarga la página, se pierde.
 */
const AD_CLICK_PARAMS = ["gclid", "gbraid", "wbraid"];

let adVisit: boolean | null = null;

/** Llamar al montar la página de llegada (ver components/layout/ad-visit-mark.tsx). */
export function rememberAdVisit() {
  if (adVisit !== null) return;
  const params = new URLSearchParams(window.location.search);
  adVisit = AD_CLICK_PARAMS.some((name) => params.has(name));
}

export function isAdVisit(): boolean {
  return adVisit === true;
}
