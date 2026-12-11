import Link from "next/link";
import { games } from "@/lib/games";
import { formatPrecio, getDescuentoPorCantidad } from "@/lib/combo";
import { WhatsAppCtaButton } from "@/components/whatsapp/whatsapp-cta-button";
import { Bunting } from "@/components/decor/bunting";
import { HeroPhotos } from "./hero-photos";

// Los números del hero salen de los datos reales: si cambia un precio o un descuento en
// games.ts / combo.ts, el hero se actualiza solo.
const PRECIO_DESDE = Math.min(...games.map((game) => game.precio));
const DESCUENTO_MAXIMO = getDescuentoPorCantidad(games.length);

function Ticket({ stub, value, detail }: { stub: string; value: string; detail: string }) {
  return (
    <li className="ticket flex items-stretch bg-white text-foreground">
      <span className="flex items-center py-2 pr-3 pl-4 text-sm font-semibold">{stub}</span>
      <span className="flex flex-col justify-center border-l-2 border-dashed border-foreground/25 py-2 pr-5 pl-3">
        <span className="font-heading text-xl leading-tight font-extrabold sm:text-2xl">{value}</span>
        <span className="text-xs font-medium text-foreground/75">{detail}</span>
      </span>
    </li>
  );
}

export function HomeHero() {
  return (
    <>
      <section className="overflow-hidden bg-brand-yellow pt-28 pb-16 sm:pt-32 lg:pb-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-12">
          <div>
            <h1 className="font-heading text-[2.6rem] leading-[1.02] font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-[3.4rem] lg:text-[3.6rem]">
              Alquiler de juegos para eventos y fiestas en Zona Oeste
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-foreground/85 sm:text-xl">
              Metegol, pool, beer pong, yenga gigante, penta tejo y castillo inflable para cumpleaños, fiestas de 15,
              empresas y colegios. Llevamos, armamos y retiramos.
            </p>
            <ul className="mt-7 flex flex-wrap gap-3" aria-label="Precios">
              <Ticket stub="desde" value={`$${formatPrecio(PRECIO_DESDE)}`} detail="por 6 horas" />
              <Ticket stub="hasta" value={`${DESCUENTO_MAXIMO}% OFF`} detail="armando tu combo" />
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <WhatsAppCtaButton
                location="hero"
                variant="default"
                className="bg-foreground text-background hover:bg-foreground/90"
              >
                Consultar por WhatsApp
              </WhatsAppCtaButton>
              <Link
                href="/armar-combo"
                className="inline-flex items-center rounded-2xl bg-white px-6 py-3 text-base font-bold text-foreground transition-colors hover:bg-white/80 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foreground"
              >
                Armá tu combo
              </Link>
            </div>
          </div>
          <HeroPhotos />
        </div>
      </section>
      <Bunting />
    </>
  );
}
