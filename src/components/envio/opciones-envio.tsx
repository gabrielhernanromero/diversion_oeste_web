import { precioEnvioTexto, type LocalidadEnvio } from "@/lib/envio";
import type { Opcion, Opciones } from "./use-buscador-envio";

/** Localidades que coinciden mientras se escribe ("ram" → Ramos Mejía). */
export function Sugerencias({ localidades, onElegir }: { localidades: LocalidadEnvio[]; onElegir: (l: LocalidadEnvio) => void }) {
  if (localidades.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-2" aria-label="Localidades que coinciden">
      {localidades.map((l) => (
        <li key={l.slug}>
          <button
            type="button"
            onClick={() => onElegir(l)}
            className="rounded-xl border-[1.5px] border-foreground/15 bg-background px-3 py-1.5 text-sm font-semibold hover:border-foreground/40"
          >
            {l.nombre} <span className="font-normal text-muted-foreground">· {precioEnvioTexto(l.zona)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Cuando lo que escribió puede ser más de un lugar: que elija cuál es el suyo. */
export function ListaOpciones({
  opciones,
  onElegir,
  onNinguna,
  className = "rounded-3xl border-2 border-foreground/10 bg-background p-5",
}: {
  opciones: Opciones;
  onElegir: (opcion: Opcion) => void;
  onNinguna: () => void;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="mb-3 font-heading text-base font-bold">{opciones.titulo}</p>
      <ul className="grid gap-2">
        {opciones.items.map((o) => (
          <li key={o.clave}>
            <button
              type="button"
              onClick={() => onElegir(o)}
              className="flex w-full flex-col items-start rounded-2xl bg-muted px-4 py-3 text-left hover:bg-muted/70"
            >
              <span className="font-bold">{o.titulo}</span>
              <span className="text-sm text-muted-foreground">{o.detalle}</span>
            </button>
          </li>
        ))}
        {opciones.esDireccion && (
          <li>
            <button
              type="button"
              onClick={onNinguna}
              className="w-full rounded-2xl border-2 border-foreground/10 px-4 py-3 text-left font-bold hover:border-foreground/30"
            >
              Ninguna de estas
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}
