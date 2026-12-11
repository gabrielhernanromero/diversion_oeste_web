import type { Metadata } from "next";
import Link from "next/link";
import { games } from "@/lib/games";
import { WhatsAppCtaBand } from "@/components/cta/whatsapp-cta-band";
import { GamesGrid } from "@/components/games/games-grid";
import { HomeHero } from "@/components/home/home-hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { Testimonials } from "@/components/home/testimonials";
import { InstagramBand } from "@/components/home/instagram-band";
import { CoverageSection } from "@/components/coverage/coverage-section";
import { AboutSection } from "@/components/home/about-section";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <main className="flex-1">
      <HomeHero />

      <section className="mx-auto max-w-6xl px-4 pt-20 pb-16 sm:px-6 sm:pt-24 sm:pb-24 lg:px-12">
        <div className="mb-8 sm:mb-12">
          <h2 className="mb-2.5 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[42px]">
            Nuestros juegos
          </h2>
          <p className="max-w-2xl text-[17px] text-muted-foreground">
            Seis opciones para animar cualquier evento, con o sin lluvia. Precios de referencia por 6 horas de
            alquiler.
          </p>
        </div>
        <GamesGrid games={games} variant="preview" />
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href="/armar-combo"
            className="rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Armá tu combo y ahorrá hasta 30%
          </Link>
          <Link
            href="/juegos-para-eventos"
            className="text-sm font-bold text-primary-deep underline decoration-primary-deep/30 decoration-2 underline-offset-4 hover:decoration-primary-deep"
          >
            ¿No sabés cuál elegir? Mirá qué juegos van con tu evento
          </Link>
        </div>
      </section>

      <AboutSection />

      <HowItWorks />

      <Testimonials />

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-12">
        <CoverageSection layout="wide" />
      </section>

      <InstagramBand />

      <WhatsAppCtaBand
        heading="¿Listo para el próximo festejo?"
        subtext="Contanos la fecha y te respondemos con disponibilidad y precio."
      />
    </main>
  );
}
