import { testimonials } from "@/lib/testimonials";

/** Solo se muestra si hay testimonios reales cargados en src/lib/testimonials.ts. */
export function Testimonials() {
  if (testimonials.length === 0) return null;

  return (
    <section aria-labelledby="testimonials-heading" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-12">
      <h2 id="testimonials-heading" className="mb-10 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
        Lo que dicen quienes ya alquilaron
      </h2>
      <ul className="grid gap-x-10 gap-y-8 md:grid-cols-2">
        {testimonials.map((item) => (
          <li key={`${item.author}-${item.quote.slice(0, 20)}`}>
            <figure>
              <blockquote className="font-heading text-xl leading-snug font-semibold text-balance">
                “{item.quote}”
              </blockquote>
              <figcaption className="mt-3 text-sm text-muted-foreground">
                {item.author}
                {item.event && `, ${item.event}`}
                {item.locality && ` en ${item.locality}`}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
