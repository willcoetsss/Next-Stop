"""Monta la app: contenido + mapa + código → index.html, sw.js y manifest. Uso: python3 _proyecto/build.py [--parcial]
Con --parcial publica solo las paradas cuyo contenido existe (fase 1). La versión del service worker está en version.txt."""
import sys, re, json, pathlib
H = pathlib.Path(__file__).parent; R = H.parent; sys.path.insert(0, str(H)); sys.path.insert(0, str(H / "mapa"))
import contenido as C, geomap
from audio.textos import audio_id
errs = []; D = dict(decks=[], grammar=[], placement=[], culture=[], dialogs=[], stories=[], podcasts=[])
for f in sorted((H / "contenido").glob("b*.txt"), key=lambda f: int(f.stem[1:])) + [H / "contenido/comun.txt"]:
    c, e = C.parse(f.read_text(encoding="utf8"), f.name); errs += e
    for k in D: D[k] += c[k]
words = []
for f in sorted((H / "contenido/palabras").glob("w*.txt")):
    w, e = C.parse_words(f.read_text(encoding="utf8"), f.name); errs += e; words += [[x[0], x[2], x[1], x[3], x[4]] for x in w]
seen = {}
for w in words:
    k = w[0].lower()
    if k in seen: errs.append(f"palabra repetida entre lotes: {w[0]}")
    seen[k] = 1
# pronunciación
pron = []; cur = None
for l in (H / "contenido/pronunciacion.txt").read_text(encoding="utf8").split("\n"):
    if l.startswith("@@ "): i, ic, t, s = [x.strip() for x in l[3:].split(" | ")]; cur = dict(id=i, ic=ic, title=t, sub=s, body=[], tip="", words=[], pairs=[], quiz=[]); pron.append(cur)
    elif l.startswith("tip: "): cur["tip"] = l[5:]
    elif l.startswith("w: "):
        for x in l[3:].split("; "):
            p = [y.strip() for y in x.split(" = ")]
            if len(p) != 3: 
                p = [y.strip() for y in x.split("=")]; p = [p[0], "", p[-1]]
            cur["words"].append(p)
    elif l.startswith("p: "):
        p = [[y.strip() for y in x.split(", ", 2)] for x in l[3:].split("; ")]
        if len(p) != 2 or any(len(x) != 3 for x in p): errs.append("par mal: " + l)
        cur["pairs"].append(p)
    elif l.startswith("q: "):
        p = [x.strip() for x in l[3:].split(" | ")]; o = p[1].split(" ; ")
        if len(p) not in (3, 4) or len(o) < 2: errs.append("pregunta mal: " + l)
        cur["quiz"].append([p[0], o, p[2]] + p[3:])
    elif cur: cur["body"].append(l)
for t in pron: t["body"] = "\n".join(t["body"]).strip()
P = C.PLAN; ok = {}
for k, n in (("decks", "id"), ("grammar", "id"), ("dialogs", "id")): ok[k] = {x["id"] for x in D[k]}
units = []; faltan = []
for u in P["units"]:
    m = [x for x, k in ((u[4], "decks"), (u[5], "grammar"), (u[6], "dialogs")) if x not in ok[k]]
    if m: faltan.append(f"{u[0]}: {', '.join(m)}")
    units.append(u[:7])
partial = "--parcial" in sys.argv
if faltan and not partial: errs += ["faltan contenidos: " + x for x in faltan]
M = geomap.build(H / "mapa", errs)
if [u[2] for u in units] != [s for r in M["routes"] for s in r["stops"]]: errs.append("las paradas del plan y las del mapa no coinciden")
if faltan and partial:   # deja solo las rutas completas
    bad = {x.split(":")[0] for x in faltan}; full = []; i = 0
    for r in M["routes"]:
        us = units[i:i + len(r["stops"])]; i += len(us)
        if any(u[0] in bad for u in us): break
        full.append(r)
    n = sum(len(r["stops"]) for r in full); units = units[:n]; M["routes"] = full; M["transfers"] = M["transfers"][:max(0, len(full) - 1)]
    keep = {u[2] for u in units}; M["cities"] = {k: v for k, v in M["cities"].items() if k in keep}
order = {"A1": 0, "A2": 1, "B1": 2, "B2": 3, "C1": 4}
tid = {u[5]: i for i, u in enumerate(units)}
pl = sorted((dict(u=tid[p["tid"]], q=p["q"], o=p["o"], a=p["a"]) for p in D["placement"] if p["tid"] in tid), key=lambda p: p["u"])
if len(pl) != len(units): errs.append(f"test de nivel: {len(pl)} preguntas para {len(units)} paradas")
for k in ("decks", "stories", "podcasts", "dialogs"): D[k].sort(key=lambda x: order[x["lvl"]])
D["grammar"].sort(key=lambda t: (order[t["lvl"]], int(t["id"].split("-")[1])))
gl = {}
for s in D["stories"]:
    for k, v in s["g"].items(): gl.setdefault(k.lower(), v)
for d in D["dialogs"]:
    for a, b in d["vocab"]: gl.setdefault(re.sub(r"^(a|an|the|to) ", "", a.lower()), b)
for l in (H / 'contenido/glosario.txt').read_text(encoding='utf8').split('\n'):
    if ' = ' in l: a, b = l.split(' = ', 1); gl[a.lower()] = b
ids = {}
for k in ("decks", "grammar", "dialogs", "stories", "podcasts"):
    for x in D[k]:
        if (k, x["id"]) in ids: errs.append(f"id repetido {k} {x['id']}")
        ids[(k, x["id"])] = 1
cult = {c["id"]: {"t": c["t"], "b": c["b"]} for c in D["culture"]}
# audio: índice de frases grabadas y tiempos de los pódcasts
AD = R / "audio"; have = sorted(p.stem for p in AD.glob("*.mp3") if not p.stem.startswith("pod-")) if AD.exists() else []
tf = H / "audio/tiempos.json"; times = json.loads(tf.read_text()) if tf.exists() else {}
for t in D["podcasts"]:
    if t["id"] in times and (AD / f"pod-{t['id']}.mp3").exists() and len(times[t["id"]]["offs"]) == len(t["lines"]): t.update(times[t["id"]])
data = dict(words=words, decks=D["decks"], grammar=D["grammar"], dialogs=D["dialogs"], stories=D["stories"], podcasts=D["podcasts"], culture=cult, placement=pl, units=units, pron=pron, glos=[[k, v] for k, v in gl.items()])
if errs:
    print("\n".join("ERROR " + e for e in errs)); 
    if "--forzar" not in sys.argv: sys.exit(1)
js = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
code = "\n".join(p.read_text(encoding="utf8").rstrip() for p in sorted((H / "src").glob("[0-9]*.js")))
code = code.replace('/*LOGO*/""', json.dumps((H / "logo/inner.txt").read_text()))
S = H / "src"; html = (S / "cabecera.html").read_text() + "<style>" + (S / "app.css").read_text() + "</style></head><body>\n" + (S / "cuerpo.html").read_text()
html += f'<script id="data" type="application/json">{js(data)}</script>\n<script id="mapdata" type="application/json">{js(M)}</script>\n<script id="audioidx" type="text/plain">{"".join(h[:5] for h in have)}</script>\n<script>"use strict";\n{code}\n</script></body></html>\n'
(R / "index.html").write_text(html, encoding="utf8")
if AD.exists(): (AD / "lista.json").write_text(json.dumps({"mb": round(sum(p.stat().st_size for p in AD.glob("*.mp3")) / 1e6), "f": sorted(p.stem for p in AD.glob("*.mp3"))}, separators=(",", ":")))
v = (H / "version.txt").read_text().strip()
(R / "sw.js").write_text((S / "sw.js").read_text().replace("__V__", v))
(R / "dunno.svg").write_text((H / "logo/dunno.svg").read_text()); (R / ".nojekyll").write_text("")
(R / "manifest.webmanifest").write_text(json.dumps({"name": "Next Stop", "short_name": "Next Stop", "description": "Inglés británico A1–C1: un viaje en tren por Inglaterra.", "start_url": "./", "scope": "./", "id": "./", "display": "standalone", "background_color": "#16191C", "theme_color": "#16191C", "lang": "es",
  "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"}, {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}, {"src": "dunno.svg", "sizes": "any", "type": "image/svg+xml"}]}, ensure_ascii=False, indent=1))
print(f"v{v} · index.html {len(html)//1024} KB · {len(units)} paradas · {len(words)} palabras · " + " · ".join(f"{k} {len(v)}" for k, v in D.items()) + f" · ejercicios {sum(len(t['ex']) for t in D['grammar'])} · audios {len(have)}")
