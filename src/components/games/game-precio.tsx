"use client";

import { formatPrecio } from "@/lib/combo";
import { armarPresupuesto, type JuegoPresupuestado } from "@/lib/presupuesto";
import { gameWhatsAppMessage } from "@/lib/whatsapp";
import { useEnvioElegido } from "@/components/envio/envio-elegido";
import { PresupuestoEnvio } from "@/components/envio/presupuesto-envio";
import { WhatsAppCtaButton } from "@/components/whatsapp/whatsapp-cta-button";

/** Precio del juego, el envío hasta la localidad del cliente y la consulta con ese detalle escrito. */
export function GamePrecio({ juego }: { juego: JuegoPresupuestado }) {
  const envio = useEnvioElegido();
  const consultar = (
    <WhatsAppCtaButton
      location="game_page"
      message={gameWhatsAppMessage(juego, envio)}
      games={[juego.name]}
      value={juego.precio}
      className="justify-self-start"
    >
      Consultar disponibilidad
    </WhatsAppCtaButton>
  );

  return (
    <div className="grid max-w-xl gap-4">
      <span className="justify-self-start rounded-full bg-brand-yellow px-4.5 py-2 text-sm font-bold text-foreground">
        ${formatPrecio(juego.precio)} / 6 hs
      </span>
      {/* Sin el envío calculado, el botón va primero para que se vea al entrar desde el celular.
          Con el total a la vista, va debajo: es el paso que sigue. */}
      {!envio && consultar}
      <PresupuestoEnvio presupuesto={armarPresupuesto([juego], envio)} className="border-2 border-foreground/10" />
      {envio && consultar}
    </div>
  );
}
