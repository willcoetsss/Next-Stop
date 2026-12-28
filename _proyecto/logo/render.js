// Iconos PNG a partir de los SVG. Uso: NODE_PATH=… node render.js <carpeta de salida>
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path"); const out = process.argv[2];
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  for (const [s, f, n] of [["dunno", "icon-192.png", 192], ["dunno", "icon-512.png", 512], ["_max", "icon-maskable-512.png", 512], ["_app", "apple-touch-icon.png", 180]]) {
    await p.setViewportSize({width: n, height: n}); await p.setContent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>` + fs.readFileSync(path.join(__dirname, s + ".svg"), "utf8"));
    await p.screenshot({path: path.join(out, f), omitBackground: true}); } await b.close(); })();
