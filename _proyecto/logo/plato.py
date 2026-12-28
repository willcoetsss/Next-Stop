"""Logo: un plato de fish and chips cuyas patatas escriben «Dunno» (en dos filas: DUN / NO). Genera fish-dunno.svg y los iconos."""
import math, random, pathlib, sys
random.seed(11)
O = []
def chip(x0, y0, x1, y1, w=6.4):
    c = random.choice(["#F6C247", "#F3B93A", "#F8CB58"]); a = math.degrees(math.atan2(y1 - y0, x1 - x0)); L = math.dist((x0, y0), (x1, y1)) + w * .62
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2; a += random.uniform(-2, 2)
    O.append(f'<g transform="translate({mx:.1f} {my:.1f}) rotate({a:.1f})"><rect x="{-L/2:.1f}" y="{-w/2:.1f}" width="{L:.1f}" height="{w}" rx="1.5" fill="{c}" stroke="#A8660F" stroke-width="1.1"/><path d="M{-L/2+2:.1f} {-w/2+1.7:.1f}H{L/2-2:.1f}" stroke="#FFE9A6" stroke-width="1.1" stroke-linecap="round"/></g>')
def D(x, y, w, h): chip(x, y, x, y + h); chip(x, y, x + w * .62, y); chip(x, y + h, x + w * .62, y + h); chip(x + w, y + h * .2, x + w, y + h * .8)
def U(x, y, w, h): chip(x, y, x, y + h); chip(x + w, y, x + w, y + h); chip(x, y + h, x + w, y + h)
def N(x, y, w, h): chip(x + 1, y + 1, x + w - 1, y + h - 1); chip(x, y, x, y + h); chip(x + w, y, x + w, y + h)
def Oo(x, y, w, h): chip(x, y, x, y + h); chip(x + w, y, x + w, y + h); chip(x, y, x + w, y); chip(x, y + h, x + w, y + h)
h, w = 21, 14.5
D(18.5, 25, w, h); U(43, 25, w, h); N(67, 25, w, h)
N(22, 55, w, h); Oo(46.5, 55, w, h)
random.seed(4)
peas = "".join(f'<circle cx="{x}" cy="{y}" r="3.7" fill="{c}" stroke="#3C7A2A" stroke-width=".9"/><circle cx="{x-1}" cy="{y-1.1}" r=".9" fill="#CDEB9C"/>' for x, y, c in [(72, 57, "#6DB33F"), (79.5, 56, "#7CC24A"), (75.5, 63.5, "#7CC24A"), (82.5, 63, "#6DB33F"), (71.5, 70.5, "#6DB33F"), (78.8, 70.5, "#7CC24A")])
plate = '<circle cx="50" cy="50" r="49" fill="#1F4E9E"/><circle cx="50" cy="50" r="45.6" fill="#FFFFFF"/><circle cx="50" cy="50" r="43.4" fill="none" stroke="#1F4E9E" stroke-width="1.3"/><circle cx="50" cy="50" r="38" fill="#EEF2F6"/>'
fish = ''
inner = plate + peas + "".join(O) + fish
def svg(bg=""): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{bg}{inner}</svg>'
H = pathlib.Path(__file__).parent; (H / "dunno.svg").write_text(svg())
(H / "_max.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#C8322A"/><g transform="translate(11 11) scale(.78)">{inner}</g></svg>')
(H / "_app.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#C8322A"/><g transform="translate(5 5) scale(.9)">{inner}</g></svg>')
(H / "inner.txt").write_text(inner)
