"""Uso: validar.py <fichero.txt> …  (o sin argumentos: todo). Imprime errores (hay que corregirlos) y avisos (hay que mirarlos)."""
import sys, pathlib, contenido as c
H = c.HERE / "contenido"
fs = [pathlib.Path(x) for x in sys.argv[1:]] or sorted(H.glob("b*.txt"), key=lambda f: int(f.stem[1:])) + sorted(H.glob("palabras/w*.txt"))
bad = 0
for f in fs:
    t = f.read_text(encoding="utf8")
    if f.name.startswith("w"): W, E = c.parse_words(t, f.name); s = f"{len(W)} palabras"
    else: C, E = c.parse(t, f.name); s = ", ".join(f"{k}: {len(v)}" for k, v in C.items() if v)
    print(f"{f.name}: {s} · {len(E)} errores · {len(E.warn)} avisos")
    for x in E: print("  ERROR", x)
    for x in E.warn: print("  aviso", x)
    bad += len(E)
sys.exit(bool(bad))
