import { cn } from "@/lib/utils";

// Es una secuencia real (elegir → consultar → señar → armado), por eso lleva números.
const STEPS = [
  {
    n: "1",
    title: "Elegís los juegos",
    desc: "Mirá el catálogo y elegí lo que va con tu evento.",
    color: "bg-brand-yellow",
  },
  {
    n: "2",
    title: "Consultás por WhatsApp",
    desc: "Contanos la fecha, zona y juegos para cotizarte.",
    color: "bg-secondary",
  },
  {
    n: "3",
    title: "Confirmás con seña",
    desc: "Reservá tu fecha con el 50% de seña.",
    color: "bg-primary",
  },
  {
    n: "4",
    title: "Llevamos, armamos y retiramos",
    desc: "Llegamos con vehículo propio, dejamos todo armado y al terminar lo retiramos.",
    color: "bg-brand-yellow",
  },
];

export function HowItWorks() {
  return (
    <section className="bg-foreground px-4 py-16 text-background [--focus-ring:var(--color-brand-yellow)] sm:px-6 sm:py-24 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <h2 className="mb-10 font-heading text-3xl font-extrabold tracking-tight sm:mb-14 sm:text-center sm:text-4xl lg:text-[42px]">
          Cómo funciona
        </h2>
        <ol className="grid gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
          {STEPS.map((step) => (
            <li key={step.n} className="flex items-start gap-4 sm:block sm:text-center">
              <div
                aria-hidden="true"
                className={cn(
                  "flex size-12 shrink-0 items-center justify-center rounded-full font-heading text-xl font-extrabold text-foreground ring-6 ring-background/[0.06] sm:mx-auto sm:mb-4.5 sm:size-15 sm:text-2xl",
                  step.color
                )}
              >
                {step.n}
              </div>
              <div>
                <h3 className="mb-1 font-heading text-lg font-bold sm:mb-2">{step.title}</h3>
                <p className="max-w-[30ch] text-sm text-background/75 sm:mx-auto">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
