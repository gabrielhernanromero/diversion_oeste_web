import Image from "next/image";
import { cn } from "@/lib/utils";

// Fotos de los juegos armados en un evento, como polaroids pegadas con cinta. La disposición
// va en porcentajes del contenedor (cuadrado) para que escale igual en celular y escritorio.
const PHOTOS = [
  {
    src: "/ambientes/inflable.jpg",
    caption: "Castillo inflable",
    alt: "Castillo inflable con tobogán armado sobre el pasto en un jardín con globos y banderines",
    position: "left-[13%] top-0 w-[74%] z-10",
    rotate: "-rotate-3",
    sizes: "(min-width: 1024px) 400px, 74vw",
    eager: true,
  },
  {
    src: "/ambientes/beer-pong.jpg",
    caption: "Beer pong",
    alt: "Mesa de beer pong con vasos rojos y celestes armada en el jardín de un salón",
    position: "left-0 top-[50%] w-[54%] z-20",
    rotate: "rotate-[4deg]",
    sizes: "(min-width: 1024px) 290px, 54vw",
    eager: false,
  },
  {
    src: "/ambientes/pool.jpg",
    caption: "Pool",
    alt: "Mesa de pool con paño rojo, bolas y tacos armada al aire libre en una fiesta",
    position: "right-0 top-[44%] w-[52%] z-30",
    rotate: "-rotate-[5deg]",
    sizes: "(min-width: 1024px) 280px, 52vw",
    eager: false,
  },
];

export function HeroPhotos({ className }: { className?: string }) {
  return (
    <div className={cn("relative mx-auto aspect-square w-full max-w-[34rem]", className)}>
      {PHOTOS.map((photo, index) => (
        <figure
          key={photo.src}
          style={{ animationDelay: `${index * 110}ms` }}
          className={cn(
            "polaroid-in absolute rounded-[3px] bg-white p-2 shadow-[0_14px_30px_-10px_rgba(27,42,65,0.45)] sm:p-2.5",
            photo.position,
            photo.rotate
          )}
        >
          {/* Cinta: un rectángulo blanco translúcido apenas girado. */}
          <span
            aria-hidden="true"
            className="absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 rotate-[-4deg] bg-white/75 shadow-[0_1px_2px_rgba(27,42,65,0.12)]"
          />
          <div className="relative aspect-[4/3] overflow-hidden bg-muted">
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes={photo.sizes}
              loading={photo.eager ? "eager" : "lazy"}
              fetchPriority={photo.eager ? "high" : undefined}
              className="object-cover"
            />
          </div>
          <figcaption className="pt-1.5 pb-0.5 text-center font-heading text-sm font-bold text-foreground sm:pt-2 sm:text-base">
            {photo.caption}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
