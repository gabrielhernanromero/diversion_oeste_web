import { Bunting } from "@/components/decor/bunting";
import { cn } from "@/lib/utils";

type PageHeroBandProps = {
  title: string;
  subtitle: string;
  /** Ancho del contenedor: conviene que coincida con el del contenido de la página. */
  containerClassName?: string;
};

/** Encabezado de páginas internas: la misma banda amarilla con banderines que el hero del Home. */
export function PageHeroBand({ title, subtitle, containerClassName }: PageHeroBandProps) {
  return (
    <>
      <section className="bg-brand-yellow pt-30 pb-12 sm:pt-36 sm:pb-16">
        <div className={cn("mx-auto max-w-6xl px-4 sm:px-6 lg:px-12", containerClassName)}>
          <h1 className="max-w-3xl font-heading text-4xl leading-[1.05] font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-5xl">
            {title}
          </h1>
          <p className="mt-3.5 max-w-xl text-lg text-foreground/85 sm:text-xl">{subtitle}</p>
        </div>
      </section>
      <Bunting />
    </>
  );
}
