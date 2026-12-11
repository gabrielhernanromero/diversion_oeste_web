import type { Metadata } from "next";
import Link from "next/link";
import { PageHeroBand } from "@/components/hero/page-hero-band";
import { WhatsAppCtaBand } from "@/components/cta/whatsapp-cta-band";
import { WhatsAppLink } from "@/components/whatsapp/whatsapp-link";
import { JsonLd } from "@/components/seo/json-ld";
import { COVERAGE_GROUPS } from "@/lib/coverage";
import { getPublishedLocalidades } from "@/lib/localidades";
import { games } from "@/lib/games";
import { formatPrecio } from "@/lib/combo";
import { coverageJsonLd } from "@/lib/seo";
import { buildWhatsAppLink, coverageWhatsAppMessage } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Zona de cobertura: alquiler de juegos en Zona Oeste, CABA y GBA",
  description:
    "Alquiler de juegos para eventos en Morón, Castelar, Haedo, Ituzaingó, Hurlingham, Merlo, Ramos Mejía, San Justo y toda la Zona Oeste del GBA. También Capital Federal y resto del GBA.",
  alternates: { canonical: "/zona-de-cobertura" },
};

export default function ZonaDeCoberturaPage() {
  const localidadesConPagina = new Map(getPublishedLocalidades().map((l) => [l.name, l.slug]));

  return (
    <main className="flex-1">
      <JsonLd data={coverageJsonLd()} />
      <PageHeroBand
        title="Zona de cobertura"
        subtitle="Llevamos, armamos y retiramos los juegos en toda la Zona Oeste. También vamos a Capital Federal y al resto del GBA."
      />

      <section aria-labelledby="partidos-heading" className="mx-auto max-w-6xl px-4 pt-16 pb-14 sm:px-6 sm:pt-20 lg:px-12">
        <h2 id="partidos-heading" className="mb-2.5 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
          Zona Oeste, partido por partido
        </h2>
        <p className="mb-10 max-w-2xl text-[17px] text-muted-foreground">
          Estas son las localidades donde trabajamos habitualmente. Si la tuya no aparece pero está cerca, escribinos
          igual.
        </p>
        <div className="grid gap-x-12 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {COVERAGE_GROUPS.map((group) => (
            <section key={group.partido} aria-labelledby={`partido-${group.partido}`}>
              <h3
                id={`partido-${group.partido}`}
                className="mb-3 border-b-2 border-foreground/10 pb-2 font-heading text-xl font-bold"
              >
                Partido de {group.partido}
              </h3>
              <ul className="flex flex-wrap gap-2">
                {group.localities.map((locality) => {
                  const slug = localidadesConPagina.get(locality);
                  const chip =
                    "inline-block rounded-xl border-[1.5px] border-secondary bg-secondary/10 px-3.5 py-2 text-sm font-semibold text-foreground";
                  return (
                    <li key={locality}>
                      {slug ? (
                        <Link href={`/zona-de-cobertura/${slug}`} className={`${chip} underline-offset-4 hover:underline`}>
                          {locality}
                        </Link>
                      ) : (
                        <span className={chip}>{locality}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-12">
        <div className="grid gap-10 border-t border-foreground/10 pt-12 lg:grid-cols-2 lg:gap-14">
          <div>
            <h2 className="mb-3 font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
              Capital Federal y resto del GBA
            </h2>
            <p className="mb-5 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
              Fuera de Zona Oeste también llegamos, con el mismo servicio: llevamos los juegos en vehículo propio, los
              armamos y al terminar los retiramos. El costo del traslado se cotiza según la distancia real a tu evento.
            </p>
            <WhatsAppLink
              href={buildWhatsAppLink(coverageWhatsAppMessage())}
              location="coverage"
              className="font-bold text-primary-deep underline decoration-2 underline-offset-4 hover:decoration-primary"
            >
              Consultá si llegamos a tu zona
            </WhatsAppLink>
          </div>
          <div>
            <h2 className="mb-3 font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
              Juegos disponibles en todas las zonas
            </h2>
            <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
              {games.map((game) => (
                <li key={game.slug}>
                  <Link
                    href={`/juegos/${game.slug}`}
                    className="flex items-baseline justify-between gap-4 py-3 font-semibold hover:text-primary-deep"
                  >
                    <span>Alquiler de {game.name}</span>
                    <span className="shrink-0 font-heading font-extrabold text-primary-deep">
                      ${formatPrecio(game.precio)}{" "}
                      <span className="text-xs font-semibold text-muted-foreground">/ 6 hs</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/armar-combo"
              className="mt-5 inline-block rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Armá tu combo y ahorrá hasta 30%
            </Link>
          </div>
        </div>
      </section>

      <WhatsAppCtaBand
        heading="¿Tu evento es en otra zona?"
        subtext="Contanos la localidad y la fecha, y te pasamos disponibilidad y precio con el traslado."
      />
    </main>
  );
}
