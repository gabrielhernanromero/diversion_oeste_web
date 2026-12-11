import type { Game } from "@/lib/games";
import { cn } from "@/lib/utils";
import { GameCard } from "./game-card";

type GamesGridProps = {
  games: Game[];
  variant?: "preview" | "catalog";
};

export function GamesGrid({ games, variant = "preview" }: GamesGridProps) {
  return (
    <div
      className={cn(
        "grid",
        // En el Home (preview) van de a 2 en celular para que se vean los 6 juegos sin tanto scroll.
        variant === "preview"
          ? "grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3"
          : "grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6"
      )}
    >
      {games.map((game, index) => (
        // display: contents: el wrapper no cambia la grilla, pero lleva la categoría para el filtro.
        <div key={game.slug} data-category={game.category} className="contents">
          <GameCard game={game} index={index} variant={variant} />
        </div>
      ))}
    </div>
  );
}
