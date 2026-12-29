"""Lista de todo lo que se graba y nombre de cada archivo. audio_id() hace la misma cuenta que audioId() en src/01-core.js."""
import re
B36 = "0123456789abcdefghijklmnopqrstuvwxyz"
def b36(n):
    s = ""
    while True:
        n, r = divmod(n, 36); s = B36[r] + s
        if not n: return s
def audio_text(t):
    t = re.sub(r"\(.*?\)", "", str(t)); t = re.sub(r"\s/\s", ", ", t); t = re.sub(r"[«»\"]", "", t); return re.sub(r"\s+", " ", t).strip()
def audio_id(t):
    t = audio_text(t); a, b, M = 0x811c9dc5, 0x1000193, 0xffffffff
    for i, ch in enumerate(t):
        k = ord(ch); a = ((a ^ k) * 0x01000193) & M; b = ((b ^ (k + i)) * 0x5bd1e995) & M
    return b36(a).rjust(7, "0") + b36(b).rjust(7, "0")

def lista(D):
    """[(texto, voz, huella, velocidad)] por orden de prioridad. D = datos de la app (los del index.html). La primera voz que pide un texto se lo queda."""
    out, seen = [], set()
    VEL = {"A1": .88, "A2": .92, "B1": .97, "B2": 1.0, "C1": 1.0}      # más despacio en los niveles bajos
    def add(t, v, l="A2"):
        if "{" in t or not audio_text(t): return
        i = audio_id(t)
        if i not in seen: seen.add(i); out.append((audio_text(t), v, i, VEL[l]))
    otra = {"bf_emma": "bm_george", "bf_isabella": "bm_lewis", "bm_george": "bf_isabella", "bm_lewis": "bf_emma"}
    for t in D["pron"]:
        for w in t["words"]: add(w[0], "bf_emma")
        for p in t["pairs"]:
            for x in p: add(x[0], "bf_emma")
        for q in t["quiz"]:
            if len(q) > 3: add(q[3], "bm_george")
    for d in D["dialogs"]:
        for n in d["nodes"].values():
            add(n["it"], d["voice"], d["lvl"])
            for o in n["o"]:
                if "bad" not in o: add(o["it"], otra[d["voice"]], d["lvl"])
        for a, _ in d["vocab"] + d["frasi"]: add(a, otra[d["voice"]])
    for s in D["stories"]:
        for a, _ in s["s"]: add(a, s["voice"], s["lvl"])
    for t in D["podcasts"]:
        for a, _ in t["frasi"]: add(a, t["sp"][0][2])
        for q, a, _ in t["domande"]: add(a, t["sp"][1][2])
    V = ["bf_emma", "bm_george", "bf_isabella", "bm_lewis"]
    for i, d in enumerate(D["decks"]):
        for c in d["cards"]: add(c[0], V[i % 4]); add(c[2], V[i % 4])
    for i, w in enumerate(D["words"]): add(w[0], V[i // 50 % 4])
    for i, w in enumerate(D["words"]): add(w[3], V[i % 4])
    for v, p, pp in D.get("irreg", []): add(f"{v}, {p.replace('/', ', ')}, {pp.replace('/', ', ')}", "bf_emma")
    for t in D["grammar"]:
        for e in t["ex"]:
            if e["t"] == "order": add(e["a"], "bm_george")
            if e["t"] == "tr": add(e["a"][0], "bf_isabella")
    return out

def datos(html):
    import json
    D = json.loads(re.search(r'<script id="data" type="application/json">(.*?)</script>', html, re.S).group(1))
    m = re.search(r"const IRREG = `(.*?)`", html, re.S)
    D["irreg"] = [x.split(" ")[:3] for x in m.group(1).split(";")]
    return D
