import { WhatsAppIcon } from "@/components/whatsapp/whatsapp-icon";
import { WhatsAppLink } from "@/components/whatsapp/whatsapp-link";
import { buildWhatsAppLink, generalWhatsAppMessage } from "@/lib/whatsapp";

/**
 * Botón flotante de WhatsApp. Se corre hacia arriba cuando hay algo fijo abajo de la pantalla
 * (banner de cookies, barra del combo): esos componentes publican su alto en --bottom-ui-h.
 * El pulso usa solo transform/opacity en un pseudo-elemento (no repinta) y se repite 3 veces.
 */
export function WhatsAppFloatButton() {
  return (
    <WhatsAppLink
      href={buildWhatsAppLink(generalWhatsAppMessage())}
      location="float"
      aria-label="Escribinos por WhatsApp"
      className="wa-float fixed right-4 z-40 flex size-14 items-center justify-center rounded-full bg-secondary text-secondary-foreground shadow-[0_6px_20px_rgba(34,184,176,0.4)] transition-[translate] duration-300 before:absolute before:inset-0 before:-z-10 before:rounded-full before:bg-secondary motion-safe:before:animate-[wa-ring_2.4s_ease-out_1.5s_3] sm:right-5 sm:size-15"
    >
      <WhatsAppIcon className="size-7" />
    </WhatsAppLink>
  );
}
