"use client";

import { openCookiePreferences } from "./cookie-consent";

/** Reabre el banner de cookies para aceptar o retirar el consentimiento de Google Analytics. */
export function CookiePreferencesButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openCookiePreferences} className={className}>
      Preferencias de cookies
    </button>
  );
}
