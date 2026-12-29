"""Graba lo que falte (Kokoro, voces británicas). Uso: python3 -m audio.generar [--parte i/n] [--minutos m] [--solo podcasts|frases]
Lee los textos del index.html, escribe audio/<huella>.mp3 y audio/pod-<id>.mp3, y borra con --limpiar lo que ya no se usa."""
import sys, json, re, subprocess, time, pathlib, os, numpy as np
from .textos import lista, datos, audio_text
H = pathlib.Path(__file__).parent.parent; R = H.parent; OUT = R / "audio"; OUT.mkdir(exist_ok=True)
arg = lambda n, d=None: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
def main():
    D = datos((R / "index.html").read_text(encoding="utf8")); L = lista(D); T = H / "audio/tiempos.json"; times = json.loads(T.read_text()) if T.exists() else {}
    if "--limpiar" in sys.argv:
        ok = {x[2] for x in L} | {"pod-" + t["id"] for t in D["podcasts"]}
        for f in OUT.glob("*.mp3"):
            if f.stem not in ok: f.unlink(); print("fuera", f.stem)
        return
    if "--contar" in sys.argv:
        f = sum((OUT / f"{i}.mp3").exists() for _, _, i, _ in L); print(f"{f}/{len(L)} frases, {sum((OUT / ('pod-' + t['id'] + '.mp3')).exists() for t in D['podcasts'])}/{len(D['podcasts'])} pódcasts"); return
    i, n = map(int, arg("--parte", "0/1").split("/")); end = time.time() + 60 * float(arg("--minutos", "1e6")); solo = arg("--solo", "")
    from kokoro_onnx import Kokoro; from .fonetica import fonemas
    VD = pathlib.Path(os.environ.get("VOCES", "/home/claude/voices")); K = Kokoro(str(VD / "kokoro.onnx"), str(VD / "voices.bin")); sr = 24000
    def voz(t, v, speed): 
        p = fonemas(t); s, _ = K.create(p, voice=v, speed=speed, is_phonemes=True); s = np.asarray(s, dtype=np.float32)
        a = np.flatnonzero(np.abs(s) > .008)
        return s if not len(a) else s[max(0, a[0] - 720):min(len(s), a[-1] + 2400)]
    # Una palabra suelta sale mejor si el modelo la dice dentro de una frase: «The word is: ship.», y se recorta.
    # Solo bm_george y bm_lewis hacen una pausa limpia ahí (comprobado con un reconocedor de voz).
    def palabra(t, v):
        p = fonemas(t).rstrip(".")
        vs = ["bm_lewis", "bm_george"] if v in ("bm_lewis", "bf_emma") else ["bm_george", "bm_lewis"]
        for pre in ("ðə wˈɜːd ɪz: ", "nˈʌmbə wˈɒn. "):
            for w in vs:
                s, _ = K.create(pre + p + ".", voice=w, speed=.88, is_phonemes=True); s = np.asarray(s, dtype=np.float32); W = 240
                q = [np.abs(s[j:j + W]).max() < .012 for j in range(0, len(s) - W, W)]; runs, st = [], None
                for j, x in enumerate(q):
                    if x and st is None: st = j
                    if not x and st is not None:
                        if j - st >= 9 and st > 10: runs.append(j)
                        st = None
                if len(runs) == 1:
                    s = s[max(0, runs[0] * W - 720):]; a = np.flatnonzero(np.abs(s) > .008); s = s[:a[-1] + 2400]
                    if .15 < len(s) / sr < 2.2: return s
        return voz(t, v, .9)
    def mp3(s, f, br):
        s = s * min(1.0, .89 / max(1e-6, np.abs(s).max())) if len(s) else s
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", br, "-map_metadata", "-1", str(f) + ".tmp.mp3"], input=s.tobytes(), check=True); os.replace(str(f) + ".tmp.mp3", f)
    sil = lambda x: np.zeros(int(x * sr), dtype=np.float32)
    if solo != "frases":
        for k, t in enumerate(D["podcasts"]):
            f = OUT / f"pod-{t['id']}.mp3"; h = "".join(x[1] for x in t["lines"]); 
            if k % n != i or (f.exists() and times.get(t["id"], {}).get("h") == len(h)): continue
            parts, offs, pos, prev = [], [], 0.0, None
            for who, en, _ in t["lines"]:
                s = voz(en, t["sp"][who][2], {"A1": .84, "A2": .87, "B1": .92, "B2": .95, "C1": .98}[t["lvl"]]); gap = 0 if prev is None else .45 if who != prev else .3
                parts.append(sil(gap)); pos += int(gap * sr) / sr; offs.append(round(pos, 2)); parts.append(s); pos += len(s) / sr; prev = who
            a = np.concatenate(parts + [sil(.5)]); mp3(a, f, "48k"); d = {"offs": offs, "dur": round(len(a) / sr, 1), "h": len(h)}
            times[t["id"]] = d; (H / f"audio/tiempos-{t['id']}.json" if n > 1 else T).write_text(json.dumps({t["id"]: d} if n > 1 else times)); print("pódcast", t["id"], d["dur"], "s", flush=True)
    if solo == "podcasts": return
    c = 0; t0 = time.time()
    for k, (t, v, ident, vel) in enumerate(L):
        f = OUT / f"{ident}.mp3"
        if k % n != i or f.exists(): continue
        if time.time() > end: break
        try: mp3(np.concatenate([palabra(t, v) if len(t.split()) < 3 and t[-1] not in ".?!" else voz(t, v, vel), sil(.12)]), f, "40k")
        except Exception as e: print("FALLO", t, e, flush=True); continue
        c += 1
        if c % 100 == 0: print(c, round(time.time() - t0), "s", flush=True)
    print("hechas", c, "en", round(time.time() - t0), "s")
main()
