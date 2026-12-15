import type { Metadata } from "next";
import Link from "next/link";
import { PageHeroBand } from "@/components/hero/page-hero-band";
import { ComboBuilder } from "@/components/combo/combo-builder";
import { games } from "@/lib/games";
import { SIN_CARGO_TEXTO } from "@/lib/envio";

export const metadata: Metadata = {
  title: "Armá tu combo de juegos con hasta 30% off",
  description:
    "Elegí los juegos que quieras para tu fiesta o evento y mirá el precio final con descuento al instante, sin esperar respuesta.",
  alternates: { canonical: "/armar-combo" },
};

export default function ArmarComboPage() {
  return (
    <main className="flex-1">
      <PageHeroBand
        title="Armá tu combo"
        subtitle="Elegí los juegos que quieras y mirá el precio con descuento, en vivo."
      />
      <section className="mx-auto max-w-6xl px-4 pt-20 pb-14 sm:px-6 lg:px-12">
        <ComboBuilder games={games} />
        <p className="mt-10 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          El precio del combo es por el alquiler. El envío se suma aparte: es sin cargo en {SIN_CARGO_TEXTO}, y al resto
          de Zona Oeste tiene un precio fijo según la localidad.{" "}
          <Link
            href="/zona-de-cobertura#envio"
            className="font-bold text-foreground underline decoration-foreground/30 decoration-2 underline-offset-4 hover:decoration-foreground"
          >
            Ver el mapa con los precios del envío
          </Link>
        </p>
      </section>
    </main>
  );
}
