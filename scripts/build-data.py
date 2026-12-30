"""Builds web/data from public-domain sources (Natural Earth, OurAirports). Run only when refreshing the data."""
import csv, json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
raw, out = root / ".cache/raw", root / "web/data"
def r(c, n):
    return [r(x, n) for x in c] if isinstance(c[0], list) else [round(c[0], n), round(c[1], n)]
feats = []
for i, f in enumerate(json.load(open(raw / "c50.json"))["features"], 1):
    cc = f["properties"]["ISO_A2_EH"].lower()
    if cc == "-99": continue
    feats.append(dict(type="Feature", id=i, properties=dict(cc=cc), geometry=dict(type=f["geometry"]["type"], coordinates=r(f["geometry"]["coordinates"], 3))))
json.dump(dict(type="FeatureCollection", features=feats), open(out / "countries.json", "w"), separators=(",", ":"))
cities = []
for f in json.load(open(raw / "ppf.json"))["features"]:
    p = f["properties"]
    cities.append([p["NAME"], p["NAMEASCII"], p["ISO_A2"].lower(), round(p["LATITUDE"], 3), round(p["LONGITUDE"], 3), int(p["POP_MAX"]), p.get("NAME_JA") or ""])
cities.sort(key=lambda c: -c[5])
json.dump(cities, open(out / "cities.json", "w"), ensure_ascii=False, separators=(",", ":"))
ap = {}
for a in csv.DictReader(open(raw / "airports.csv")):
    if a["iata_code"] and a["type"] in ("large_airport", "medium_airport") and a["scheduled_service"] == "yes":
        ap[a["iata_code"]] = [a["municipality"] or a["name"], a["iso_country"].lower(), round(float(a["latitude_deg"]), 3), round(float(a["longitude_deg"]), 3)]
json.dump(ap, open(out / "airports.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(feats), "countries", len(cities), "cities", len(ap), "airports")
