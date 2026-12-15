import { EVENT_TYPES, games } from "@/lib/games";
import { faqs } from "@/lib/faqs";
import { formatPrecio } from "@/lib/combo";
import { COVERAGE_GROUPS } from "@/lib/coverage";
import { ZONAS_EN_ORDEN, listaConY, localidadesDeZona, precioEnvioTexto } from "@/lib/envio";
import { BUSINESS, SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

/**
 * /llms.txt (llmstxt.org): resumen en Markdown pensado para modelos de IA. Se arma desde los
 * mismos datos del sitio para que nunca quede desactualizado respecto del catálogo o las FAQ.
 */
export function GET() {
  const body = [
    `# ${BUSINESS.name}`,
    "",
    `> ${BUSINESS.summary}`,
    "",
    "## Datos clave",
    "",
    `- Sitio oficial: ${SITE_URL}`,
    `- Instagram: ${BUSINESS.instagram}`,
    `- Rubro: alquiler de juegos para fiestas y eventos`,
    `- Base de operaciones: ${BUSINESS.region}, Argentina`,
    `- Cobertura: toda la Zona Oeste, Ciudad de Buenos Aires y Gran Buenos Aires`,
    `- Localidades habituales: ${COVERAGE_GROUPS.map((g) => `${g.nombre} (${g.localities.join(", ")})`).join("; ")}`,
    "- Modalidad: alquiler por 6 horas con armado y desarmado incluidos; reserva con seña del 50% por WhatsApp",
    `- Envío (llevar y retirar los juegos, precio fijo por evento): ${ZONAS_EN_ORDEN.map((z) => `${precioEnvioTexto(z.id).toLowerCase()} en ${listaConY(localidadesDeZona(z.id).map((l) => l.nombre))}`).join("; ")}. Más lejos, en Capital Federal y en el resto del GBA, el envío depende de la distancia: la calculadora da un precio estimado que se confirma por WhatsApp. Calculadora por dirección: ${SITE_URL}/zona-de-cobertura#envio`,
    "- Combos: descuento por cantidad de juegos, de 12% (2 juegos) hasta 30% (6 juegos)",
    `- Precios de referencia por 6 horas: ${games.map((g) => `${g.name} $${formatPrecio(g.precio)}`).join(", ")} (pesos argentinos)`,
    "",
    "## Juegos en alquiler",
    "",
    ...games.map(
      (game) =>
        `- [${game.name}](${SITE_URL}/juegos/${game.slug}): ${game.desc} Medidas: ${game.measurements}. Uso ${game.category.toLowerCase()}. Ideal para: ${game.idealFor.map((e) => EVENT_TYPES[e].label.toLowerCase()).join(", ")}.`,
    ),
    "",
    "## Páginas",
    "",
    `- [Catálogo de juegos](${SITE_URL}/juegos)`,
    `- [Armá tu combo](${SITE_URL}/armar-combo): calculadora de precio con descuento por cantidad`,
    `- [Qué juegos alquilar según tu evento](${SITE_URL}/juegos-para-eventos): recomendaciones para cumpleaños, fiestas de 15, empresas, kermeses y reuniones familiares`,
    `- [Zona de cobertura y envío](${SITE_URL}/zona-de-cobertura): calculadora del envío por localidad o dirección, mapa de zonas y precios por localidad`,
    `- [Preguntas frecuentes](${SITE_URL}/preguntas-frecuentes)`,
    `- [Contacto](${SITE_URL}/contacto)`,
    "",
    "## Preguntas frecuentes",
    "",
    ...faqs.flatMap((faq) => [`### ${faq.question}`, "", faq.answer, ""]),
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
