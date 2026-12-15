"use client";

import { useEffect, useId, useRef, type FormEvent } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrecio } from "@/lib/combo";
import { SIN_CARGO_TEXTO } from "@/lib/envio";
import type { Presupuesto } from "@/lib/presupuesto";
import { setEnvioElegido } from "./envio-elegido";
import { ListaOpciones, Sugerencias } from "./opciones-envio";
import { useBuscadorEnvio } from "./use-buscador-envio";

/**
 * Suma el envío al precio de los juegos: pide la localidad y, cuando la sabe, muestra cuánto es de
 * juegos, cuánto de envío y el total. Versión corta de la calculadora de /zona-de-cobertura.
 */
export function PresupuestoEnvio({ presupuesto, className }: { presupuesto: Presupuesto; className?: string }) {
  const inputId = useId();
  const ayudaId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const detalleRef = useRef<HTMLDivElement>(null);
  // Al pasar del buscador al detalle (y al revés) desaparece lo que tenía el foco: lo llevamos a lo
  // que aparece, pero solo si el cambio se hizo acá y no en otra parte de la página.
  const mover = useRef<"detalle" | "buscador" | null>(null);
  const { texto, setTexto, escribir, seleccion, opciones, mensaje, buscando, sugerencias, buscar, elegirOpcion, elegirSugerencia, ningunaDeEstas, limpiarResultado } =
    useBuscadorEnvio();
  const { envio, total } = presupuesto;
  const hayEnvio = envio !== null;

  useEffect(() => {
    if (mover.current === "detalle" && hayEnvio) detalleRef.current?.focus({ preventScroll: true });
    else if (mover.current === "buscador" && !hayEnvio) inputRef.current?.focus({ preventScroll: true });
    else return;
    mover.current = null;
  }, [hayEnvio]);

  function alBuscar(event: FormEvent<HTMLFormElement>) {
    mover.current = "detalle";
    buscar(event);
  }

  function cambiar() {
    mover.current = "buscador";
    setTexto("");
    limpiarResultado();
    setEnvioElegido(null);
  }

  return (
    <div className={cn("rounded-2xl bg-background p-4 text-foreground [--focus-ring:var(--foreground)]", className)}>
      {!envio && (
        <form onSubmit={alBuscar} role="search" aria-label="Sumar el envío">
          <label htmlFor={inputId} className="mb-2 block font-heading text-base font-bold">
            ¿Dónde es el evento?
          </label>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              id={inputId}
              value={texto}
              onChange={(e) => escribir(e.target.value)}
              placeholder="Tu localidad o dirección"
              aria-describedby={ayudaId}
              autoComplete="off"
              enterKeyHint="search"
              maxLength={120}
              className="h-11 w-full min-w-0 rounded-xl border-2 border-foreground/15 bg-background px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-secondary"
            />
            <button
              type="submit"
              disabled={buscando}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-foreground text-background transition-colors hover:bg-foreground/90 disabled:opacity-70"
            >
              <Search className={cn("size-5", buscando && "motion-safe:animate-pulse")} aria-hidden="true" />
              <span className="sr-only">{buscando ? "Buscando…" : "Calcular el envío"}</span>
            </button>
          </div>
          <Sugerencias
            localidades={sugerencias}
            onElegir={(l) => {
              mover.current = "detalle";
              elegirSugerencia(l);
            }}
          />
          <p id={ayudaId} className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            El envío va aparte del alquiler: es sin cargo en {SIN_CARGO_TEXTO}. Poné tu localidad y te mostramos el total.
          </p>
        </form>
      )}

      <div aria-live="polite">
        {envio ? (
          <div ref={detalleRef} tabIndex={-1} className="outline-none">
            <dl className="grid gap-2 text-[15px]">
              <Fila concepto={`Alquiler${presupuesto.cantidad > 1 ? ` de ${presupuesto.cantidad} juegos` : ""} (6 hs)`} valor={`$${formatPrecio(presupuesto.juegos)}`} />
              <Fila concepto={`Envío a ${envio.lugar}`} valor={envio.texto} gratis={envio.monto === 0} />
              {presupuesto.fleteAparte && <Fila concepto="Flete de la mesa de pool" valor="A cotizar" />}
              {total && (
                <div className="mt-1 flex items-baseline justify-between gap-4 border-t-2 border-foreground/10 pt-3">
                  <dt className="font-heading text-base font-bold">{total.rotulo}</dt>
                  <dd className="font-heading text-2xl font-extrabold whitespace-nowrap">${formatPrecio(total.monto)}</dd>
                </div>
              )}
            </dl>
            {(envio.monto === null || envio.estimado) && (
              <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                {envio.monto === null
                  ? "Escribinos y te pasamos el precio del envío con el total."
                  : "El envío está calculado según la distancia. Te lo confirmamos por WhatsApp."}
              </p>
            )}
            <button
              type="button"
              onClick={cambiar}
              className="mt-2 -mb-1 py-1 text-sm font-bold underline decoration-foreground/30 decoration-2 underline-offset-4 hover:decoration-foreground"
            >
              Cambiar localidad
            </button>
            {envio.estimado && (
              <p className="mt-2 text-[11px] text-muted-foreground">
                Distancia:{" "}
                <a href="https://openrouteservice.org/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  © openrouteservice by HeiGIT
                </a>{" "}
                | Data from OpenStreetMap
              </p>
            )}
          </div>
        ) : opciones ? (
          <ListaOpciones
            opciones={opciones}
            onElegir={(opcion) => {
              mover.current = "detalle";
              elegirOpcion(opcion);
            }}
            onNinguna={ningunaDeEstas}
            className="mt-3 border-t-2 border-foreground/10 pt-3"
          />
        ) : seleccion?.tipo === "faltaDireccion" ? (
          <p className="mt-3 text-sm leading-relaxed font-semibold">
            En {seleccion.nombre} el envío depende de tu dirección. Escribila con calle, número y localidad.
          </p>
        ) : mensaje ? (
          <p className="mt-3 text-sm leading-relaxed font-semibold">{mensaje}</p>
        ) : null}
      </div>
    </div>
  );
}

function Fila({ concepto, valor, gratis = false }: { concepto: string; valor: string; gratis?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-foreground/80">{concepto}</dt>
      <dd className={cn("shrink-0 text-right font-bold", gratis && "text-emerald-700")}>{valor}</dd>
    </div>
  );
}
