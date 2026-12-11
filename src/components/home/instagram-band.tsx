import { BUSINESS } from "@/lib/seo";
import { InstagramIcon } from "@/components/layout/instagram-icon";

const HANDLE = `@${BUSINESS.instagram.split("/").filter(Boolean).pop()}`;

/** Prueba social honesta mientras no haya reseñas: los juegos en eventos reales, en Instagram. */
export function InstagramBand() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-12">
      <div className="flex flex-col gap-5 rounded-2xl bg-muted px-6 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <h2 className="font-heading text-xl font-extrabold sm:text-2xl">Mirá los juegos en eventos reales</h2>
          <p className="mt-1 text-[15px] text-muted-foreground">
            Subimos fotos y videos de los festejos en Instagram, {HANDLE}.
          </p>
        </div>
        <a
          href={BUSINESS.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-2xl bg-foreground px-5 py-3 text-sm font-bold text-background transition-colors hover:bg-foreground/90 sm:self-auto"
        >
          <InstagramIcon className="size-4.5" />
          Ver Instagram
        </a>
      </div>
    </section>
  );
}
