import { cn } from "@/lib/utils";

// Banderines de kermés colgando del borde inferior de una banda amarilla. Son triángulos
// recortados con clip-path (geometría pura, sin imágenes) y no ocupan alto en el flujo:
// cuelgan sobre el padding superior de la sección siguiente.
const COLORS = ["bg-primary", "bg-secondary", "bg-foreground", "bg-brand-yellow"];
const COUNT = 56;

export function Bunting({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative z-10 h-0", className)}>
      <div className="absolute inset-x-0 top-0 flex h-12 justify-center gap-2 overflow-hidden sm:h-14 sm:gap-3">
        {Array.from({ length: COUNT }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-7.5 w-6.5 shrink-0 origin-top [clip-path:polygon(0_0,100%_0,50%_100%)] sm:h-10 sm:w-8.5",
              COLORS[i % COLORS.length],
              i % 2 === 0 ? "-rotate-3" : "rotate-2"
            )}
          />
        ))}
      </div>
    </div>
  );
}
