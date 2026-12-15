"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  COLOR_POR_DISTANCIA,
  ZONAS,
  getLocalidadEnvio,
  getLocalidadSegunDireccion,
  partidoTexto,
  precioEnvioTexto,
  precioTexto,
} from "@/lib/envio";
import { MAPA, dentroDelMapa, proyectar } from "@/lib/envio-mapa";
import type { LocalidadEnMapa } from "@/lib/envio-geo";
import { buildWhatsAppLink, envioWhatsAppMessage } from "@/lib/whatsapp";
import { WhatsAppCtaButton } from "@/components/whatsapp/whatsapp-cta-button";
import { WhatsAppIcon } from "@/components/whatsapp/whatsapp-icon";
import { WhatsAppLink } from "@/components/whatsapp/whatsapp-link";
import { ResumenZonas } from "./resumen-zonas";
import { ListaOpciones, Sugerencias } from "./opciones-envio";
import { useBuscadorEnvio, type Seleccion } from "./use-buscador-envio";

export function EnvioCotizador({ localidades }: { localidades: LocalidadEnMapa[] }) {
  const inputId = useId();
  const ayudaId = useId();
  const { texto, setTexto, escribir, seleccion, opciones, mensaje, buscando, sugerencias, buscar, elegir, elegirOpcion, elegirSugerencia, ningunaDeEstas } =
    useBuscadorEnvio();

  return (
    <div className="grid gap-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
        <form onSubmit={buscar} role="search" aria-label="Calcular el envío">
          <label htmlFor={inputId} className="mb-2 block font-heading text-lg font-bold">
            Escribí tu localidad o tu dirección
          </label>
          <div className="flex gap-2">
            <input
              id={inputId}
              value={texto}
              onChange={(e) => escribir(e.target.value)}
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
                <span className="font-semibold text-foreground/80">Solo tu localidad</span>: <Ejemplo>Ramos Mejía</Ejemplo> o{" "}
                <Ejemplo>Banfield</Ejemplo>
              </li>
            </ul>
            <p className="mt-1.5">Si vivís en una esquina, poné una de las calles con la altura aproximada. No guardamos tu dirección.</p>
          </div>

          <Sugerencias localidades={sugerencias} onElegir={elegirSugerencia} />
        </form>

        <div aria-live="polite" className="min-w-0">
          {seleccion ? (
            <Resultado seleccion={seleccion} />
          ) : opciones ? (
            <ListaOpciones opciones={opciones} onElegir={elegirOpcion} onNinguna={ningunaDeEstas} />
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
          const segunDireccion = getLocalidadSegunDireccion(slug);
          const l = segunDireccion ?? getLocalidadEnvio(slug);
          if (!l) return;
          setTexto(l.nombre);
          elegir(segunDireccion ? { tipo: "faltaDireccion", slug, nombre: l.nombre } : { tipo: "envio", slug }, "mapa");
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
  if (seleccion.tipo === "faltaDireccion") {
    return (
      <div className="rounded-3xl border-2 border-foreground/10 p-5 sm:p-6">
        <p className="font-heading text-2xl font-extrabold">En {seleccion.nombre} depende de tu dirección</p>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
          Escribí en el buscador tu calle, el número y la localidad, y te decimos el precio del envío.
        </p>
      </div>
    );
  }

  if (seleccion.tipo === "distancia") {
    const { nombre, partido, precio, direccion } = seleccion;
    const lugar = partido === "CABA" ? (nombre === "Capital Federal" ? nombre : `${nombre} (Capital Federal)`) : nombre === partido ? nombre : `${nombre} (${partidoTexto(partido)})`;
    return (
      <div className="rounded-3xl bg-muted p-5 sm:p-6">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          {direccion ? `${direccion}, ` : ""}
          {lugar}
        </p>
        <p className="mt-1 font-heading text-3xl font-extrabold tracking-tight">
          {precio === null ? "Te cotizamos el envío" : precio === 0 ? "Envío sin cargo" : `Envío estimado: ${precioTexto(precio)}`}
        </p>
        <p className="mt-2 mb-5 text-[15px] leading-relaxed text-foreground/80">
          {precio === null
            ? "Queda lejos de nuestra zona habitual, pero escribinos y te pasamos el precio del envío."
            : `Calculado según la distancia${direccion ? "" : " al centro de la localidad"}. Es un precio por evento, para uno o varios juegos, e incluye llevarlos y retirarlos. Te lo confirmamos por WhatsApp.`}
        </p>
        <WhatsAppCtaButton
          location="envio"
          variant="default"
          message={envioWhatsAppMessage(nombre, precio === null ? null : precioTexto(precio), true)}
        >
          {precio === null ? "Pedir cotización por WhatsApp" : "Confirmar por WhatsApp"}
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
  const slugElegido = seleccion && seleccion.tipo !== "distancia" ? seleccion.slug : null;
  const pin = seleccion?.punto && dentroDelMapa(...seleccion.punto) ? proyectar(...seleccion.punto) : null;
  // Dónde está lo elegido dentro del mapa, o null si queda afuera (Banfield): ahí no hay globito.
  const ancla = pin ?? localidades.find((l) => l.slug === slugElegido)?.etiqueta ?? null;
  const fueraDelMapa = seleccion?.tipo === "distancia" && !ancla;
  const enfoqueX = (ancla ?? localidades.find((l) => l.slug === "moron")?.etiqueta)?.[0] ?? null;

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
    seleccion && ancla && claveSeleccion !== globoCerrado ? { x: ancla[0], y: ancla[1] - (pin ? 84 : 34) } : null;

  const enMapa = localidades.flatMap((l) => {
    const fija = getLocalidadEnvio(l.slug);
    const loc = fija ?? getLocalidadSegunDireccion(l.slug);
    if (!loc) return [];
    return [
      {
        ...l,
        nombre: loc.nombre,
        nombreCorto: loc.nombreCorto ?? loc.nombre,
        color: fija ? ZONAS[fija.zona].color : COLOR_POR_DISTANCIA,
        precio: fija ? precioEnvioTexto(fija.zona) : "Estimado",
      },
    ];
  });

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
            {enMapa.map((l) => {
              const elegido = l.slug === slugElegido;
              return (
                <path
                  key={l.slug}
                  d={l.path}
                  fillRule="evenodd"
                  fill={l.color}
                  fillOpacity={elegido ? 0.72 : 0.5}
                  stroke="#ffffff"
                  strokeWidth={3}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-[fill-opacity] hover:[fill-opacity:0.68]"
                  onClick={() => onElegir(l.slug)}
                >
                  <title>{`${l.nombre}: ${l.precio}`}</title>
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
              {enMapa.map((l) => {
                const [x, y] = l.etiqueta;
                return (
                  <g key={l.slug} paintOrder="stroke" stroke="#ffffff" strokeWidth={7} strokeLinejoin="round">
                    <text x={x} y={y - 4} fontSize={32} fontWeight={800} fill="#1b2a41">
                      {l.nombreCorto}
                    </text>
                    <text x={x} y={y + 29} fontSize={28} fontWeight={600} fill="#1b2a41">
                      {l.precio}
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
      {fueraDelMapa && (
        <p className="mt-3 text-[15px] font-semibold">
          {seleccion.nombre} queda fuera de este mapa: el precio del envío está arriba, en el resultado.
        </p>
      )}
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13px] text-muted-foreground">
        <span>
          Tocá una localidad para ver su precio.<span className="lg:hidden"> Deslizá el mapa para ver el resto.</span> ¿No
          está la tuya? Escribila en el buscador.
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
          . Distancias:{" "}
          <a href="https://openrouteservice.org/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            © openrouteservice by HeiGIT
          </a>{" "}
          | Data from OpenStreetMap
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
  const titulo = seleccion.tipo === "envio" ? (localidad?.nombre ?? "") : seleccion.nombre;
  const estimado = seleccion.tipo === "distancia";
  const monto = localidad ? ZONAS[localidad.zona].precio : estimado ? seleccion.precio : null;
  const precio = monto === null ? null : precioTexto(monto);
  const gratis = monto === 0;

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
          {seleccion.tipo === "faltaDireccion"
            ? "Según tu dirección"
            : !precio
              ? "Envío a consultar"
              : gratis
                ? "Envío sin cargo"
                : `Envío ${estimado ? "estimado " : ""}${precio}`}
        </p>
        <WhatsAppLink
          href={buildWhatsAppLink(envioWhatsAppMessage(titulo, precio, estimado))}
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
