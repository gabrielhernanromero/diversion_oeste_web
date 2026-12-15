"use client";

import { useSyncExternalStore } from "react";
import type { EnvioElegido } from "@/lib/presupuesto";

/**
 * El envío que calculó la persona, compartido entre la calculadora, las páginas de los juegos y el
 * combo: lo escribe una vez y lo ve sumado en todos lados. Vive en memoria mientras navega (no en
 * el navegador ni en cookies) y guarda la localidad y el precio, nunca la dirección.
 */
let actual: EnvioElegido | null = null;
const oyentes = new Set<() => void>();

export function setEnvioElegido(envio: EnvioElegido | null) {
  actual = envio;
  oyentes.forEach((avisar) => avisar());
}

function suscribir(avisar: () => void) {
  oyentes.add(avisar);
  return () => {
    oyentes.delete(avisar);
  };
}

export function useEnvioElegido(): EnvioElegido | null {
  return useSyncExternalStore(
    suscribir,
    () => actual,
    () => null,
  );
}
