import Link from "next/link";
import { Sun } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { GameThumb } from "./game-thumb";
import { WhatsAppCtaButton } from "@/components/whatsapp/whatsapp-cta-button";
import type { Game } from "@/lib/games";
import { formatPrecio } from "@/lib/combo";
import { gameWhatsAppMessage } from "@/lib/whatsapp";

type GameCardProps = {
  game: Game;
  index: number;
  variant?: "preview" | "catalog";
};

export function GameCard({ game, index, variant = "preview" }: GameCardProps) {
  return (
    <Card className="relative h-full gap-0 overflow-hidden rounded-3xl py-0 transition-all duration-300 ease-out hover:-translate-y-2 hover:shadow-xl hover:shadow-foreground/10">
      {/* Link "estirado": cubre toda la card por debajo del botón de WhatsApp (z-20) en vez de
          envolverlo, para no anidar un <button> dentro de un <a> (HTML inválido y poco confiable
          para bloquear la navegación al abrir el popup). */}
      <Link href={`/juegos/${game.slug}`} className="absolute inset-0 z-10" aria-label={`Ver ${game.name}`} />
      <GameThumb name={game.name} image={game.image} index={index} />
      <div className={cn("flex flex-1 flex-col gap-2", variant === "preview" ? "p-3.5 sm:p-5" : "p-5")}>
        <div className="flex items-center justify-between gap-2 sm:min-h-14">
          <h3 className="font-heading text-base leading-tight font-bold sm:text-lg">{game.name}</h3>
          {/* La categoría solo se marca para "Exterior" — es la excepción (1 de 6 juegos), así
              que resaltarla dice más que repetir "Interior" en el resto de las cards. */}
          {variant === "catalog" && game.category === "Exterior" && (
            <Badge className="shrink-0 gap-1 bg-brand-yellow/25 text-xs font-semibold text-[#7a5a00]">
              <Sun className="size-3" />
              Exterior
            </Badge>
          )}
        </div>
        <p className="font-heading text-lg font-extrabold text-primary-deep sm:text-xl">
          ${formatPrecio(game.precio)} <span className="text-xs font-semibold text-muted-foreground">/ 6 hs</span>
        </p>
        <p className={cn("flex-1 text-sm text-muted-foreground", variant === "preview" && "hidden sm:block")}>
          {game.desc}
        </p>

        {variant === "preview" ? (
          <span className="mt-auto text-sm font-bold text-primary-deep underline decoration-primary-deep/30 decoration-2 underline-offset-4 sm:mt-1">
            Ver detalles
          </span>
        ) : (
          <WhatsAppCtaButton
            location="game_card"
            message={gameWhatsAppMessage(game)}
            games={[game.name]}
            value={game.precio}
            className="relative z-20 mt-1 w-full justify-center gap-1.5 rounded-xl px-4 py-3 text-sm"
          >
            Consultar disponibilidad
          </WhatsAppCtaButton>
        )}
      </div>
    </Card>
  );
}
