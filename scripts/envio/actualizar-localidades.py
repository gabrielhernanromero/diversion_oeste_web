"""
Baja de Georef (API del Estado argentino, sin clave) las localidades del Gran Buenos Aires y los
barrios de CABA que NO tienen precio fijo, con su centro, y escribe src/data/gba-localidades.json.
La calculadora las usa para reconocer "Banfield" o "Maipú 300, Banfield" y estimar el envío por
distancia.

Uso, desde la raíz del repo:  python3 scripts/envio/actualizar-localidades.py
"""
import json, time, urllib.parse, urllib.request

API = "https://apis.datos.gob.ar/georef/api/localidades?"
SALIDA = "src/data/gba-localidades.json"

PARTIDOS = ["Morón", "Ituzaingó", "Hurlingham", "La Matanza", "Merlo", "Tres de Febrero", "Moreno",
    "General San Martín", "San Miguel", "José C. Paz", "Malvinas Argentinas", "General Rodríguez", "Marcos Paz",
    "Vicente López", "San Isidro", "San Fernando", "Tigre", "Pilar", "Escobar", "Avellaneda", "Lanús",
    "Lomas de Zamora", "Esteban Echeverría", "Ezeiza", "Almirante Brown", "Quilmes", "Berazategui", "Florencio Varela"]

# Ya están en src/lib/envio.ts: no se repiten acá.
ZONA_OESTE = set(PARTIDOS[:7])
EN_ENVIO_TS = {"Morón", "Castelar", "El Palomar", "Haedo", "Villa Sarmiento", "Ituzaingó Centro", "Ituzaingó Sur",
    "Villa Gobernador Udadondo", "Hurlingham", "Villa Santos Tesei", "William C. Morris", "Aldo Bonzi", "Ciudad Evita",
    "Gregorio de Laferrere", "Isidro Casanova", "Lomas del Mirador", "Rafael Castillo", "Ramos Mejía", "San Justo",
    "Tapiales", "Villa Luzuriaga", "Libertad", "Merlo", "Pontevedra", "San Antonio de Padua", "Caseros",
    "Ciudad Jardín Lomas del Palomar", "Ciudadela", "Martín Coronado", "Villa Bosch", "Moreno", "Paso del Rey"}

# No son lugares donde alguien diga que vive.
DESCARTAR = ("Barrio ", "Country ", "Área ", "Aeropuerto ", "Campo de Mayo")

# Nombre oficial -> (como lo dice la gente, otras formas de escribirlo)
NOMBRES = {
    "Villa Eduardo Madero": ("Villa Madero", []),
    "Ciudad del Libertador General San Martín": ("San Martín", ["general san martin", "gral san martin"]),
    "Villa José León Suárez": ("José León Suárez", ["leon suarez"]),
    "Villa San Andrés": ("San Andrés", []),
    "Va.María Irene de los Remedios Escalada": ("Villa Remedios de Escalada", []),
    "Va.Marqués Alejandro María de Aguado": ("Villa Aguado", []),
    "Ingeniero Pablo Nogués": ("Pablo Nogués", ["nogues"]),
    "Ingeniero Adolfo Sourdeaux": ("Adolfo Sourdeaux", ["sourdeaux"]),
    "Boulogne Sur Mer": ("Boulogne", []),
    "Don Torcuato Este": ("Don Torcuato Este", ["don torcuato"]),
    "Belén de Escobar": ("Escobar", ["belen de escobar"]),
    "Ingeniero Maschwitz": ("Ingeniero Maschwitz", ["maschwitz"]),
    "Presidente Derqui": ("Presidente Derqui", ["derqui"]),
    "Remedios de Escalada de San Martín": ("Remedios de Escalada", []),
    "José María Ezeiza": ("Ezeiza", []),
    "Guillermo Enrique Hudson": ("Hudson", ["guillermo hudson"]),
    "San Juan Bautista": ("Florencio Varela", ["varela"]),
    "Boca": ("La Boca", ["boca"]),
    "Paternal": ("La Paternal", ["paternal"]),
    "Nuñez": ("Núñez", []),
    "Vélez Sarsfield": ("Vélez Sarsfield", ["velez"]),
    "Nueva Pompeya": ("Nueva Pompeya", ["pompeya"]),
}


def bajar(provincia, partido=None):
    q = {"provincia": provincia, "max": 200, "campos": "nombre,categoria,centroide,departamento.nombre"}
    if partido:
        q["departamento"] = partido
    datos = json.load(urllib.request.urlopen(API + urllib.parse.urlencode(q), timeout=30))
    # Georef busca el partido por parecido ("Pilar" también trae "Pila"): solo vale el exacto.
    return [l for l in datos["localidades"]
        if l["categoria"] == "Entidad" and (not partido or l["departamento"]["nombre"] == partido)]


def ya_esta(nombre, partido):
    return nombre == "Liniers" if partido is None else partido in ZONA_OESTE and nombre in EN_ENVIO_TS


def main():
    salida = []
    for provincia, partido in [("06", p) for p in PARTIDOS] + [("02", None)]:
        for l in bajar(provincia, partido):
            if l["nombre"].startswith(DESCARTAR) or ya_esta(l["nombre"], partido):
                continue
            nombre, alias = NOMBRES.get(l["nombre"], (l["nombre"], []))
            fila = {"nombre": nombre, "partido": partido or "CABA",
                "centro": [round(l["centroide"]["lon"], 4), round(l["centroide"]["lat"], 4)]}
            if alias:
                fila["alias"] = alias
            salida.append(fila)
        time.sleep(0.2)
    salida.sort(key=lambda f: (f["partido"], f["nombre"]))
    with open(SALIDA, "w") as f:
        f.write("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in salida) + "\n]\n")
    print(f"{len(salida)} localidades -> {SALIDA}")


if __name__ == "__main__":
    main()
