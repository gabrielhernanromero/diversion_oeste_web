"use client";

import type { ReactNode } from "react";
import { trackWhatsAppClick, type WhatsAppLocation } from "@/lib/analytics";

type WhatsAppLinkProps = {
  /** Link de wa.me ya armado (ver buildWhatsAppLink en lib/whatsapp.ts). */
  href: string;
  location: WhatsAppLocation;
  games?: string[];
  value?: number;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  tabIndex?: number;
};

/**
 * Link directo a WhatsApp con el mensaje pre-armado. Es un <a> común (funciona aunque el JS
 * no haya cargado todavía); el JS solo suma el evento de GA4 al tocarlo.
 */
export function WhatsAppLink({ href, location, games, value, className, children, ...rest }: WhatsAppLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => trackWhatsAppClick({ location, games, value })}
      {...rest}
    >
      {children}
    </a>
  );
}
