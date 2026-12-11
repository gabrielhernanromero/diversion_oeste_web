"use client";

import { useEffect, type RefObject } from "react";

// Alto ocupado por elementos fijos abajo de la pantalla (banner de cookies, barra del combo).
// Se suma en --bottom-ui-h para que el botón flotante de WhatsApp se corra y no quede tapado.
const heights = new Map<string, number>();

function publish() {
  let total = 0;
  heights.forEach((h) => (total += h));
  document.documentElement.style.setProperty("--bottom-ui-h", `${total}px`);
}

// Ancho de la franja derecha donde vive el botón flotante (botón + margen).
const FLOAT_ZONE_PX = 96;

/**
 * Publica el alto del elemento (más el margen inferior que lo separa del borde) mientras esté montado.
 * Solo cuenta si el elemento se ve y ocupa la franja derecha: en escritorio el banner de cookies queda
 * a la izquierda y la barra del combo está oculta, así que no tienen por qué correr el botón.
 */
export function useBottomUiHeight(key: string, ref: RefObject<HTMLElement | null>, active = true) {
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const visible = rect.height > 0 && rect.width > 0;
      const coversFloat = rect.right > window.innerWidth - FLOAT_ZONE_PX;
      if (visible && coversFloat) {
        heights.set(key, rect.height + Math.max(0, window.innerHeight - rect.bottom));
      } else {
        heights.delete(key);
      }
      publish();
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      heights.delete(key);
      publish();
    };
  }, [key, ref, active]);
}
