// Al pasar de 33 a 55 paradas nadie pierde ni retrocede. Uso: node test_v5.js
const { chromium } = require("playwright"); const path = require("path"); const URL = "file://" + path.join(__dirname, "../../index.html");
(async () => { const b = await chromium.launch(), p = await b.newPage(); let bad = 0; const ok = (c, m) => { console.log((c ? "✔ " : "✘ ") + m); if (!c) bad++; };
  await p.goto(URL); await p.waitForTimeout(400);
  const st = async done => p.evaluate(d => { S = fresh(); S.onboarded = true; d.forEach(i => { S.units["u" + i] = {s: {}, done: 1}; }); return {cur: currentUnit().id, u28: unitUnlocked(UNITS.find(u => u.id === "u28")), u34: unitUnlocked(UNITS.find(u => u.id === "u34")), n: UNITS.filter(unitDone).length}; }, done);
  const R = (a, z) => Array.from({length: z - a + 1}, (_, i) => a + i);
  let r = await st(R(1, 5)); ok(r.cur === "u6" && r.n === 5, "a mitad de A1: sigue en su parada");
  r = await st(R(1, 27)); ok(r.cur === "u34" && r.u28 && r.u34, "B1 terminado: se le propone la línea nueva, pero el B2 que ya tenía abierto sigue abierto");
  r = await st(R(1, 29)); ok(r.cur === "u30" && r.u34, "a mitad de B2: sigue en su parada y la línea nueva queda disponible");
  r = await st(R(1, 33)); ok(r.cur === "u39" && r.n === 33, "todo terminado: continúa en la ampliación de B2");
  const lv = await p.evaluate(() => LEVELS.map(l => [l, UNITS.filter(u => u.lvl === l).length, DATA.grammar.filter(t => t.lvl === l).length, DATA.dialogs.filter(t => t.lvl === l).length, STORIES.filter(t => t.lvl === l).length, ORAL.topics.filter(t => t.lvl === l).length].join(" "))); console.log("nivel · paradas · temas · conversaciones · historias · escuchas\n" + lv.join("\n"));
  const plc = await p.evaluate(() => { const o = []; const inc = new Set(PLC.map(x => UNITS[x.u].lvl)); return [PLC.length, [...inc].join()]; }); ok(plc[1] === "A1,A2,B1,B2,C1", "el test de nivel llega al C1 con " + plc[0] + " preguntas como máximo");
  const art = await p.evaluate(() => UNITS.filter(u => !STOP_ART[u.src.deck]).map(u => u.src.deck)); ok(!art.length, "todas las paradas tienen dibujo " + art); await b.close(); process.exit(bad ? 1 : 0); })();
