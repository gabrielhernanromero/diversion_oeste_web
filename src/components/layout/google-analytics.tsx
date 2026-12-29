"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { hasAnalyticsConsent } from "./cookie-consent";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

/**
 * Prende o corta los envíos de GA4 en la página abierta. Al retirar el consentimiento también
 * borra las cookies _ga* que ya hubiera dejado, en el dominio actual y en sus dominios padre
 * (GA las guarda en .diversionoeste.com).
 */
function applyConsent(id: string, granted: boolean) {
  (window as unknown as Record<string, unknown>)[`ga-disable-${id}`] = !granted;
  if (granted) return;
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((name) => /^(_ga|_ga_.+|_gid|_gat.*)$/.test(name));
  const parts = location.hostname.split(".");
  const domains = [null, ...parts.slice(0, -1).map((_, i) => "." + parts.slice(i).join("."))];
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
    }
  }
}

/** Parámetros con que Google Ads (gclid, gbraid, wbraid) y las campañas etiquetadas (utm_*) marcan la visita. */
const AD_PARAMS = ["gclid", "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id"];

/**
 * Parámetros de anuncio de la página de llegada. Quedan solo en memoria mientras la pestaña está
 * abierta (no se guardan en el navegador) y se mandan a GA recién si el visitante acepta cookies.
 * Hace falta porque las navegaciones internas no recargan la página: si alguien llega desde un
 * anuncio, pasa a otra página y acepta ahí, la URL ya no tiene el gclid y la consulta no se le
 * acreditaría al anuncio.
 */
let landingAdParams: string | null = null;

function rememberLandingAdParams() {
  if (landingAdParams !== null) return;
  const from = new URLSearchParams(window.location.search);
  const kept = new URLSearchParams();
  for (const name of AD_PARAMS) {
    const value = from.get(name);
    if (value) kept.set(name, value);
  }
  landingAdParams = kept.toString();
}

/**
 * Si el visitante acepta en otra página que la de llegada, vuelve a poner en la dirección los
 * parámetros del anuncio, antes de que cargue gtag.js. Esta etiqueta los lee de la barra de
 * direcciones: un page_location pasado por config lo ignora (probado). Es el replaceState que
 * Next.js documenta para cambiar la URL sin recargar; en la próxima navegación desaparecen solos.
 */
function restoreLandingAdParams() {
  if (!landingAdParams) return;
  const url = new URL(window.location.href);
  if (AD_PARAMS.some((name) => url.searchParams.has(name))) return;
  new URLSearchParams(landingAdParams).forEach((value, name) => url.searchParams.set(name, value));
  window.history.replaceState(null, "", url);
}

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
let gtagReady = false;

/**
 * Lo mismo que el fragmento oficial de gtag.js, pero desde acá y no como script en línea, para
 * que corra en orden: primero se repone la URL del anuncio y después carga gtag.js (el <Script>
 * de abajo descarga el archivo, que siempre se ejecuta más tarde que este efecto).
 */
function initGtag(id: string) {
  if (gtagReady) return;
  gtagReady = true;
  restoreLandingAdParams();
  const w = window as GtagWindow;
  const dataLayer = (w.dataLayer ??= []);
  w.gtag = function gtag() {
    // gtag.js espera el objeto `arguments` tal cual, no un array.
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("config", id, { anonymize_ip: true });
}

/**
 * Carga GA4 solo si hay consentimiento de cookies (ver cookie-consent.tsx). Si el visitante lo
 * retira desde "Preferencias de cookies", el script ya cargado queda en la página pero deja de
 * enviar datos (ga-disable) y se borran sus cookies.
 */
export function GoogleAnalytics() {
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    // Se monta una sola vez por carga de página, todavía en la página de llegada.
    rememberLandingAdParams();
    // localStorage no existe en el render de servidor: se resuelve recién montado,
    // a propósito, para no desincronizar el HTML hidratado.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsented(hasAnalyticsConsent());
    const onConsent = () => {
      const granted = hasAnalyticsConsent();
      if (GA_ID) applyConsent(GA_ID, granted);
      setConsented(granted);
    };
    window.addEventListener("cookie-consent-updated", onConsent);
    return () => window.removeEventListener("cookie-consent-updated", onConsent);
  }, []);

  useEffect(() => {
    if (GA_ID && consented) initGtag(GA_ID);
  }, [consented]);

  if (!GA_ID || !consented) return null;

  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />;
}
