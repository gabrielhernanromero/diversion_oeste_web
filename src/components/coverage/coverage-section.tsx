import Link from "next/link";
import { cn } from "@/lib/utils";
import { WhatsAppLink } from "@/components/whatsapp/whatsapp-link";
import { buildWhatsAppLink, coverageWhatsAppMessage } from "@/lib/whatsapp";
import { LOCALITIES } from "@/lib/coverage";

type CoverageSectionProps = {
  layout?: "wide" | "narrow";
  className?: string;
};

export function CoverageSection({ layout = "wide", className }: CoverageSectionProps) {
  return (
    <div className={cn("grid gap-8", layout === "wide" && "items-start lg:grid-cols-2 lg:gap-12", className)}>
      <div>
        <h2 className="mb-3.5 font-heading text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-[32px]">
          ¿Dónde llegamos?
        </h2>
        <p className="mb-5 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
          Somos de Zona Oeste y ahí tenemos la mayoría de nuestros eventos, pero llegamos a toda Capital Federal y el
          Gran Buenos Aires. Armamos y desarmamos con vehículo propio; el costo del traslado se cotiza según la
          distancia real a tu evento.
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <WhatsAppLink
            href={buildWhatsAppLink(coverageWhatsAppMessage())}
            location="coverage"
            className="font-bold text-primary-deep underline decoration-2 underline-offset-4 hover:decoration-primary"
          >
            Consultá si llegamos a tu zona
          </WhatsAppLink>
          <Link
            href="/zona-de-cobertura"
            className="font-bold text-foreground underline decoration-foreground/30 decoration-2 underline-offset-4 hover:decoration-foreground"
          >
            Ver zonas por partido
          </Link>
        </div>
      </div>
      <div className="min-w-0">
        <ul className="flex flex-wrap gap-2" aria-label="Localidades donde trabajamos habitualmente">
          {LOCALITIES.map((locality) => (
            <li
              key={locality}
              className="rounded-xl border-[1.5px] border-secondary bg-secondary/10 px-3.5 py-2 text-sm font-semibold text-foreground"
            >
              {locality}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">
          Estas son algunas de las localidades donde ya trabajamos habitualmente. Si sos de otra zona de Capital o del
          Gran Buenos Aires, escribinos igual: coordinamos el traslado y te cotizamos sin compromiso.
        </p>
      </div>
    </div>
  );
}
