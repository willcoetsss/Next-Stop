"""Corrige la fonética que da espeak para que suene a británico del sur y natural: formas débiles (of, can, was…),
la «a» larga de ask, bath o class, y palabras sueltas que se escriben igual pero se dicen distinto (live, use, read…)."""
import re, pathlib
from kokoro_onnx.tokenizer import Tokenizer
from .textos import audio_text
T = Tokenizer()
BATH = """ask asks asked asking castle castles class classes classroom classmate classmates glass glasses grass pass passed passes passing passport past last lasts lasted fast faster fastest bath baths bathroom bathrooms path paths
after afternoon afternoons afterwards laugh laughs laughed laughing dance dances danced dancing dancer chance chances answer answers answered answering plant plants planted branch branches photograph photographs example examples basket baskets
master task tasks mask masks nasty rather staff craft crafts draft draughty draught graph advance advanced demand demands command France sample samples plaster plasters disaster disasters vast cast broadcast forecast contrast grant granted advantage advantages glance castaway
paragraph paragraphs lasting ghastly grasp grasped pastor flask cask slant chant enhance giraffe overpass broadcasts blast rafters raft shaft brass breakfast-no hourglass outcast telegraph autograph autographs""".split()
SUELTAS = {"read, read, read": "ɹˈiːd, ɹˈɛd, ɹˈɛd", "tear, tore, torn": "tˈeə, tˈɔː, tˈɔːn", "live": "lˈɪv", "use": "jˈuːz", "read": "ɹˈiːd", "lead": "lˈiːd", "close": "klˈəʊz", "wind": "wˈɪnd", "tear": "tˈeə", "to tear": "tə tˈeə", "excuse": "ɛkskjˈuːz", "abuse": "ɐbjˈuːz", "separate": "sˈɛpɹət", "minute": "mˈɪnɪt", "record": "ɹˈɛkɔːd", "present": "pɹˈɛzənt",
  "to record": "tə ɹɪkˈɔːd", "to live": "tə lˈɪv", "to use": "tə jˈuːz", "to close": "tə klˈəʊz", "to lead": "tə lˈiːd", "to read": "tə ɹˈiːd", "increase": "ɪŋkɹˈiːs", "object": "ˈɒbdʒɛkt", "content": "kˈɒntɛnt", "row": "ɹˈəʊ", "bow": "bˈəʊ", "polish": "pˈɒlɪʃ", "Polish": "pˈəʊlɪʃ", "a": "ə", "the": "ðə", "vegetables": "vˈɛdʒtəbəlz", "a vegetable": "ə vˈɛdʒtəbəl"}
VIVO = re.compile(r"\blive (music|tv|television|coverage|entertainment|show|band|jazz|performance|concert|match|event)|(seen?|saw|watch\w*|play\w*|hear\w*) (it|them|him|her|\w+ )?\s?live\b|\b(their|our|your|my|his|own|people's|save|saved|many|of|nine|whole|busy|private|everyday|modern) lives\b", re.I)
PRESENTE = re.compile(r"(only you could|only ever|Don't|If you|can you|could you|do you|did you|didn't|hardly anyone will) read\\b".replace("\\\\", "\\"))
PASADO = re.compile(r"I read the instructions twice|I've just read|I read it in one night|I read an article|I only read the headline|I read a book yesterday")
def _raw(t): return T.phonemize(t, "en-gb").strip()
_B = {}
for w in BATH:
    p = _raw(w); q = re.sub(r"([ˈˌ]?)a(?![ɪʊː])", r"\1ɑː", p, count=1) if w not in ("advantage", "advantages", "advance", "advanced", "paragraph", "paragraphs", "photograph", "photographs", "telegraph", "autograph", "autographs", "giraffe") else re.sub(r"^(.*)a(?![ɪʊː])", r"\1ɑː", p)
    if q != p: _B[p.replace("ˈ", "").replace("ˌ", "")] = q.replace("ˈ", "").replace("ˌ", "")
def ipa_propio():
    """Las palabras del apartado de pronunciación llevan su AFI escrito a mano: se usa ese."""
    out = {}
    f = pathlib.Path(__file__).parent.parent / "contenido/pronunciacion.txt"
    for l in f.read_text(encoding="utf8").split("\n"):
        it = [[y.strip() for y in x.split("=")] for x in l[3:].split("; ")] if l.startswith("w: ") else [x.split(", ", 2) for x in l[3:].split("; ")] if l.startswith("p: ") else []
        for x in it:
            if len(x) == 3 and x[1]:
                p = x[1].replace("r", "ɹ").replace("æ", "a"); p = re.sub(r"e(?![ɪə])", "ɛ", p); p = p.replace("ɪə", "iə")
                p = re.sub(r"([ˈˌ])([^aeiouɑɒɔəɛɪʊʌɜ]+)", r"\2\1", p)     # espeak pone el acento junto a la vocal
                if not re.search(r"[ˈˌ]", p): p = re.sub(r"([aeiouɑɒɔəɛɪʊʌɜ])", r"ˈ\1", p, count=1)
                out[audio_text(x[0])] = p + (x[0][-1] if x[0][-1] in ".?!" else "")
    return out
PROPIO = ipa_propio()
def fonemas(t):
    t = audio_text(t)
    if t in PROPIO: return PROPIO[t]
    if t in SUELTAS: return SUELTAS[t]
    if t.lower() in SUELTAS and " " not in t: return SUELTAS[t.lower()]
    p = _raw(t).split(" "); out = []
    for i, w in enumerate(p):
        m = re.match(r"^([^\wˈˌ]*)(.*?)([^\wː]*)$", w); a, k, z = m.groups(); fin = i == len(p) - 1 or bool(z); nx = p[i + 1] if i + 1 < len(p) else ""
        b = k.replace("ˈ", "").replace("ˌ", "")
        if not fin:
            k = {"ɒv": "əv", "kan": "kən", "wɒz": "wəz", "and": "ənd", "at": "ət", "fɹɒm": "fɹəm", "ðan": "ðən", "az": "əz", "ɒvðə": "əvðə"}.get(k, k)
            if k == "fɔː": k = "fə"
            elif k == "fɔːɹ": k = "fəɹ"
        for s, l in (("s", "s"), ("ɪz", "ɪz"), ("", "")):
            if b in _B:
                q = _B[b]; pos = [j for j, c in enumerate(b) if c == "a"]
                j = b.rfind("a") if q.rfind("ɑː") == b.rfind("a") else b.find("a")
                cnt = -1; kk = ""
                for c in k:
                    if c not in "ˈˌ": cnt += 1
                    kk += "ɑː" if c == "a" and cnt == j else c
                k = kk; break
        out.append(a + k + z)
    s = " ".join(out)
    if re.search(r"\baunt", t, re.I): s = re.sub(r"(?<![\wˈˌ])([ˈˌ]?)ant(?=[is]|\b)", r"\1ɑːnt", s)
    if re.search(r"(doesn't quite|won't|to|can't|don't|please|didn't) close\b(?! to\b)", t): s = s.replace("klˈəʊs", "klˈəʊz")
    if re.search(r"\b(the|of|no|any|much|this|in|personal|good|its|their) use\b", t): s = re.sub(r"jˈuːz(?=s| ?əv| ?əvðə|[.,?!]|$)", "jˈuːs", s, count=1)
    # espeak dice «laiv» muchas veces cuando live/lives es el verbo
    if re.search(r"\blives?\b", t, re.I) and not VIVO.search(t): s = re.sub(r"l([ˈˌ]?)aɪv", r"l\1ɪv", s)
    s = re.sub(r"j([ˈˌ]?)uːzd (t[əʊ])", r"j\1uːst \2", s)     # used to = /juːst tə/
    # «read» en pasado o participio suena /red/; en presente e infinitivo, /ri:d/
    if re.search(r"\bread\b", t):
        if PRESENTE.search(t): s = s.replace("ɹˈɛd", "ɹˈiːd").replace("ɹˌɛd", "ɹˈiːd")
        elif re.search(r"\b(to|'ll|can't|can|please|or|so|will|I) read\b|'ll read", t, re.I) and not PASADO.search(t): s = s.replace("ɹˈɛd", "ɹˈiːd").replace("ɹˌɛd", "ɹˈiːd")
        else: s = s.replace("ɹˈiːd", "ɹˈɛd").replace("ɹˌiːd", "ɹˈɛd")
    return s
