"""Simplifica los límites oficiales (ONS, regiones de Inglaterra + Gales y Escocia) y los países vecinos (Natural Earth 1:10m).
Uso (una sola vez): prep_geo.py eer_gb.json ne_units.json"""
import json, sys, shapely
from shapely.geometry import shape, mapping, box
from shapely import coverage_simplify, set_precision
N = {"Eastern": "East of England", "Yorkshire and The Humber": "Yorkshire and the Humber"}
d = json.load(open(sys.argv[1])); names = []; geo = []
for f in d["features"]:
    n = f["properties"]["EER13NM"]; names.append(N.get(n, n)); geo.append(shape(f["geometry"]).buffer(0))
geo = list(coverage_simplify(geo, 0.012))
def big(g, a):
    ps = [p for p in (g.geoms if hasattr(g, "geoms") else [g]) if p.area > a]
    return shapely.MultiPolygon(ps)
out = {"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"n": n}, "geometry": mapping(big(g, 0.0012 if n not in ("Wales", "Scotland") else 0.004))} for n, g in zip(names, geo)]}
json.dump(out, open("geo/regions_s.geojson", "w"), separators=(",", ":"))
w = json.load(open(sys.argv[2])); K = {"Ireland", "N. Ireland", "France", "Flemish", "Walloon", "Brussels", "Netherlands", "Germany", "Denmark", "Isle of Man", "Luxembourg", "Norway", "Jersey", "Guernsey", "Belgium"}
B = box(-25, 40, 22, 66); fs = []
for f in w["features"]:
    n = f["properties"]["NAME"]
    if n in K:
        g = shape(f["geometry"]).buffer(0).intersection(B).simplify(0.03)
        fs.append({"type": "Feature", "properties": {"n": n}, "geometry": mapping(big(g, 0.01))})
# España, Portugal, etc. no hacen falta: quedan fuera de cualquier encuadre
json.dump({"type": "FeatureCollection", "features": fs}, open("geo/world_s.geojson", "w"), separators=(",", ":"))
print({n: round(g.area, 2) for n, g in zip(names, geo)}, len(fs))
