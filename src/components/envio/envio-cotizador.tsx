"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import Image from "next/image";
import { MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { trackShippingQuote } from "@/lib/analytics";
import {
  ZONAS,
  buscarLocalidades,
  getLocalidadEnvio,
  partidoTexto,
  precioEnvioTexto,
  type LocalidadEnvio,
} from "@/lib/envio";
import { MAPA, proyectar } from "@/lib/envio-mapa";
import type { LocalidadEnMapa } from "@/lib/envio-geo";
import { buildWhatsAppLink, envioWhatsAppMessage } from "@/lib/whatsapp";
import { WhatsAppCtaButton } from "@/components/whatsapp/whatsapp-cta-button";
import { WhatsAppIcon } from "@/components/whatsapp/whatsapp-icon";
import { WhatsAppLink } from "@/components/whatsapp/whatsapp-link";
import { ResumenZonas } from "./resumen-zonas";
import { buscarDireccion, type CandidatoDireccion } from "./actions";

type Seleccion =
  | { tipo: "envio"; slug: string; direccion?: string; punto?: [number, number] }
  | { tipo: "consultar"; nombre: string; partido: string; direccion?: string; punto?: [number, number] };

type Opcion = { clave: string; titulo: string; detalle: string; seleccion: Seleccion };

const MENSAJES = {
  sinCoincidencia:
    "No encontramos esa localidad en nuestra lista. Probá con calle y número (por ejemplo, Belgrano 450) o escribinos y te cotizamos el envío.",
  sinAltura: "Sumale la altura a la calle, por ejemplo: Belgrano 450, Morón.",
  esquina:
    "Las esquinas no las podemos ubicar. Escribí una de las dos calles con la altura aproximada, por ejemplo: Rivadavia 17500, Morón.",
  noEncontrada:
    "No encontramos esa dirección en Zona Oeste. Revisá cómo está escrita, probá con el nombre de tu localidad o escribinos y te cotizamos.",
  servicio: "No pudimos buscar direcciones en este momento. Escribí el nombre de tu localidad o consultanos por WhatsApp.",
};

function opcionDeLocalidad(l: LocalidadEnvio): Opcion {
  return {
    clave: l.slug,
    titulo: l.nombre,
    detalle: `${partidoTexto(l.partido)} · ${precioEnvioTexto(l.zona)}`,
    seleccion: { tipo: "envio", slug: l.slug },
  };
}

function opcionDeCandidato(c: CandidatoDireccion): Opcion {
  const localidad = c.slug ? getLocalidadEnvio(c.slug) : undefined;
  const lugar = localidad ? `${localidad.nombre} (${partidoTexto(localidad.partido)})` : partidoTexto(c.partido);
  return {
    clave: `${c.punto[0]},${c.punto[1]}`,
    titulo: c.direccion,
    detalle: `${lugar} · ${localidad ? precioEnvioTexto(localidad.zona) : "a consultar"}`,
    seleccion: localidad
      ? { tipo: "envio", slug: localidad.slug, direccion: c.direccion, punto: c.punto }
      : { tipo: "consultar", nombre: c.partido === "CABA" ? "Capital Federal" : c.partido, partido: c.partido, direccion: c.direccion, punto: c.punto },
  };
}

export function EnvioCotizador({ localidades }: { localidades: LocalidadEnMapa[] }) {
  const inputId = useId();
  const ayudaId = useId();
  const [texto, setTexto] = useState("");
  const [seleccion, setSeleccion] = useState<Seleccion | null>(null);
  const [opciones, setOpciones] = useState<{ titulo: string; items: Opcion[] } | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [buscando, startTransition] = useTransition();

  const tieneAltura = /\d/.test(texto);
  const sugerencias =
    !tieneAltura && texto.trim().length >= 2 && !seleccion && !opciones
      ? buscarLocalidades(texto)
          .flatMap((c) => (c.tipo === "envio" ? [c.localidad] : []))
          .slice(0, 6)
      : [];

  function elegir(sel: Seleccion, metodo: "localidad" | "direccion" | "mapa") {
    setSeleccion(sel);
    setOpciones(null);
    setMensaje(null);
    if (sel.tipo === "envio") {
      const l = getLocalidadEnvio(sel.slug);
      if (l) trackShippingQuote({ locality: l.nombre, zone: l.zona, method: metodo });
    } else {
      trackShippingQuote({ locality: sel.partido, zone: "consultar", method: metodo });
    }
  }

  function limpiarResultado() {
    setSeleccion(null);
    setOpciones(null);
    setMensaje(null);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = texto.trim();
    if (q.length < 2) return;
    limpiarResultado();

    if (!/\d/.test(q)) {
      const coincidencias = buscarLocalidades(q);
      if (coincidencias.length === 1) {
        const c = coincidencias[0];
        elegir(c.tipo === "envio" ? { tipo: "envio", slug: c.localidad.slug } : { tipo: "consultar", nombre: c.nombre, partido: c.partido }, "localidad");
      } else if (coincidencias.length > 1) {
        setOpciones({
          titulo: "¿Cuál es la tuya?",
          items: coincidencias.map((c) =>
            c.tipo === "envio"
              ? opcionDeLocalidad(c.localidad)
              : { clave: c.nombre, titulo: c.nombre, detalle: `${partidoTexto(c.partido)} · a consultar`, seleccion: { tipo: "consultar", nombre: c.nombre, partido: c.partido } },
          ),
        });
      } else {
        setMensaje(/\s(y|e|esq\.?|esquina)\s/i.test(` ${q} `) ? MENSAJES.esquina : MENSAJES.sinCoincidencia);
      }
      return;
    }

    startTransition(async () => {
      const resultado = await buscarDireccion(q);
      if (!resultado.ok) {
        setMensaje(
          resultado.error === "sin_altura" ? MENSAJES.sinAltura : resultado.error === "servicio" ? MENSAJES.servicio : MENSAJES.noEncontrada,
        );
        return;
      }
      if (resultado.candidatos.length === 1) {
        elegir(opcionDeCandidato(resultado.candidatos[0]).seleccion, "direccion");
      } else {
        setOpciones({
          titulo: "Encontramos esa calle en más de un lugar. ¿Cuál es la tuya?",
          items: resultado.candidatos.map(opcionDeCandidato),
        });
      }
    });
  }

  return (
    <div className="grid gap-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
        <form onSubmit={onSubmit} role="search" aria-label="Calcular el envío">
          <label htmlFor={inputId} className="mb-2 block font-heading text-lg font-bold">
            Escribí tu localidad o tu dirección
          </label>
          <div className="flex gap-2">
            <input
              id={inputId}
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                if (seleccion || opciones || mensaje) limpiarResultado();
              }}
              placeholder="Belgrano 450, Morón"
              aria-describedby={ayudaId}
              autoComplete="off"
              enterKeyHint="search"
              maxLength={120}
              className="h-12 w-full min-w-0 rounded-2xl border-2 border-foreground/15 bg-background px-4 text-base outline-none placeholder:text-muted-foreground focus-visible:border-secondary"
            />
            <button
              type="submit"
              disabled={buscando}
              className="inline-flex h-12 min-w-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-foreground px-3.5 text-sm font-bold text-background transition-colors hover:bg-foreground/90 disabled:opacity-70 sm:px-5"
            >
              <Search className="size-5 sm:size-4" aria-hidden="true" />
              {/* En celular queda solo la lupa, para que el ejemplo del campo entre completo. */}
              <span className="sr-only sm:not-sr-only">{buscando ? "Buscando…" : "Calcular"}</span>
            </button>
          </div>
          <div id={ayudaId} className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground/80">Podés escribirlo de dos formas:</p>
            <ul className="mt-1 grid gap-1">
              <li>
                <span className="font-semibold text-foreground/80">Calle y número</span>, y mejor si sumás la localidad:{" "}
                <Ejemplo>Belgrano 450, Morón</Ejemplo>
              </li>
              <li>
                <span className="font-semibold text-foreground/80">Solo tu localidad</span>: <Ejemplo>Ramos Mejía</Ejemplo>
              </li>
            </ul>
            <p className="mt-1.5">Si vivís en una esquina, poné una de las calles con la altura aproximada. No guardamos tu dirección.</p>
          </div>

          {sugerencias.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Localidades que coinciden">
              {sugerencias.map((l) => (
                <li key={l.slug}>
                  <button
                    type="button"
                    onClick={() => {
                      setTexto(l.nombre);
                      elegir({ tipo: "envio", slug: l.slug }, "localidad");
                    }}
                    className="rounded-xl border-[1.5px] border-foreground/15 bg-background px-3 py-1.5 text-sm font-semibold hover:border-foreground/40"
                  >
                    {l.nombre} <span className="font-normal text-muted-foreground">· {precioEnvioTexto(l.zona)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>

        <div aria-live="polite" className="min-w-0">
          {seleccion ? (
            <Resultado seleccion={seleccion} />
          ) : opciones ? (
            <div className="rounded-3xl border-2 border-foreground/10 p-5">
              <p className="mb-3 font-heading text-base font-bold">{opciones.titulo}</p>
              <ul className="grid gap-2">
                {opciones.items.map((o) => (
                  <li key={o.clave}>
                    <button
                      type="button"
                      onClick={() => elegir(o.seleccion, o.seleccion.direccion ? "direccion" : "localidad")}
                      className="flex w-full flex-col items-start rounded-2xl bg-muted px-4 py-3 text-left hover:bg-muted/70"
                    >
                      <span className="font-bold">{o.titulo}</span>
                      <span className="text-sm text-muted-foreground">{o.detalle}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : mensaje ? (
            <div className="rounded-3xl border-2 border-foreground/10 p-5">
              <p className="mb-4 text-[15px] leading-relaxed">{mensaje}</p>
              <WhatsAppCtaButton location="envio" message={envioWhatsAppMessage("mi zona", null)} variant="default">
                Consultar por WhatsApp
              </WhatsAppCtaButton>
            </div>
          ) : (
            <div className="rounded-3xl bg-muted p-5 sm:p-6">
              <p className="mb-3 font-heading text-base font-bold">Precio fijo por evento, según tu localidad</p>
              <ResumenZonas />
            </div>
          )}
        </div>
      </div>

      <MapaZonas
        localidades={localidades}
        seleccion={seleccion}
        onElegir={(slug) => {
          const l = getLocalidadEnvio(slug);
          if (l) setTexto(l.nombre);
          elegir({ tipo: "envio", slug }, "mapa");
        }}
      />
    </div>
  );
}

/** Texto de ejemplo dentro de la ayuda del buscador, para que se distinga de la explicación. */
function Ejemplo({ children }: { children: string }) {
  return <span className="rounded-md bg-muted px-1.5 py-0.5 font-medium whitespace-nowrap text-foreground">{children}</span>;
}

function Resultado({ seleccion }: { seleccion: Seleccion }) {
  if (seleccion.tipo === "consultar") {
    return (
      <div className="rounded-3xl border-2 border-foreground/10 p-5 sm:p-6">
        {seleccion.direccion && <p className="mb-1 text-sm text-muted-foreground">{seleccion.direccion}</p>}
        <p className="font-heading text-2xl font-extrabold">Te cotizamos el envío</p>
        <p className="mt-2 mb-5 text-[15px] leading-relaxed text-muted-foreground">
          {seleccion.direccion ? "Esa dirección" : seleccion.nombre} queda fuera de las zonas con precio fijo, pero
          llegamos igual. Escribinos y te pasamos el precio del envío.
        </p>
        <WhatsAppCtaButton location="envio" variant="default" message={envioWhatsAppMessage(seleccion.nombre, null)}>
          Pedir cotización por WhatsApp
        </WhatsAppCtaButton>
      </div>
    );
  }

  const localidad = getLocalidadEnvio(seleccion.slug);
  if (!localidad) return null;
  const zona = ZONAS[localidad.zona];
  const gratis = zona.precio === 0;
  const precio = precioEnvioTexto(localidad.zona);

  return (
    <div className={cn("rounded-3xl p-5 sm:p-6", gratis ? "bg-emerald-50 ring-2 ring-emerald-600" : "bg-muted")}>
      <p className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
        <MapPin className="size-4" aria-hidden="true" />
        {seleccion.direccion ? `${seleccion.direccion}, ` : ""}
        {localidad.nombre} ({partidoTexto(localidad.partido)})
      </p>
      <p className={cn("mt-1 font-heading text-3xl font-extrabold tracking-tight", gratis ? "text-emerald-800" : "text-foreground")}>
        {gratis ? "Envío sin cargo" : `Envío: ${precio}`}
      </p>
      <p className="mt-2 mb-5 text-[15px] leading-relaxed text-foreground/80">
        {gratis
          ? "Llevamos y retiramos los juegos sin costo extra."
          : `Precio fijo por evento (zona ${zona.id}): es el mismo si alquilás un juego o varios. Incluye llevar y retirar los juegos.`}
      </p>
      <WhatsAppCtaButton location="envio" variant="default" message={envioWhatsAppMessage(localidad.nombre, precio)}>
        Consultar disponibilidad
      </WhatsAppCtaButton>
    </div>
  );
}

function MapaZonas({
  localidades,
  seleccion,
  onElegir,
}: {
  localidades: LocalidadEnMapa[];
  seleccion: Seleccion | null;
  onElegir: (slug: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const slugElegido = seleccion?.tipo === "envio" ? seleccion.slug : null;
  const pin = seleccion?.punto ? proyectar(seleccion.punto[0], seleccion.punto[1]) : null;
  const enfoque = pin ?? localidades.find((l) => l.slug === (slugElegido ?? "moron"))?.etiqueta ?? null;
  const [enfoqueX, enfoqueY] = enfoque ?? [null, null];

  // En celular y tablet el mapa es más ancho que la pantalla y se desliza solo hacia los costados
  // (el gesto vertical siempre mueve la página, así el mapa no "atrapa" el scroll). Lo centramos
  // en Morón al abrir y en la localidad o el pin cada vez que cambia el resultado.
  const primeraVez = useRef(true);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || enfoqueX === null || el.scrollWidth <= el.clientWidth) return;
    el.scrollTo({
      left: enfoqueX * (el.scrollWidth / MAPA.ancho) - el.clientWidth / 2,
      behavior: primeraVez.current ? "instant" : "smooth",
    });
    primeraVez.current = false;
  }, [enfoqueX]);

  // El globito con el precio se puede cerrar; vuelve a aparecer al elegir otra cosa.
  const claveSeleccion = seleccion ? `${slugElegido ?? ""}|${pin?.join(",") ?? ""}` : null;
  const [globoCerrado, setGloboCerrado] = useState<string | null>(null);
  const globo =
    seleccion && enfoqueX !== null && enfoqueY !== null && claveSeleccion !== globoCerrado
      ? { x: enfoqueX, y: pin ? enfoqueY - 84 : enfoqueY - 34 }
      : null;

  const nombres = new Map(localidades.map((l) => [l.slug, getLocalidadEnvio(l.slug)]));

  return (
    <figure className="min-w-0">
      <div
        ref={scrollRef}
        className="relative overflow-x-auto overflow-y-hidden rounded-3xl border-2 border-foreground/10 bg-[#f2f2f2] lg:overflow-hidden"
      >
        <div className="relative w-[900px] sm:w-[1000px] lg:w-full">
          <Image
            src="/mapa/zona-oeste.webp"
            alt=""
            width={MAPA.ancho}
            height={MAPA.alto}
            sizes="(min-width: 1024px) 1060px, (min-width: 640px) 1000px, 900px"
            className="block h-auto w-full select-none"
            draggable={false}
          />
          <svg
            viewBox={`0 0 ${MAPA.ancho} ${MAPA.alto}`}
            className="absolute inset-0 h-full w-full"
            role="img"
            aria-label="Mapa de las zonas de envío. La misma información está en la lista de localidades de esta página."
          >
            {localidades.map((l) => {
              const loc = nombres.get(l.slug);
              if (!loc) return null;
              const elegido = l.slug === slugElegido;
              return (
                <path
                  key={l.slug}
                  d={l.path}
                  fill={ZONAS[loc.zona].color}
                  fillOpacity={elegido ? 0.72 : 0.5}
                  stroke="#ffffff"
                  strokeWidth={3}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-[fill-opacity] hover:[fill-opacity:0.68]"
                  onClick={() => onElegir(l.slug)}
                >
                  <title>{`${loc.nombre}: ${precioEnvioTexto(loc.zona)}`}</title>
                </path>
              );
            })}
            {slugElegido && (
              <path
                d={localidades.find((l) => l.slug === slugElegido)?.path}
                fill="none"
                stroke="#1b2a41"
                strokeWidth={6}
                strokeLinejoin="round"
                pointerEvents="none"
              />
            )}
            <g pointerEvents="none" fontFamily="var(--font-sans), system-ui, sans-serif" textAnchor="middle">
              {localidades.map((l) => {
                const loc = nombres.get(l.slug);
                if (!loc) return null;
                const [x, y] = l.etiqueta;
                return (
                  <g key={l.slug} paintOrder="stroke" stroke="#ffffff" strokeWidth={7} strokeLinejoin="round">
                    <text x={x} y={y - 4} fontSize={32} fontWeight={800} fill="#1b2a41">
                      {loc.nombreCorto ?? loc.nombre}
                    </text>
                    <text x={x} y={y + 29} fontSize={28} fontWeight={600} fill="#1b2a41">
                      {precioEnvioTexto(loc.zona)}
                    </text>
                  </g>
                );
              })}
            </g>
            {pin && (
              <g transform={`translate(${pin[0]} ${pin[1]})`} pointerEvents="none">
                <path
                  d="M0 0 C -6 -18 -26 -30 -26 -52 A 26 26 0 1 1 26 -52 C 26 -30 6 -18 0 0 Z"
                  fill="#1b2a41"
                  stroke="#ffffff"
                  strokeWidth={5}
                />
                <circle cx={0} cy={-52} r={10} fill="#ffffff" />
              </g>
            )}
          </svg>
          {globo && seleccion && (
            <GloboPrecio
              seleccion={seleccion}
              x={globo.x}
              y={globo.y}
              onCerrar={() => setGloboCerrado(claveSeleccion)}
            />
          )}
        </div>
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13px] text-muted-foreground">
        <span>
          Tocá una localidad para ver su precio.<span className="lg:hidden"> Deslizá el mapa para ver el resto.</span> Las
          zonas sin color se cotizan.
        </span>
        <span>
          Mapa:{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            © OpenStreetMap
          </a>{" "}
          ·{" "}
          <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            © OpenMapTiles
          </a>{" "}
          ·{" "}
          <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            OpenFreeMap
          </a>
        </span>
      </figcaption>
    </figure>
  );
}

/**
 * Globito sobre el mapa con el precio de lo elegido, para quien toca una localidad: la tarjeta
 * del resultado queda arriba del mapa y, sobre todo en el celular, fuera de la pantalla.
 * Repite lo que ya anuncia esa tarjeta (región aria-live), por eso no se lee ni se enfoca.
 */
function GloboPrecio({ seleccion, x, y, onCerrar }: { seleccion: Seleccion; x: number; y: number; onCerrar: () => void }) {
  const localidad = seleccion.tipo === "envio" ? getLocalidadEnvio(seleccion.slug) : undefined;
  const titulo = localidad?.nombre ?? (seleccion.tipo === "consultar" ? seleccion.nombre : "");
  const precio = localidad ? precioEnvioTexto(localidad.zona) : null;
  const gratis = localidad ? ZONAS[localidad.zona].precio === 0 : false;

  const px = (x / MAPA.ancho) * 100;
  const py = (y / MAPA.alto) * 100;
  // Cerca de los bordes el globo se corre hacia adentro para no quedar cortado.
  const horizontal = px < 16 ? "-translate-x-6" : px > 84 ? "-translate-x-[calc(100%-1.5rem)]" : "-translate-x-1/2";
  const arriba = py > 18;

  return (
    <div
      aria-hidden="true"
      className={cn("absolute z-10 w-max max-w-[15rem]", horizontal, arriba ? "-translate-y-full" : "translate-y-14")}
      style={{ left: `${px}%`, top: `${py}%` }}
    >
      <div className="relative rounded-2xl bg-foreground py-2.5 pr-9 pl-3.5 text-background shadow-[0_8px_24px_rgba(27,42,65,0.28)]">
        <p className="text-[13px] leading-tight font-semibold text-background/80">{titulo}</p>
        <p className={cn("font-heading text-lg leading-tight font-extrabold", gratis ? "text-emerald-300" : "text-background")}>
          {precio ? (gratis ? "Envío sin cargo" : `Envío ${precio}`) : "Envío a consultar"}
        </p>
        <WhatsAppLink
          href={buildWhatsAppLink(envioWhatsAppMessage(titulo, precio))}
          location="envio"
          tabIndex={-1}
          className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-bold text-brand-yellow underline-offset-2 hover:underline"
        >
          <WhatsAppIcon className="size-3.5" />
          Consultar por WhatsApp
        </WhatsAppLink>
        <button
          type="button"
          tabIndex={-1}
          onClick={onCerrar}
          className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full text-background/70 hover:bg-background/10 hover:text-background"
        >
          <X className="size-4" />
          <span className="sr-only">Cerrar</span>
        </button>
      </div>
    </div>
  );
}
