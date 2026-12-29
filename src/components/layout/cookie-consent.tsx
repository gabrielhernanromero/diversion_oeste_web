"use client";

import { useEffect, useRef, useState } from "react";
import { useBottomUiHeight } from "@/lib/bottom-ui";

const STORAGE_KEY = "cookie-consent";
const OPEN_EVENT = "cookie-consent-open";

export function hasAnalyticsConsent() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(STORAGE_KEY) === "accepted";
}

function setConsent(value: "accepted" | "rejected") {
  localStorage.setItem(STORAGE_KEY, value);
  window.dispatchEvent(new Event("cookie-consent-updated"));
}

/** Vuelve a mostrar el banner para que el visitante cambie su elección (enlace del footer). */
export function openCookiePreferences() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

const buttonBase =
  "h-9 rounded-xl px-3.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * Banner de consentimiento de cookies, compacto para no tapar la página ni el botón de WhatsApp
 * (que se corre hacia arriba mientras el banner está visible). GA4 (google-analytics.tsx) no
 * carga hasta que el usuario acepta. "Aceptar" y "Rechazar" tienen el mismo tamaño a propósito.
 * Se puede reabrir desde "Preferencias de cookies" en el footer: en ese caso el foco va al banner
 * y, al elegir, vuelve al enlace que lo abrió.
 */
export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  useBottomUiHeight("cookie-consent", ref, visible);

  useEffect(() => {
    // localStorage no existe en el render de servidor: se resuelve recién montado,
    // a propósito, para no desincronizar el HTML hidratado.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!localStorage.getItem(STORAGE_KEY)) setVisible(true);

    const onOpen = () => {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setVisible(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    // Solo cuando lo reabre el visitante: el banner de la primera visita no roba el foco.
    if (visible && returnFocus.current) ref.current?.querySelector("button")?.focus();
  }, [visible]);

  if (!visible) return null;

  function choose(value: "accepted" | "rejected") {
    setConsent(value);
    setVisible(false);
    returnFocus.current?.focus();
    returnFocus.current = null;
  }

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Aviso de cookies"
      className="fixed inset-x-3 bottom-3 z-50 flex items-center gap-3 rounded-2xl border border-foreground/10 bg-background p-3 pl-4 shadow-xl shadow-foreground/15 sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-md"
    >
      <p className="text-[13px] leading-snug text-foreground/80">
        Usamos cookies de Google Analytics para medir visitas y anuncios.{" "}
        <a href="/politica-de-privacidad" className="font-semibold text-foreground underline underline-offset-2">
          Más info
        </a>
      </p>
      <div className="flex shrink-0 gap-1.5">
        <button
          type="button"
          onClick={() => choose("rejected")}
          className={`${buttonBase} border border-foreground/15 bg-background text-foreground hover:bg-muted`}
        >
          Rechazar
        </button>
        <button
          type="button"
          onClick={() => choose("accepted")}
          className={`${buttonBase} bg-foreground text-background hover:bg-foreground/90`}
        >
          Aceptar
        </button>
      </div>
    </div>
  );
}
