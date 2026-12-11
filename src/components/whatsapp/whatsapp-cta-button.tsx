import type { VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { WhatsAppLocation } from "@/lib/analytics";
import { buildWhatsAppLink, generalWhatsAppMessage } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./whatsapp-icon";
import { WhatsAppLink } from "./whatsapp-link";

type WhatsAppCtaButtonProps = {
  children: ReactNode;
  location: WhatsAppLocation;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  className?: string;
  /** Mensaje pre-armado. Sin mensaje, va la consulta general. */
  message?: string;
  games?: string[];
  value?: number;
};

/** Botón que abre WhatsApp directo con la consulta ya escrita (sin formulario intermedio). */
export function WhatsAppCtaButton({
  children,
  location,
  variant = "secondary",
  className,
  message,
  games,
  value,
}: WhatsAppCtaButtonProps) {
  return (
    <WhatsAppLink
      href={buildWhatsAppLink(message ?? generalWhatsAppMessage())}
      location={location}
      games={games}
      value={value}
      className={cn(
        buttonVariants({ variant }),
        "h-auto max-w-full gap-2 rounded-2xl px-6 py-3 text-base font-bold whitespace-normal",
        className,
      )}
    >
      <WhatsAppIcon className="size-5" />
      {children}
    </WhatsAppLink>
  );
}
