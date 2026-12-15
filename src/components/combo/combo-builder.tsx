"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Game } from "@/lib/games";
import { getDescuentoPorCantidad, formatPrecio } from "@/lib/combo";
import { armarPresupuesto } from "@/lib/presupuesto";
import { trackEvent } from "@/lib/analytics";
import { useBottomUiHeight } from "@/lib/bottom-ui";
import { buildWhatsAppLink, comboWhatsAppMessage } from "@/lib/whatsapp";
import { WhatsAppCtaButton } from "@/components/whatsapp/whatsapp-cta-button";
import { WhatsAppLink } from "@/components/whatsapp/whatsapp-link";
import { WhatsAppIcon } from "@/components/whatsapp/whatsapp-icon";
import { useEnvioElegido } from "@/components/envio/envio-elegido";
import { PresupuestoEnvio } from "@/components/envio/presupuesto-envio";

type ComboBuilderProps = {
  games: Game[];
};

/** Mensaje que empuja al siguiente escalón de descuento (mismos % de lib/combo.ts). */
function nextTierHint(cantidad: number, total: number): string {
  if (cantidad >= total) return "¡Tenés el descuento máximo!";
  const next = getDescuentoPorCantidad(cantidad + 1);
  if (cantidad === 0) return `Elegí 2 juegos y ya tenés ${getDescuentoPorCantidad(2)}% OFF.`;
  return `Sumá 1 juego más y pasás a ${next}% OFF.`;
}

export function ComboBuilder({ games }: ComboBuilderProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const barRef = useRef<HTMLDivElement>(null);
  const envio = useEnvioElegido();

  const selectedGames = useMemo(() => games.filter((game) => selected.includes(game.slug)), [games, selected]);
  const cantidad = selectedGames.length;
  const presupuesto = armarPresupuesto(selectedGames, envio);
  const { precioLista, descuento, juegos: precioFinal, total } = presupuesto;
  const mensaje = comboWhatsAppMessage(selectedGames, envio);
  const ahorro = precioLista - precioFinal;
  const names = selectedGames.map((game) => game.name);
  const hint = nextTierHint(cantidad, games.length);
  const ladder = Array.from({ length: games.length - 1 }, (_, i) => i + 2).map((n) => ({
    cantidad: n,
    descuento: getDescuentoPorCantidad(n),
  }));

  // Barra fija del celular: publica su alto (para correr el botón flotante) y marca el <html>
  // para esconder el flotante genérico mientras la barra ya ofrece el WhatsApp del combo.
  useBottomUiHeight("combo-bar", barRef, cantidad > 0);
  useEffect(() => {
    const root = document.documentElement;
    if (cantidad > 0) root.dataset.comboBar = "";
    else delete root.dataset.comboBar;
    return () => {
      delete root.dataset.comboBar;
    };
  }, [cantidad]);

  function toggle(game: Game) {
    const adding = !selected.includes(game.slug);
    const nextCount = cantidad + (adding ? 1 : -1);
    setSelected((prev) => (adding ? [...prev, game.slug] : prev.filter((s) => s !== game.slug)));
    trackEvent("combo_toggle", {
      game: game.name,
      action: adding ? "add" : "remove",
      games_count: nextCount,
      discount: getDescuentoPorCantidad(nextCount),
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
      <div>
        <div className="mb-6">
          <p className="mb-3 text-center font-heading text-lg font-bold sm:text-left">Cuantos más juegos, más ahorrás</p>
          <ol aria-label="Descuento según la cantidad de juegos" className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {ladder.map((tier) => {
              const reached = cantidad >= tier.cantidad;
              const current = cantidad === tier.cantidad;
              return (
                <li
                  key={tier.cantidad}
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "flex flex-col items-center rounded-xl border-2 px-1 py-2 text-center transition-colors duration-200",
                    reached ? "border-foreground bg-foreground text-background" : "border-foreground/10 bg-background text-foreground",
                    current && "ring-2 ring-brand-yellow ring-offset-2",
                  )}
                >
                  <span className="font-heading text-base leading-none font-extrabold sm:text-xl">{tier.descuento}%</span>
                  <span className={cn("mt-1 text-[11px] font-semibold sm:text-xs", reached ? "text-background/80" : "text-foreground/70")}>
                    {tier.cantidad} juegos
                  </span>
                </li>
              );
            })}
          </ol>
          <p aria-live="polite" className="mt-3 text-center text-sm font-semibold text-primary-deep sm:text-left">
            {hint}
          </p>
        </div>

        <h2 className="sr-only">Elegí tus juegos</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {games.map((game) => {
            const active = selected.includes(game.slug);
            return (
              <button
                key={game.slug}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(game)}
                className={cn(
                  "relative flex flex-col overflow-hidden rounded-xl border-2 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active ? "border-secondary" : "border-transparent hover:border-secondary/30"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-2 right-2 z-10 flex size-6 items-center justify-center rounded-full border-2 transition-colors",
                    active ? "border-secondary bg-secondary text-secondary-foreground" : "border-foreground/20 bg-background text-transparent"
                  )}
                >
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
                <div className="relative aspect-[4/3] w-full bg-background">
                  <Image
                    src={game.image}
                    alt={game.name}
                    fill
                    sizes="(min-width: 1024px) 240px, 45vw"
                    className="object-contain p-3"
                  />
                </div>
                <div className={cn("flex flex-col gap-0.5 px-3.5 py-3", active ? "bg-secondary text-secondary-foreground" : "bg-muted text-foreground")}>
                  <span className="font-heading text-base font-bold">{game.name}</span>
                  <span className="text-sm font-bold">
                    ${formatPrecio(game.precio)} <span className="text-xs font-medium opacity-80">/ 6 hs</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        {cantidad > 0 && (
          <section id="envio-combo" aria-label="Precio con envío" className="mt-6 scroll-mt-28 rounded-3xl bg-muted p-2 lg:hidden">
            <PresupuestoEnvio presupuesto={presupuesto} />
          </section>
        )}
        {/* Espacio para que la barra fija del celular no tape lo último. */}
        {cantidad > 0 && <div aria-hidden="true" className="h-24 lg:hidden" />}
      </div>

      <div className="hidden rounded-3xl bg-foreground p-6 [--focus-ring:var(--color-brand-yellow)] text-background lg:sticky lg:top-28 lg:block lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto">
        {cantidad === 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-base font-medium text-background/85">Elegí al menos un juego para ver tu precio.</p>
            <p className="text-sm text-background/70">Precio por 6 horas de alquiler, con el descuento ya aplicado.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 text-sm text-background/75">
              <span>
                {cantidad} {cantidad === 1 ? "juego elegido" : "juegos elegidos"}
              </span>
              {descuento > 0 && (
                <span className="rounded-full bg-brand-yellow px-3 py-1 text-xs font-bold text-foreground">
                  {descuento}% OFF
                </span>
              )}
            </div>
            <ul className="flex flex-col gap-1 text-sm text-background/85">
              {names.map((name) => (
                <li key={name} className="flex items-center gap-2">
                  <Check className="size-3.5 text-secondary" strokeWidth={3} aria-hidden="true" />
                  {name}
                </li>
              ))}
            </ul>
            <div>
              {descuento > 0 && <p className="text-sm text-background/60 line-through">${formatPrecio(precioLista)}</p>}
              <p className="font-heading text-4xl font-extrabold text-primary">
                ${formatPrecio(precioFinal)} <span className="text-base font-semibold text-background/70">/ 6 hs</span>
              </p>
              {ahorro > 0 && <p className="mt-1 text-sm font-semibold text-brand-yellow">Ahorrás ${formatPrecio(ahorro)}</p>}
            </div>
            <PresupuestoEnvio presupuesto={presupuesto} />
            <WhatsAppCtaButton
              location="combo"
              variant="default"
              message={mensaje}
              games={names}
              value={precioFinal}
              className="w-full justify-center px-4"
            >
              Consultar combo por WhatsApp
            </WhatsAppCtaButton>
          </div>
        )}
      </div>

      {cantidad > 0 && (
        <div
          ref={barRef}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-background/10 bg-foreground [--focus-ring:var(--color-brand-yellow)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-background shadow-[0_-8px_24px_rgba(27,42,65,0.25)] lg:hidden"
        >
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-background/75">
                {cantidad} {cantidad === 1 ? "juego" : "juegos"}
                {descuento > 0 && (
                  <span className="ml-1.5 rounded-full bg-brand-yellow px-2 py-0.5 text-[11px] font-bold text-foreground">
                    {descuento}% OFF
                  </span>
                )}
              </p>
              <p className="font-heading text-2xl leading-tight font-extrabold text-primary">
                ${formatPrecio(total?.monto ?? precioFinal)}
                {descuento > 0 && !total && (
                  <span className="ml-2 text-sm font-medium text-background/60 line-through max-[389px]:hidden">${formatPrecio(precioLista)}</span>
                )}
              </p>
              <a href="#envio-combo" className="block truncate text-xs font-semibold text-background/85 underline underline-offset-2">
                {/* Corto a propósito: comparte el renglón con el botón y no tiene que cortarse. */}
                {!envio
                  ? "+ envío: calculalo"
                  : !total
                    ? "+ envío a cotizar"
                    : presupuesto.fleteAparte
                      ? "Con envío, sin el flete"
                      : envio.estimado
                        ? "Con envío estimado"
                        : "Con envío incluido"}
              </a>
            </div>
            <WhatsAppLink
              href={buildWhatsAppLink(mensaje)}
              location="combo_bar"
              games={names}
              value={precioFinal}
              className="flex shrink-0 items-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition-transform active:scale-95"
            >
              <WhatsAppIcon className="size-5" />
              Consultar combo
            </WhatsAppLink>
          </div>
        </div>
      )}
    </div>
  );
}
