import Link from "next/link";
import { cn } from "@/lib/utils";
import { WhatsAppLink } from "@/components/whatsapp/whatsapp-link";
import { ResumenZonas } from "@/components/envio/resumen-zonas";
import { buildWhatsAppLink, coverageWhatsAppMessage } from "@/lib/whatsapp";
import { SIN_CARGO_TEXTO } from "@/lib/envio";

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
        <p className="mb-6 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
          Somos de Zona Oeste. El envío es <strong className="font-bold text-foreground">sin cargo en {SIN_CARGO_TEXTO}</strong>, y
          al resto de la zona llegamos con un precio fijo según tu localidad. También vamos a Capital Federal y al resto
          del Gran Buenos Aires.
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href="/zona-de-cobertura#envio"
            className="rounded-2xl bg-foreground px-5 py-3 text-sm font-bold text-background transition-colors hover:bg-foreground/90"
          >
            Calculá el envío a tu casa
          </Link>
          <WhatsAppLink
            href={buildWhatsAppLink(coverageWhatsAppMessage())}
            location="coverage"
            className="font-bold text-primary-deep underline decoration-2 underline-offset-4 hover:decoration-primary"
          >
            Consultá por WhatsApp
          </WhatsAppLink>
        </div>
      </div>
      <div className="min-w-0 rounded-3xl bg-muted p-5 sm:p-6">
        <p className="mb-3.5 font-heading text-base font-bold">Precio del envío, por evento</p>
        <ResumenZonas />
      </div>
    </div>
  );
}
