import { games } from "@/lib/games";
import { GamesGrid } from "./games-grid";
import { CatalogFilter } from "./catalog-filter";

/** Catálogo completo: las tarjetas se renderizan en el servidor y solo el filtro es cliente. */
export function GamesCatalog() {
  return (
    <div className="flex flex-col gap-10">
      <h2 className="sr-only">Catálogo completo</h2>
      <CatalogFilter>
        <GamesGrid games={games} variant="catalog" />
      </CatalogFilter>
    </div>
  );
}
