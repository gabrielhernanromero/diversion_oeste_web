import type { Metadata } from "next";
import { PageHeroBand } from "@/components/hero/page-hero-band";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { WhatsAppCtaBand } from "@/components/cta/whatsapp-cta-band";
import { faqs } from "@/lib/faqs";
import { JsonLd } from "@/components/seo/json-ld";
import { faqJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Preguntas frecuentes",
  description:
    "Todo lo que necesitás saber antes de reservar un juego: reservas, seña, duración del alquiler, política de lluvia e instalación del castillo inflable.",
  alternates: { canonical: "/preguntas-frecuentes" },
};

export default function PreguntasFrecuentesPage() {
  return (
    <main className="flex-1">
      <JsonLd data={faqJsonLd()} />
      <PageHeroBand containerClassName="max-w-3xl lg:px-6" title="Preguntas frecuentes" subtitle="Todo lo que necesitás saber antes de reservar tu juego." />
      <section className="mx-auto max-w-3xl px-4 pt-20 pb-14 sm:px-6">
        <FaqAccordion faqs={faqs} />
      </section>
      <WhatsAppCtaBand heading="¿Todavía tenés dudas?" buttonLabel="Consultanos por WhatsApp" />
    </main>
  );
}
