"""
Baja de OpenStreetMap (vía Nominatim) los límites de las localidades con envío fijo, los
simplifica a ~3 m, calcula dónde va la etiqueta de cada una y escribe src/data/envio-poligonos.json.

Uso, desde la raíz del repo:  python3 scripts/envio/actualizar-poligonos.py

Datos © colaboradores de OpenStreetMap (ODbL). Una sola consulta a Nominatim: respeta su política
de uso (https://operations.osmfoundation.org/policies/nominatim/). Para sumar una localidad, buscá
su relación en openstreetmap.org (que sea la localidad, no el partido), agregala a IDS con el mismo
slug que en src/lib/envio.ts y volvé a correr el script.
"""
import json, math, urllib.request, urllib.parse

UA = "diversion-oeste-zonas-envio/1.0"
SALIDA = "src/data/envio-poligonos.json"

# slug (igual que en src/lib/envio.ts) -> id de la relación de OpenStreetMap
IDS = {"moron":2014607,"castelar":2014610,"haedo":2014589,"villa-luzuriaga":1748168,"rafael-castillo":1747751,"ituzaingo":2547591,
"isidro-casanova":1747769,"villa-tesei":2547897,"el-palomar":2014634,"libertad":2544821,"san-antonio-de-padua":2539283,"villa-sarmiento":2014621,
"san-justo":1748245,"ramos-mejia":1748197,"parque-leloir":19462737,"ciudadela":2432988,"merlo":2539434,"ciudad-jardin":2442850,
"hurlingham":2547949,"lomas-del-mirador":1714693,"caseros":2442878,"william-morris":2547886,"liniers":2222235,"laferrere":1747721,
"aldo-bonzi":1751026,"villa-bosch":2435787,"paso-del-rey":2461388,"villa-udaondo":2547568,"martin-coronado":2442769}

# Etiquetas ubicadas a mano [lon, lat], para que no se pisen con la de la localidad de al lado.
ETIQUETAS = {"villa-udaondo": [-58.70984, -34.61325], "martin-coronado": [-58.60222, -34.58677], "villa-bosch": [-58.57473, -34.57836]}

LAT0 = -34.67
KX = 111320 * math.cos(math.radians(LAT0)); KY = 110540
def inring(x, y, ring):
    ins = False; j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]; xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: ins = not ins
        j = i
    return ins
def segdist(px, py, ax, ay, bx, by):
    px, py, ax, ay, bx, by = px*KX, py*KY, ax*KX, ay*KY, bx*KX, by*KY
    dx, dy = bx-ax, by-ay
    t = 0 if dx == dy == 0 else max(0, min(1, ((px-ax)*dx + (py-ay)*dy) / (dx*dx + dy*dy)))
    return math.hypot(px-(ax+t*dx), py-(ay+t*dy))
def label_point(g):
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    # polígono más grande
    def area(r): return abs(sum(r[i][0]*r[i-1][1]-r[i-1][0]*r[i][1] for i in range(len(r))))/2
    poly = max(polys, key=lambda p: area(p[0]))
    ring = poly[0]
    xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
    best, bestd = None, -1
    N = 70
    for i in range(N + 1):
        for j in range(N + 1):
            x = min(xs) + (max(xs) - min(xs)) * i / N; y = min(ys) + (max(ys) - min(ys)) * j / N
            if not inring(x, y, ring) or any(inring(x, y, h) for h in poly[1:]): continue
            d = min(segdist(x, y, *r[k-1], *r[k]) for r in poly for k in range(1, len(r)))
            if d > bestd: best, bestd = (x, y), d
    return [round(best[0], 5), round(best[1], 5)], round(bestd)

def main():
    ids = ",".join(f"R{v}" for v in IDS.values())
    url = "https://nominatim.openstreetmap.org/lookup?" + urllib.parse.urlencode(
        {"osm_ids": ids, "format": "jsonv2", "polygon_geojson": 1, "polygon_threshold": 0.00003}
    )
    res = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60))
    por_id = {r["osm_id"]: r for r in res}

    def redondear(c):
        if isinstance(c[0], (int, float)):
            return [round(c[0], 5), round(c[1], 5)]
        return [redondear(x) for x in c]

    out = {}
    for slug, osm_id in IDS.items():
        r = por_id.get(osm_id)
        if not r:
            raise SystemExit(f"Nominatim no devolvió {slug} (R{osm_id})")
        g = {"type": r["geojson"]["type"], "coordinates": redondear(r["geojson"]["coordinates"])}
        etiqueta = ETIQUETAS.get(slug) or label_point(g)[0]
        out[slug] = {"etiqueta": etiqueta, "geometria": g}
    json.dump(out, open(SALIDA, "w"), separators=(",", ":"), ensure_ascii=False)
    print(f"{len(out)} localidades -> {SALIDA}")


if __name__ == "__main__":
    main()
