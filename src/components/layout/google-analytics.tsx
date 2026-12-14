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

/**
 * Carga GA4 solo si hay consentimiento de cookies (ver cookie-consent.tsx). Si el visitante lo
 * retira desde "Preferencias de cookies", el script ya cargado queda en la página pero deja de
 * enviar datos (ga-disable) y se borran sus cookies.
 */
export function GoogleAnalytics() {
  const [consented, setConsented] = useState(false);

  useEffect(() => {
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

  if (!GA_ID || !consented) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}', { anonymize_ip: true });
        `}
      </Script>
    </>
  );
}
