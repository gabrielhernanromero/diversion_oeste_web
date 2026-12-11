"use client";

import { useState, type ReactNode } from "react";
import { games, type GameCategory } from "@/lib/games";
import { cn } from "@/lib/utils";

const FILTERS: { key: "todos" | GameCategory; label: string }[] = [
  { key: "todos", label: "Todos" },
  { key: "Interior", label: "Interior" },
  { key: "Exterior", label: "Exterior" },
];

/**
 * Filtro del catálogo. Las tarjetas llegan ya renderizadas en el servidor (children) y se
 * ocultan con CSS según data-filter (ver globals.css): así solo los botones se hidratan.
 */
export function CatalogFilter({ children }: { children: ReactNode }) {
  const [category, setCategory] = useState<"todos" | GameCategory>("todos");
  const count = category === "todos" ? games.length : games.filter((game) => game.category === category).length;

  return (
    <>
      <div role="group" aria-label="Filtrar juegos por categoría" className="flex flex-wrap justify-center gap-2.5">
        {FILTERS.map((filter) => {
          const active = category === filter.key;
          return (
            <button
              key={filter.key}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(filter.key)}
              className={cn(
                "rounded-full border-2 px-5 py-2.5 text-sm font-bold transition-colors",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/15 bg-background text-foreground hover:border-foreground/30"
              )}
            >
              {filter.label}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="sr-only">
        {count === 1 ? "Se muestra 1 juego" : `Se muestran ${count} juegos`}
      </p>
      <div data-filter={category}>{children}</div>
    </>
  );
}
