"use client";

import { useEffect } from "react";
import { isAdVisit, rememberAdVisit } from "@/lib/ad-visit";
import { withAdVisitMark } from "@/lib/whatsapp";

/**
 * Si la visita llegó desde un anuncio de Google, le suma la marca "· G" al mensaje de cualquier
 * link de WhatsApp justo antes de abrirlo. Así el negocio sabe qué consultas vinieron de Ads
 * aunque el visitante no haya aceptado cookies (GA4 solo cuenta a los que aceptan).
 *
 * Se hace al tocar el link y no al armarlo, porque los links se arman en el servidor, donde no se
 * sabe de dónde llegó la visita. pointerdown cubre el clic del medio y el "abrir en pestaña nueva"
 * del celular; click, el Enter del teclado. El formulario de contacto abre WhatsApp por código y
 * marca su link aparte (ver contact-form.tsx).
 */
export function AdVisitMark() {
  useEffect(() => {
    // Se monta una sola vez por carga de página, todavía en la página de llegada.
    rememberAdVisit();
    if (!isAdVisit()) return;

    const mark = (event: Event) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a[href^="https://wa.me/"]');
      if (link) link.href = withAdVisitMark(link.href);
    };
    document.addEventListener("pointerdown", mark, true);
    document.addEventListener("click", mark, true);
    return () => {
      document.removeEventListener("pointerdown", mark, true);
      document.removeEventListener("click", mark, true);
    };
  }, []);

  return null;
}
