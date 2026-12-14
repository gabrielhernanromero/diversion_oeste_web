import { cn } from "@/lib/utils";
import { ZONAS_EN_ORDEN, listaConY, localidadesDeZona, precioEnvioTexto, type ZonaId } from "@/lib/envio";

function ejemplosDeZona(zona: ZonaId): string {
  const nombres = localidadesDeZona(zona).map((l) => l.nombre);
  return nombres.length > 4 ? `${nombres.slice(0, 3).join(", ")} y ${nombres.length - 3} más` : listaConY(nombres);
}

/** Los cuatro precios de envío con su color del mapa y algunas localidades de ejemplo. */
export function ResumenZonas({ className }: { className?: string }) {
  return (
    <ul className={cn("grid gap-2.5", className)}>
      {ZONAS_EN_ORDEN.map((zona) => (
        <li key={zona.id} className="grid grid-cols-[1rem_5.5rem_1fr] items-baseline gap-x-3 text-[15px] leading-snug">
          <span aria-hidden="true" className="size-4 translate-y-0.5 rounded-[5px]" style={{ backgroundColor: zona.color }} />
          <span className="font-bold">{precioEnvioTexto(zona.id)}</span>
          <span className="text-muted-foreground">{ejemplosDeZona(zona.id)}</span>
        </li>
      ))}
      <li className="grid grid-cols-[1rem_5.5rem_1fr] items-baseline gap-x-3 text-[15px] leading-snug">
        <span aria-hidden="true" className="size-4 translate-y-0.5 rounded-[5px] border-2 border-dashed border-foreground/35" />
        <span className="font-bold">A consultar</span>
        <span className="text-muted-foreground">Más lejos, Capital Federal y resto del GBA</span>
      </li>
    </ul>
  );
}
