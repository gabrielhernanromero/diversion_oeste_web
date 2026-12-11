import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeroBand } from "@/components/hero/page-hero-band";
import { WhatsAppCtaBand } from "@/components/cta/whatsapp-cta-band";
import { GamesGrid } from "@/components/games/games-grid";
import { games } from "@/lib/games";
import { getLocalidadBySlug, getPublishedLocalidades } from "@/lib/localidades";

// Solo existen las localidades publicadas (con contenido real) en src/lib/localidades.ts.
export const dynamicParams = false;

export function generateStaticParams() {
  return getPublishedLocalidades().map((localidad) => ({ localidad: localidad.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ localidad: string }>;
}): Promise<Metadata> {
  const { localidad: slug } = await params;
  const localidad = getLocalidadBySlug(slug);
  if (!localidad) return {};
  const path = `/zona-de-cobertura/${localidad.slug}`;
  return {
    title: `Alquiler de juegos para eventos en ${localidad.name}`,
    description: `Alquiler de castillo inflable, metegol, pool, beer pong y más para cumpleaños y eventos en ${localidad.name} (${localidad.partido}). Llevamos, armamos y retiramos.`,
    alternates: { canonical: path },
  };
}

export default async function LocalidadPage({ params }: { params: Promise<{ localidad: string }> }) {
  const { localidad: slug } = await params;
  const localidad = getLocalidadBySlug(slug);
  if (!localidad) notFound();

  return (
    <main className="flex-1">
      <PageHeroBand
        title={`Alquiler de juegos para eventos en ${localidad.name}`}
        subtitle={`Partido de ${localidad.partido}. Llevamos, armamos y retiramos los juegos en tu casa, salón o club.`}
      />
      <section className="mx-auto max-w-3xl px-4 pt-16 pb-12 sm:px-6">
        <div className="space-y-4 text-[17px] leading-relaxed text-foreground/85">
          {localidad.intro?.map((paragraph) => <p key={paragraph.slice(0, 32)}>{paragraph}</p>)}
        </div>
        {localidad.lugares && localidad.lugares.length > 0 && (
          <>
            <h2 className="mt-10 mb-3 font-heading text-2xl font-extrabold">Dónde ya armamos juegos</h2>
            <ul className="flex flex-wrap gap-2">
              {localidad.lugares.map((lugar) => (
                <li key={lugar} className="rounded-xl bg-muted px-3.5 py-2 text-sm font-semibold">
                  {lugar}
                </li>
              ))}
            </ul>
          </>
        )}
        {localidad.fotos && localidad.fotos.length > 0 && (
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {localidad.fotos.map((foto) => (
              <div key={foto.src} className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
                <Image src={foto.src} alt={foto.alt} fill sizes="(min-width: 640px) 380px, 90vw" className="object-cover" />
              </div>
            ))}
          </div>
        )}
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-12">
        <h2 className="mb-6 font-heading text-2xl font-extrabold sm:text-3xl">Juegos para tu evento en {localidad.name}</h2>
        <GamesGrid games={games} variant="preview" />
        <p className="mt-6">
          <Link
            href="/zona-de-cobertura"
            className="font-bold text-foreground underline decoration-foreground/30 decoration-2 underline-offset-4 hover:decoration-foreground"
          >
            Ver todas las zonas donde llegamos
          </Link>
        </p>
      </section>
      <WhatsAppCtaBand
        heading={`¿Tu evento es en ${localidad.name}?`}
        subtext="Contanos la fecha y te respondemos con disponibilidad y precio."
      />
    </main>
  );
}
