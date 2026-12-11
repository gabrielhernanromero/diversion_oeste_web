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
          : "grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-6"
      )}
    >
      {games.map((game, index) => (
        <GameCard key={game.slug} game={game} index={index} variant={variant} />
      ))}
    </div>
  );
}
