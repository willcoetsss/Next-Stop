// Recorre todas las pantallas y tipos de ejercicio en móvil y escritorio, claro y oscuro. Uso: node humo.js [carpeta de capturas]
const { chromium } = require("playwright"); const path = require("path"), http = require("http"), fs = require("fs");
const ROOT = path.join(__dirname, "../.."), OUT = process.argv[2] || "/tmp/capturas"; fs.mkdirSync(OUT, {recursive: true});
const T = {html: "text/html", js: "text/javascript", mp3: "audio/mpeg", svg: "image/svg+xml", png: "image/png", webmanifest: "application/manifest+json"};
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, {"Content-Type": T[f.split(".").pop()] || "text/plain"}); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const URL = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch({args: ["--autoplay-policy=no-user-gesture-required"]}); let bad = 0; const ok = (c, m) => { console.log((c ? "✔ " : "✘ ") + m); if (!c) bad++; };
  for (const [name, w, h, scheme] of [["movil-claro", 390, 844, "light"], ["movil-oscuro", 390, 844, "dark"], ["escritorio-claro", 1280, 860, "light"], ["escritorio-oscuro", 1280, 860, "dark"]]) {
    const ctx = await b.newContext({viewport: {width: w, height: h}, colorScheme: scheme, serviceWorkers: "block"}); const p = await ctx.newPage(); const errs = [];
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/fonts\.g|ERR_CERT|ERR_TUNNEL|net::ERR/.test(m.text()) && errs.push(m.text()));
    await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await p.goto(URL); await p.waitForTimeout(300);
    const over = [], shot = async n => { await p.waitForTimeout(250); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) over.push(n + "+" + o); if (name.startsWith("movil") || ["hoy", "ruta"].includes(n)) await p.screenshot({path: `${OUT}/${name}-${n}.png`}); };
    await shot("inicio"); await p.click('[data-a="onboard"][data-v="A1"]'); await shot("hoy");
    const go = async (n, js) => { await p.evaluate(js); if (n === "ruta" || n === "ruta-linea") await p.waitForTimeout(900); await shot(n); };
    await go("ruta", 'tab("route")'); await go("ruta-linea", 'A.mapSel({dataset:{v:"r1"}})'); await go("ciudad", "citySheet(UNITS[0])"); await go("parada", 'closeSheet(), go("unit",{id:"u1"})');
    for (const [n, js] of [["historias", 'tab("read")'], ["historia", 'A.story({dataset:{v:STORIES[0].id}})'], ["palabra", 'document.querySelectorAll(".sent .w")[3].click()'], ["mazos", 'closeSheet(), tab("vocab")'], ["mil", 'A.vseg({dataset:{v:"k1000"}})'], ["bloque", 'go("block",{id:0})'], ["mis", 'tab("vocab"), A.vseg({dataset:{v:"mine"}})'], ["mazo", 'go("deck",{id:"cafe"})'], ["practicar", 'tab("practice")'], ["gramatica", 'go("grammar")'], ["tema", 'go("topic",{id:DATA.grammar[0].id})'], ["verbos", 'go("verbs")'], ["escucha", 'go("listen")'], ["cultura", 'go("culture")'], ["pron", 'go("pron")'], ["pron-tema", 'go("pronT",{id:"th"})'], ["leer", 'go("readAloud")'], ["claude", 'go("claude")'], ["nivel", 'go("plcIntro")'], ["hablar", 'tab("talk")'], ["dialogo", 'openDialog(DATA.dialogs[0].id)'], ["podcasts", 'go("oral")'], ["podcast", 'A.oralOpen({dataset:{v:ORAL.topics[0].id}})'], ["estadisticas", 'go("stats")'], ["ajustes", "openSettings()"]]) await go(n, js + ";0");
    await p.evaluate("closeSheet();tab('today')");
    if (name === "movil-claro") {
      // cada tipo de ejercicio: respuesta buena y «no lo sé»
      const kinds = await p.evaluate(() => { const g = t => { for (const x of DATA.grammar) { const i = x.ex.findIndex(e => e.t === t); if (i >= 0) return [x.id, i]; } }; window.KQ = {
        learn: Q.learn("w:3"), mc1: Q.mc("w:3", "it-es"), mc2: Q.mc("c:cafe:2", "es-it"), type: Q.type("c:cafe:2"), flip: Q.flip("w:3"), gap: Q.g(...g("gap")), gmc: Q.g(...g("mc")), table: Q.g(...g("table")), order: Q.g(...g("order")), tr: Q.g(...g("tr")),
        conj: conjQs({t: ["past"], g: ["irr"], n: 1})[0], dict: listenQs("dict", "A1", 1)[0], hear: listenQs("hear", "A1", 1)[0], pair: pairQ(DATA.pron[0], DATA.pron[0].pairs[0]), prq: ruleQ(DATA.pron[0], DATA.pron[0].quiz[0]) }; return Object.keys(KQ); });
      for (const k of kinds) { const r = await p.evaluate(k => { startSession("prueba", [KQ[k]], {requeue: false}); const q = SES.qs[0], h1 = $("#main").innerHTML.length; let ok = null;
          if (k === "learn") { A.next(); return VIEW.name === "result"; }
          if (k === "flip") { A.flipShow(); A.flipGrade({dataset: {v: 2}}); return VIEW.name === "result"; }
          if (k.startsWith("mc")) A.mcPick({dataset: {v: q.opts.indexOf(q.key)}}); else if (k === "gmc") A.gmcPick({dataset: {v: q.ex.a}});
          else if (k === "gap" || k === "table") { const a = k === "gap" ? q.ex.a : q.ex.rows.flatMap(r => r.c); document.querySelectorAll("[data-gap]").forEach((x, i) => x.value = a[i][0]); A.check(); }
          else if (k === "order") { const w = q.ex.a.split(" "); const used = []; w.forEach(x => { const i = SES.state.toks.findIndex((t, j) => t.w === x && !used.includes(j)); used.push(i); A.tokIn({dataset: {v: i}}); }); A.check(); }
          else if (["tr", "type", "conj", "dict"].includes(k)) { $("#tin").value = k === "tr" ? q.ex.a[0] : k === "type" ? item(q.key).it.split(" / ")[0] : k === "conj" ? q.ans[0] : q.s[0]; A.check(); }
          else pickAnswer(k === "hear" ? q.opts.indexOf(q.s) : k === "pair" ? q.p.findIndex(x => x[0] === q.say) : q.a);
          return SES.state.ok >= .999 && !!$(".fb.ok"); }, k); ok(r, "ejercicio «" + k + "» acierto"); await shot("ej-" + k); await p.evaluate("SES=null;STACK.length=0;VIEW={name:'today'};render()"); }
      // todas las soluciones de todos los ejercicios se aceptan a sí mismas
      const rep = await p.evaluate(() => { const out = []; for (const t of DATA.grammar) t.ex.forEach((e, i) => { const chk = (x, a) => compare(x, a) === "ok"; if (e.t === "gap") e.a.forEach(a => a.forEach(x => chk(x, a) || out.push(t.id + i))); if (e.t === "tr") e.a.forEach(x => chk(x, e.a) || out.push(t.id + i)); if (e.t === "order" && !e.a.split(" ").every(Boolean)) out.push(t.id + i); }); return out; }); ok(!rep.length, "todas las soluciones de gramática se aceptan " + rep.join(","));
      const cmp = await p.evaluate(() => [compare("I am hungry", ["I'm hungry"]), compare("He live here", ["He lives here."], {lenient: true}), compare("She lives in Londn", ["She lives in London"], {lenient: true}), compare("I dont know", ["I don't know"], {lenient: true}), compare("I have ate it", ["I have eaten it"], {lenient: true})]); ok(cmp.join() === "ok,no,close,close,no", "corrector: contracciones, erratas y errores de verdad → " + cmp.join());
      const lk = await p.evaluate(() => ["went", "children", "stopped", "I'm", "making", "happier", "couldn't", "trains"].map(w => w + ": " + lookup(w))); console.log("  diccionario · " + lk.join(" | "));
      const all = await p.evaluate(() => { const miss = {}; let n = 0; STORIES.forEach(s => { READ = {id: s.id, gl: s.g}; s.s.forEach(([t]) => t.split(/\s+/).forEach(w => { w = w.replace(/[.,!?;:"()]/g, "").replace(/^'+|'+$/g, ""); if (!w) return; n++; if (!lookup(w)) miss[w] = 1; })); }); return [n, Object.keys(miss)]; }); console.log(`  palabras de historias sin traducción: ${all[1].length} distintas de ${all[0]} · ${all[1].slice(0, 60).join(" ")}`);
      // examen completo de una parada y desbloqueo de la siguiente
      const ex = await p.evaluate(() => { S = fresh(); S.onboarded = true; const u = UNITS[0]; ["vocab", "theory", "practice", "talk"].forEach(k => markStep(u, k)); const locked = !unitUnlocked(UNITS[1]); startUnitStep(u, "exam"); while (SES) { SES.state = {}; finishQ(1, "", ""); nextQ(); } return [locked, unitDone(u), unitUnlocked(UNITS[1]), VIEW.name]; }); ok(ex.join() === "true,true,true,result", "aprobar el examen desbloquea la parada siguiente"); await shot("llegada"); await p.evaluate("A.resultDone()"); await p.waitForTimeout(1500); await shot("mapa-tras-examen");
      // diálogos: recorrer uno entero
      const dl = await p.evaluate(() => DATA.dialogs.map(d => { openDialog(d.id); let n = 0; while (!D.done && n++ < 20) { const o = D.d.nodes[D.nid].o; chooseOption(o.findIndex(x => x.next)); } const r = D.done; D = null; STACK.length = 0; VIEW = {name: "today"}; return r; })); ok(dl.every(Boolean), `los ${dl.length} diálogos llegan al final`);
      const geo = await p.evaluate(() => { startGeoQuiz(); const r = SES && SES.qs.length; return r; }); ok(geo >= 4, "quiz de geografía: " + geo + " preguntas"); await shot("ej-geo"); await p.evaluate("SES=null;startPlacement()"); await shot("ej-nivel"); await p.evaluate("SES=null;tab('today')");
    }
    ok(!errs.length, `${name}: sin errores en la consola ${[...new Set(errs)].slice(0, 4).join(" | ")}`); ok(!over.length, `${name}: nada se sale por los lados ${over.join(" ")}`); await ctx.close();
  }
  await b.close(); srv.close(); console.log(bad ? `\n${bad} FALLOS` : "\nTODO BIEN"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
