# Zonas de envío: polígonos y mapa

La calculadora de envío de `/zona-de-cobertura` usa cuatro piezas:

| Pieza | Archivo | Qué es |
| --- | --- | --- |
| Precios y localidades | `src/lib/envio.ts` | Zona de cada localidad y precio de cada zona. Es lo único que hay que tocar para cambiar un precio. |
| Límites de cada localidad | `src/data/envio-poligonos.json` | Polígonos de OpenStreetMap (ODbL), simplificados a ~3 m, más el punto donde va la etiqueta. |
| Mapa base | `public/mapa/zona-oeste.webp` | Imagen fija de OpenFreeMap (estilo Positron) sin nombres; el sitio dibuja encima las zonas y las etiquetas en SVG. |
| Resto del GBA | `src/data/gba-localidades.json` | Localidades y barrios de CABA sin precio fijo, con su centro. Se regenera con `python3 scripts/envio/actualizar-localidades.py`. |

La búsqueda por dirección usa la API Georef del Estado (`apis.datos.gob.ar/georef`), gratis y sin
clave, desde una server action (`src/components/envio/actions.ts`).

## Envío estimado por distancia

Las direcciones que no caen en una localidad con precio fijo (Banfield, Villa Udaondo, Capital) se
estiman por distancia en auto en `src/lib/envio-distancia.ts`. La ruta la calcula OpenRouteService; si
falla o no hay clave, se aproxima con la línea recta. La tarifa está en `TARIFA_POR_DISTANCIA`
(`src/lib/envio.ts`).

Necesita tres variables de entorno, en `.env.local` y en Vercel: `ENVIO_BASE`, `ENVIO_LIMITES_KM` y
`ORS_API_KEY` (formato en `.env.local.example`). **No van en el código ni en este README**: el repo es
público y con esos datos se podría ubicar la base. Sin ellas la web ofrece cotizar por WhatsApp.

Al navegador llega solo el precio, nunca la distancia. Atribución obligatoria (ya está bajo el mapa):
© openrouteservice by HeiGIT | Data from OpenStreetMap.

## Cambiar un precio o mover una localidad de zona

Solo `src/lib/envio.ts`. El mapa, la lista, el Home, las FAQ, el JSON-LD y `llms.txt` se
actualizan solos.

## Sumar una localidad con precio fijo

1. Buscar su relación en [openstreetmap.org](https://www.openstreetmap.org) (tiene que ser la
   localidad, no el partido) y agregar `slug: id` en `IDS` de `actualizar-poligonos.py`.
2. Agregarla en `LOCALIDADES_ENVIO` de `src/lib/envio.ts` con el mismo slug.
3. `python3 scripts/envio/actualizar-poligonos.py` (desde la raíz del repo).
4. Si queda fuera del encuadre del mapa (hoy, de Paso del Rey a Liniers y de Villa Bosch a
   Laferrere), hay que volver a renderizar el mapa base.

## Volver a renderizar el mapa base

1. Desde la raíz del repo: `python3 -m http.server 8765` y abrir
   `http://localhost:8765/scripts/envio/render-mapa.html`.
2. Se descarga `zona-oeste.png` y la página muestra el encuadre (`oeste`, `este`, `norte`, `sur`).
3. Convertir a WebP (calidad 80) en `public/mapa/zona-oeste.webp` y copiar el encuadre en `MAPA` de
   `src/lib/envio-mapa.ts`. Si no coincide, las zonas quedan corridas respecto de las calles.

Atribución obligatoria (ya está bajo el mapa): © OpenStreetMap · © OpenMapTiles · OpenFreeMap.
