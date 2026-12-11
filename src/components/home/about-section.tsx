import { CalendarHeart, MapPin, Truck } from "lucide-react";
import { BUSINESS } from "@/lib/seo";

const FACTS = [
  {
    icon: CalendarHeart,
    title: "Para todo tipo de evento",
    desc: "Cumpleaños infantiles, fiestas de 15, eventos de empresa y kermeses escolares.",
  },
  {
    icon: MapPin,
    title: "Base en Zona Oeste",
    desc: "Morón, Castelar, Haedo, Ituzaingó, Ramos Mejía y alrededores. También CABA y resto del GBA.",
  },
  {
    icon: Truck,
    title: "Llevamos, armamos y retiramos",
    desc: "Con vehículo propio. El alquiler es por 6 horas y se puede ampliar.",
  },
];

/**
 * Bloque "de entidad": define la marca en texto plano con la misma frase que el JSON-LD y
 * llms.txt. Es lo que leen los buscadores con IA (ChatGPT, Gemini, Perplexity, Claude) para
 * responder "¿qué es Diversión Oeste?", así que conviene que sea explícito y no solo visual.
 */
export function AboutSection() {
  return (
    <section aria-labelledby="about-heading" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-12">
      <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-14">
        <div>
          <h2 id="about-heading" className="mb-4 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
            Qué es Diversión Oeste
          </h2>
          <p className="max-w-xl text-[17px] leading-relaxed text-foreground/75">{BUSINESS.summary}</p>
        </div>
        <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
          {FACTS.map(({ icon: Icon, title, desc }) => (
            <li key={title} className="flex gap-4 py-5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary-deep">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-heading text-lg font-bold">{title}</h3>
                <p className="text-[15px] text-foreground/75">{desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
