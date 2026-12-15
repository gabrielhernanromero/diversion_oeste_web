import type { Metadata } from "next";
import Link from "next/link";
import { PageHeroBand } from "@/components/hero/page-hero-band";
import { WhatsAppCtaBand } from "@/components/cta/whatsapp-cta-band";
import { WhatsAppLink } from "@/components/whatsapp/whatsapp-link";
import { EnvioCotizador } from "@/components/envio/envio-cotizador";
import { JsonLd } from "@/components/seo/json-ld";
import {
  LOCALIDADES_POR_DISTANCIA,
  LOCALIDADES_SEGUN_DIRECCION,
  SIN_CARGO_TEXTO,
  aclaracionSinCargo,
  ZONAS_EN_ORDEN,
  listaConY,
  localidadesDeZona,
  precioEnvioTexto,
} from "@/lib/envio";
import { localidadesEnMapa } from "@/lib/envio-geo";
import { getPublishedLocalidades } from "@/lib/localidades";
import { games } from "@/lib/games";
import { formatPrecio } from "@/lib/combo";
import { coverageJsonLd } from "@/lib/seo";
import { buildWhatsAppLink, coverageWhatsAppMessage } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Zona de cobertura y envío: alquiler de juegos en Zona Oeste",
  description: `Envío sin cargo en ${SIN_CARGO_TEXTO}. Calculá el envío a tu dirección: precio fijo por zona en Ituzaingó, Ramos Mejía, San Justo, Hurlingham, Merlo y toda la Zona Oeste. También CABA y GBA.`,
  alternates: { canonical: "/zona-de-cobertura" },
};

export default function ZonaDeCoberturaPage() {
  const localidadesConPagina = new Map(getPublishedLocalidades().map((l) => [l.name, l.slug]));

  return (
    <main className="flex-1">
      <JsonLd data={coverageJsonLd()} />
      <PageHeroBand
        title="Zona de cobertura y envío"
        subtitle={`Envío sin cargo en ${SIN_CARGO_TEXTO}. Al resto de Zona Oeste llegamos con un precio fijo según tu localidad.`}
      />

      <section
        id="envio"
        aria-labelledby="envio-heading"
        className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-14 pb-14 sm:px-6 sm:pt-20 lg:px-12"
      >
        <h2 id="envio-heading" className="mb-2.5 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
          Calculá tu envío
        </h2>
        <p className="mb-8 max-w-2xl text-[17px] text-muted-foreground">
          El envío cubre llevar y retirar los juegos, y es un precio fijo por evento. El armado y desarmado ya están
          incluidos en el precio de cada juego.
        </p>
        <EnvioCotizador localidades={localidadesEnMapa()} />
      </section>

      <section aria-labelledby="zonas-heading" className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 lg:px-12">
        <div className="border-t border-foreground/10 pt-12">
          <h2 id="zonas-heading" className="mb-2.5 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
            Precio del envío por localidad
          </h2>
          <p className="mb-10 max-w-2xl text-[17px] text-muted-foreground">
            El envío es sin cargo solo en {SIN_CARGO_TEXTO}. {aclaracionSinCargo()} Si tu dirección queda justo en el
            límite entre dos localidades, te lo confirmamos por WhatsApp.
          </p>
          <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {ZONAS_EN_ORDEN.map((zona) => (
              <section key={zona.id} aria-labelledby={`zona-${zona.id}`}>
                <h3
                  id={`zona-${zona.id}`}
                  className="mb-3 flex items-center gap-2.5 border-b-2 border-foreground/10 pb-2.5 font-heading text-2xl font-extrabold"
                >
                  <span aria-hidden="true" className="size-4 shrink-0 rounded-[5px]" style={{ backgroundColor: zona.color }} />
                  {zona.precio === 0 ? "Sin cargo" : precioEnvioTexto(zona.id)}
                </h3>
                <ul className="grid gap-1.5">
                  {[...localidadesDeZona(zona.id)].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map((l) => {
                    const slug = localidadesConPagina.get(l.nombre);
                    return (
                      <li key={l.slug} className="text-[15px] leading-snug">
                        {slug ? (
                          <Link
                            href={`/zona-de-cobertura/${slug}`}
                            className="font-semibold underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
                          >
                            {l.nombre}
                          </Link>
                        ) : (
                          <span className="font-semibold">{l.nombre}</span>
                        )}{" "}
                        <span className="text-sm text-muted-foreground">({l.partido})</span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          <div className="mt-12 grid gap-8 rounded-3xl bg-muted p-6 sm:p-8 lg:grid-cols-2 lg:gap-12">
            <div>
              <h3 className="mb-2 font-heading text-xl font-bold">Más lejos: depende de la distancia</h3>
              <p className="mb-4 text-[15px] leading-relaxed text-muted-foreground">
                También llegamos a {listaConY(LOCALIDADES_POR_DISTANCIA.map((l) => l.nombre))}, al resto de Capital Federal
                y al Gran Buenos Aires. Escribí tu localidad o tu dirección en la{" "}
                <a href="#envio" className="font-semibold text-foreground underline underline-offset-4">
                  calculadora
                </a>{" "}
                y te damos un precio estimado. En {listaConY(LOCALIDADES_SEGUN_DIRECCION.map((l) => l.nombre))} el precio
                también depende de tu dirección.
              </p>
              <WhatsAppLink
                href={buildWhatsAppLink(coverageWhatsAppMessage())}
                location="coverage"
                className="font-bold text-primary-deep underline decoration-2 underline-offset-4 hover:decoration-primary"
              >
                Consultanos por WhatsApp
              </WhatsAppLink>
            </div>
            <div>
              <h3 className="mb-2 font-heading text-xl font-bold">Qué incluye el envío</h3>
              <ul className="grid list-disc gap-1.5 pl-5 text-[15px] leading-relaxed text-muted-foreground">
                <li>Llevar los juegos a tu evento y retirarlos al terminar.</li>
                <li>Es un precio por evento: cuesta lo mismo si alquilás un juego o varios.</li>
                <li>El armado y desarmado no se cobran aparte: ya están en el precio de cada juego.</li>
                <li>La mesa de pool viaja en flete, así que si la sumás, su traslado se cotiza aparte.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-12">
        <div className="border-t border-foreground/10 pt-12">
          <h2 className="mb-3 font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
            Juegos disponibles en todas las zonas
          </h2>
          <ul className="max-w-2xl divide-y divide-foreground/10 border-y border-foreground/10">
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
      </section>

      <WhatsAppCtaBand
        heading="¿Tu evento es en otra zona?"
        subtext="Contanos la localidad y la fecha, y te pasamos disponibilidad y el precio con el envío."
      />
    </main>
  );
}
