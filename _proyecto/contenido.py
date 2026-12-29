"""Lee los ficheros de contenido (formato en contenido/FORMATO.md) y los valida. Lo usan validar.py y build.py."""
import re, json, pathlib, collections
HERE = pathlib.Path(__file__).parent
PLAN = json.loads((HERE / "contenido/plan.json").read_text(encoding="utf8"))
VOICES = {"bf_emma", "bf_isabella", "bm_george", "bm_lewis"}
POS = {"v", "s", "adj", "adv", "prep", "pron", "conj", "art", "num", "int", "expr", "det"}
AMERICAN = r"\b(color|colors|favorite|center|theater|apartment|elevator|vacation|sidewalk|gotten|cell ?phone|soccer|cookies?|trash|realize[ds]?|organize[ds]?|neighbors?|gray|mom|movies?|fall semester|truck|parking lot|pants|sneakers|candy|fries|eraser|zip code|subway|drugstore|faucet|traveling|canceled|program|apologize[ds]?|recognize[ds]?)\b"

class Err(list):
    def __init__(s, name): super().__init__(); s.name = name; s.warn = []
    def e(s, where, msg): s.append(f"{s.name}: {where}: {msg}")
    def w(s, where, msg): s.warn.append(f"{s.name}: {where}: {msg}")

def nw(t): return len(re.findall(r"[A-Za-z0-9']+", t))
def cells(l, sep=" | "): return [x.strip() for x in l.split(sep)]
def two(l, E, w):
    p = cells(l, " || ")
    if len(p) != 2 or not all(p): E.e(w, f"esperaba «EN || ES»: {l[:80]}"); return (l, "")
    return p
def pairs(s, E, w):
    out = []
    for x in s.split(" ; "):
        p = [y.strip() for y in x.split(" = ")]
        if len(p) != 2 or not all(p): E.e(w, f"par mal formado: {x[:60]}"); continue
        out.append(p)
    return out
def chk_en(t, E, w):
    if re.search(AMERICAN, t, re.I): E.w(w, f"¿americanismo?: {re.search(AMERICAN, t, re.I).group(0)} en «{t[:70]}»")
    if re.search(r"[’‘“”—–]", t): E.e(w, f"comilla curva o raya en inglés: {t[:60]}")
    if re.search(r"[áéíóúñ¿¡]", t, re.I) and not re.search(r"caf[eé]|fianc|José|María|Málaga|jalape|Beyonc|Cádiz|Ávila|León|Núñez|Peña", t): E.w(w, f"¿español en el campo inglés?: {t[:60]}")
def chk_spoken(t, E, w):
    chk_en(t, E, w)
    if re.search(r"[0-9£€$%&()/]", t): E.e(w, f"cifras o símbolos en texto hablado: {t[:70]}")

def parse(text, name="?"):
    E = Err(name); C = dict(decks=[], grammar=[], placement=[], culture=[], dialogs=[], stories=[], podcasts=[])
    blocks, cur = [], None
    for n, l in enumerate(text.split("\n"), 1):
        l = l.rstrip()
        if l.startswith("@@ "): cur = (l[3:].strip(), []); blocks.append(cur)
        elif cur is not None: cur[1].append(l)
        elif l.strip(): E.e(f"línea {n}", "texto fuera de bloque")
    for head, lines in blocks:
        kind, _, rest = head.partition(" "); h = cells(rest) if rest else []
        w = f"{kind} {h[0] if h else ''}"
        try: globals()["p_" + kind](h, lines, C, E, w)
        except KeyError: E.e(w, "tipo de bloque desconocido")
        except Exception as ex: E.e(w, f"no se puede leer ({type(ex).__name__}: {ex})")
    return C, E

def p_deck(h, lines, C, E, w):
    if len(h) != 3: E.e(w, "cabecera: id | nivel | título"); return
    cards = []
    for l in lines:
        if not l.strip(): continue
        p = cells(l)
        if len(p) != 4 or not all(p): E.e(w, f"tarjeta con {len(p)} campos: {l[:70]}"); continue
        chk_en(p[0], E, w); chk_en(p[2], E, w)
        base = re.sub(r"^(a|an|the|to|some)\s", "", p[0].split(" / ")[0].lower()); key = [x for x in re.findall(r"[a-z]+", base) if len(x) > 2]
        if key and not any(k[:max(3, len(k) - 3)] in p[2].lower() for k in key): E.w(w, f"el ejemplo no parece contener «{p[0]}»: {p[2]}")
        cards.append(p)
    if len({c[0].lower() for c in cards}) != len(cards): E.e(w, "tarjetas repetidas")
    if len(cards) < 16: E.e(w, f"solo {len(cards)} tarjetas (mínimo 16)")
    C["decks"].append(dict(id=h[0], lvl=h[1], title=h[2], cards=cards))

def alts(s): return [x.strip() for x in s.split(" ; ") if x.strip()]
def p_grammar(h, lines, C, E, w):
    if len(h) != 4: E.e(w, "cabecera: id | nivel | título | subtítulo"); return
    mode, body, err, ex = "body", [], [], []
    for l in lines:
        s = l.strip()
        if s == "err:": mode = "err"; continue
        if s == "ex:": mode = "ex"; continue
        if mode == "body": body.append(l)
        elif not s: continue
        elif mode == "err": err.append(re.sub(r"^- ", "", s))
        else:
            p = cells(s); t = p[0]
            if t == "gap":
                if len(p) not in (3, 4): E.e(w, f"gap con {len(p)} campos: {s[:80]}"); continue
                a = [alts(x) for x in p[2].split(" // ")]
                if p[1].count("___") != len(a) or not all(a): E.e(w, f"huecos y respuestas no coinciden: {s[:80]}"); continue
                if len(p) < 4: E.e(w, f"gap sin explicación: {s[:60]}")
                chk_en(p[1], E, w); ex.append(dict(t="gap", q=p[1], a=a, x=p[3] if len(p) > 3 else ""))
            elif t == "mc":
                if len(p) != 4: E.e(w, f"mc con {len(p)} campos: {s[:80]}"); continue
                o = alts(p[2]); r = [i for i, x in enumerate(o) if x.startswith("*")]
                if len(r) != 1 or not 3 <= len(o) <= 4: E.e(w, f"mc: 3-4 opciones y un solo *: {s[:80]}"); continue
                o = [x.lstrip("*") for x in o]
                if len(set(o)) != len(o): E.e(w, f"mc: opciones repetidas {s[:80]}")
                ex.append(dict(t="mc", q=p[1], o=o, a=r[0], x=p[3]))
            elif t == "order":
                if len(p) not in (3, 4): E.e(w, f"order con {len(p)} campos: {s[:80]}"); continue
                if not 3 <= len(p[2].split()) <= 13: E.e(w, f"order demasiado corta o larga: {p[2]}")
                chk_en(p[2], E, w); d = dict(t="order", es=p[1], a=p[2])
                if len(p) > 3: d["x"] = p[3]
                ex.append(d)
            elif t == "tr":
                if len(p) not in (3, 4): E.e(w, f"tr con {len(p)} campos: {s[:80]}"); continue
                a = alts(p[2]); chk_en(p[2], E, w)
                ex.append(dict(t="tr", es=p[1], a=a, x=p[3] if len(p) > 3 else ""))
            elif t == "table":
                if len(p) not in (4, 5): E.e(w, f"table con {len(p)} campos: {s[:80]}"); continue
                cols = [x.strip() for x in p[2].split(",")]; rows = []
                for r in alts(p[3]):
                    a, _, b = r.partition(" = "); c = [[y.strip() for y in x.split("/")] if False else [x.strip()] for x in b.split(" , ")]
                    if len(c) != len(cols) - 1 or not all(x[0] for x in c): E.e(w, f"fila de tabla mal: {r}")
                    rows.append(dict(l=a.strip(), c=c))
                ex.append(dict(t="table", title=p[1], cols=cols, rows=rows, x=p[4] if len(p) > 4 else ""))
            else: E.e(w, f"tipo de ejercicio desconocido: {s[:60]}")
    if len(ex) < 20: E.e(w, f"solo {len(ex)} ejercicios (mínimo 20)")
    if len(err) < 3: E.e(w, "menos de 3 errores típicos")
    b = "\n".join(body).strip()
    if not 110 <= len(b.split()) <= 460: E.w(w, f"teoría de {len(b.split())} palabras")
    if "\n|" not in "\n" + b: E.w(w, "teoría sin tabla")
    if b.count("*") % 2: E.e(w, "asteriscos sin cerrar en la teoría")
    qs = [e.get("q") or e.get("es") or e.get("title") for e in ex]
    for q, n in collections.Counter(qs).items():
        if n > 1: E.w(w, f"enunciado repetido: {q}")
    C["grammar"].append(dict(id=h[0], lvl=h[1], title=h[2], sub=h[3], body=b, err=err, ex=ex))

def opts(p, E, w, q):
    r = [i for i, x in enumerate(p) if x.startswith("*")]
    if len(r) != 1 or len(p) < 3: E.e(w, f"opciones mal marcadas: {q}"); return p, 0
    o = [x.lstrip("*").strip() for x in p]
    if len(set(o)) != len(o): E.e(w, f"opciones repetidas: {q}")
    return o, r[0]
def p_placement(h, lines, C, E, w):
    for l in lines:
        if not l.strip(): continue
        p = cells(l); 
        if len(p) < 5 or "___" not in p[1]: E.e(w, f"mal: {l[:80]}"); continue
        o, a = opts(p[2:], E, w, p[1]); C["placement"].append(dict(tid=p[0], q=p[1], o=o, a=a))
def p_culture(h, lines, C, E, w):
    b = " ".join(x.strip() for x in lines if x.strip()); n = len(b.split())
    if not 40 <= n <= 110: E.w(w, f"nota de {n} palabras")
    C["culture"].append(dict(id=h[0], t=h[1], b=b))

def p_dialog(h, lines, C, E, w):
    if len(h) != 7: E.e(w, "cabecera: id | nivel | título | personaje | papel | registro | voz"); return
    if h[6] not in VOICES: E.e(w, f"voz desconocida {h[6]}")
    if h[5] not in ("formal", "informal"): E.e(w, "registro: formal | informal")
    d = dict(id=h[0], lvl=h[1], title=h[2], who=h[3], role=h[4], reg=h[5], voice=h[6], desc="", vocab=[], frasi=[], nodes={}); cur = None
    for l in lines:
        s = l.strip()
        if not s: continue
        if s.startswith("desc:"): d["desc"] = s[5:].strip()
        elif s.startswith("vocab:"): d["vocab"] = pairs(s[6:].strip(), E, w)
        elif s.startswith("phrases:"): d["frasi"] = pairs(s[8:].strip(), E, w)
        elif re.match(r"^n\w+: ", s):
            i, _, t = s.partition(": "); a, b = two(t, E, w); chk_spoken(a, E, w)
            if "{name}" in a: E.e(w, "{name} en boca del personaje")
            if i in d["nodes"]: E.e(w, f"nodo repetido {i}")
            cur = d["nodes"][i] = dict(it=a, es=b, o=[]); d.setdefault("start", i)
        elif s[:2] == "+ ":
            m = re.match(r"^(.*?)\s*>>\s*(n\w+)$", s[2:])
            if not m: E.e(w, f"respuesta sin >> nodo: {s[:70]}"); continue
            a, b = two(m.group(1), E, w); chk_spoken(a, E, w); cur["o"].append(dict(it=a, es=b, next=m.group(2)))
        elif s[:2] == "- ":
            t, _, x = s[2:].partition(" !! ")
            if not x: E.e(w, f"trampa sin !!: {s[:70]}"); continue
            a, b = two(t, E, w); chk_spoken(a, E, w); cur["o"].append(dict(it=a, es=b, bad=x.strip()))
        else: E.e(w, f"línea no reconocida: {s[:70]}")
    N = d["nodes"]; seen, st = set(), [d.get("start")]
    while st:
        i = st.pop()
        if i in seen or i is None: continue
        seen.add(i)
        if i not in N: E.e(w, f"nodo inexistente {i}"); continue
        good = [o for o in N[i]["o"] if "next" in o]; st += [o["next"] for o in good]
        if N[i]["o"] and not good: E.e(w, f"{i} sin salida")
        if len(N[i]["o"]) > 4 or len(N[i]["o"]) == 1: E.w(w, f"{i} tiene {len(N[i]['o'])} respuestas")
    for i in N:
        if i not in seen: E.e(w, f"nodo inalcanzable {i}")
    if not 5 <= len(N) <= 10: E.w(w, f"{len(N)} nodos")
    if not d["desc"] or len(d["vocab"]) < 4 or len(d["frasi"]) < 3: E.e(w, "falta desc, vocab (4+) o phrases (3+)")
    if sum("bad" in o for n in N.values() for o in n["o"]) < 4: E.e(w, "menos de 4 trampas")
    C["dialogs"].append(d)

def p_story(h, lines, C, E, w):
    if len(h) != 5 or h[4] not in VOICES: E.e(w, "cabecera: id | nivel | título | título en español | voz"); return
    s0 = dict(id=h[0], lvl=h[1], title=h[2], es=h[3], voice=h[4], s=[], g={}, q=[])
    for l in lines:
        s = l.strip()
        if not s: continue
        if s.startswith("gl:"): s0["g"] = dict(pairs(s[3:].strip(), E, w))
        elif s.startswith("q:"):
            p = cells(s[2:].strip()); o, a = opts(p[1:], E, w, p[0]); s0["q"].append(dict(q=p[0], o=o, a=a))
        else: a, b = two(s, E, w); chk_spoken(a, E, w); s0["s"].append([a, b])
    lo = {"A1": 10, "A2": 12, "B1": 14, "B2": 15, "C1": 16}.get(h[1], 10)
    if len(s0["s"]) < lo: E.e(w, f"{len(s0['s'])} frases (mínimo {lo})")
    if len(s0["q"]) < 3: E.e(w, "menos de 3 preguntas")
    txt = " ".join(a for a, _ in s0["s"]).lower()
    for k in s0["g"]:
        if k.lower() not in txt: E.w(w, f"glosario: «{k}» no sale tal cual en el texto")
    C["stories"].append(s0)

def p_podcast(h, lines, C, E, w):
    if len(h) != 6: E.e(w, "cabecera: id | nivel | título | título es | formato | A/voz, B/voz"); return
    sp = [x.strip().split("/") for x in h[5].split(",")]
    if len(sp) != 2 or any(len(x) != 2 or x[1] not in VOICES for x in sp) or sp[0][1][1] == sp[1][1][1]: E.e(w, "dos personajes, voz f y voz m")
    t = dict(id=h[0], lvl=h[1], title=h[2], es=h[3], fmt=h[4], scene="", sp=[[a, v[1], v] for a, v in sp], lines=[], ideas=[], frasi=[], domande=[], inter=""); mode = None
    for l in lines:
        s = l.strip()
        if not s: continue
        if s.startswith("scene:"): t["scene"] = s[6:].strip()
        elif re.match(r"^[01]: ", s): a, b = two(s[3:], E, w); chk_spoken(a, E, w); t["lines"].append([int(s[0]), a, b])
        elif s in ("ideas:", "phrases:", "questions:"): mode = s[:-1]
        elif s.startswith("inter:"): t["inter"] = s[6:].strip(); mode = None
        elif mode == "ideas": t["ideas"].append(re.sub(r"^- ", "", s))
        elif mode == "phrases": t["frasi"] += pairs(s, E, w)
        elif mode == "questions":
            p = cells(s, " || ")
            if len(p) != 3: E.e(w, f"pregunta con {len(p)} campos: {s[:60]}"); continue
            chk_en(p[1], E, w); t["domande"].append(p)
        else: E.e(w, f"línea no reconocida: {s[:60]}")
    n = sum(nw(x[1]) for x in t["lines"])
    if not 250 <= n <= 400: E.e(w, f"{n} palabras en inglés (270-340)")
    if len(t["ideas"]) < 4 or len(t["frasi"]) < 6 or len(t["domande"]) < 3 or not t["inter"] or not t["scene"]: E.e(w, "faltan ideas (4), phrases (6), questions (3), inter o scene")
    C["podcasts"].append(t)

def parse_words(text, name="?"):
    E = Err(name); out = []
    for n, l in enumerate(text.split("\n"), 1):
        if not l.strip(): continue
        p = cells(l)
        if len(p) != 5 or not all(p): E.e(f"línea {n}", f"{len(p)} campos: {l[:70]}"); continue
        if p[1] not in POS: E.e(f"línea {n}", f"categoría «{p[1]}» desconocida")
        chk_en(p[3], E, f"línea {n}")
        k = p[0].split(" / ")[0].lower()
        if not 3 <= len(p[3].split()) <= 14: E.e(f"línea {n}", f"ejemplo de {len(p[3].split())} palabras")
        if k not in ("be", "have", "do") and k[:max(2, len(k) - 2)] not in p[3].lower(): E.w(f"línea {n}", f"¿ejemplo sin «{k}»?: {p[3]}")
        if len(p[2]) > 45: E.e(f"línea {n}", f"traducción larga: {p[2]}")
        out.append(p)
    for k, c in collections.Counter(x[0].lower() for x in out).items():
        if c > 1: E.e("lista", f"repetida: {k}")
    for k, c in collections.Counter(x[3].lower() for x in out).items():
        if c > 1: E.e("lista", f"ejemplo repetido: {k}")
    return out, E
