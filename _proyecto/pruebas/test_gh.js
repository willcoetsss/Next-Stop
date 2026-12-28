// Pruebas del guardado en GitHub (gist) con la API simulada y compartida entre «dispositivos». Uso: node test_gh.js
const { chromium } = require("playwright"); const path = require("path");
const URL = "file://" + path.join(__dirname, "../../index.html"), TOKEN = "ghp_" + "a".repeat(36), KEY = "next-stop-v1";
const gists = new Map(); let seq = 0, down = false;
const res = []; let sec = ""; const title = t => { sec = t; res.push("\n" + t); }; const ok = (c, m) => { res.push((c ? "  ✔ " : "  ✘ ") + m); if (!c) process.exitCode = 1; };
// Un gist del italiano ya existe en la cuenta: no se puede tocar
gists.set("gITA", {id: "gITA", description: "Prossima Fermata · progreso", file: "prossima-fermata.json", versions: [{sha: "v0", at: new Date().toISOString(), content: "{\"italiano\":1}"}]});
function api(route) {
  const req = route.request(), u = new globalThis.URL(req.url()), p = u.pathname, m = req.method();
  const send = (status, body) => route.fulfill({status, contentType: "application/json", body: body === undefined ? "" : JSON.stringify(body)});
  if (down) return route.abort("internetdisconnected");
  if ((req.headers().authorization || "") !== "Bearer " + TOKEN) return send(401, {message: "Bad credentials"});
  const view = g => ({id: g.id, description: g.description, files: {[g.file]: {content: g.versions.at(-1).content, truncated: false}}});
  if (p === "/user") return send(200, {login: "willcoetsss"});
  if (p === "/gists" && m === "GET") return send(200, [...gists.values()].map(view));
  if (p === "/gists" && m === "POST") { const b = JSON.parse(req.postData()), f = Object.keys(b.files)[0], id = "g" + (++seq); gists.set(id, {id, pub: b.public, description: b.description, file: f, versions: [{sha: "v" + (++seq), at: new Date().toISOString(), content: b.files[f].content}]}); return send(201, view(gists.get(id))); }
  let mm = p.match(/^\/gists\/(\w+)$/);
  if (mm) { const g = gists.get(mm[1]); if (!g) return send(404, {}); if (m === "PATCH") { const b = JSON.parse(req.postData()); g.versions.push({sha: "v" + (++seq), at: new Date().toISOString(), content: b.files[g.file].content}); } return send(200, view(g)); }
  mm = p.match(/^\/gists\/(\w+)\/commits$/); if (mm) return send(200, gists.get(mm[1]).versions.slice().reverse().map(v => ({version: v.sha, committed_at: v.at})));
  mm = p.match(/^\/gists\/(\w+)\/(\w+)$/); if (mm) { const g = gists.get(mm[1]), v = g.versions.find(x => x.sha === mm[2]); return send(200, {id: g.id, files: {[g.file]: {content: v.content, truncated: false}}}); }
  return send(404, {});
}
const mine = () => [...gists.values()].filter(g => g.file === "next-stop.json"), cloud = () => mine()[0] ? JSON.parse(mine()[0].versions.at(-1).content).state : null;
const doneN = s => Object.values((s || {}).units || {}).filter(u => u && u.done).length;
const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (fn, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await wait(150); } return false; };
const devs = [];
async function device(browser, name) {
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}}), errs = []; await ctx.route("https://api.github.com/**", api); await ctx.route(/fonts\./, r => r.abort());
  const open = async () => { const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); await p.goto(URL); await p.waitForTimeout(400); return p; };
  const d = {ctx, open, errs, name}; devs.push(d); return d;
}
const work = (p, unit, keys, xp) => p.evaluate(([unit, keys, xp]) => { S.onboarded = true; completeUnit(UNITS.find(x => x.id === unit), 0); keys.forEach(k => grade(k, 2)); addXP(xp); save(); }, [unit, keys, xp]);
const connect = async (p, tok) => { await p.evaluate(() => A.ghOpen()); await p.waitForTimeout(250); await p.fill("#gh-tok", tok); await p.click('[data-a="ghConnect"]'); await p.waitForTimeout(1000); };
const info = p => p.evaluate(() => syncInfo().t), done = p => p.evaluate(() => Object.values(S.units).filter(u => u.done).length);
(async () => {
  const browser = await chromium.launch();
  title("1. Token incorrecto"); const PC = await device(browser, "ordenador"); let pc = await PC.open();
  ok(/solo aquí/.test(await info(pc)), "Sin conectar, el indicador lo dice: «" + await info(pc) + "»");
  await work(pc, "u1", ["w:1", "w:2"], 30); await connect(pc, "ghp_" + "b".repeat(36));
  ok(await pc.evaluate(() => SYNC.mode === "local" && !localStorage.getItem("ns-gh-token")), "No conecta, no guarda el token malo y avisa");
  ok(await done(pc) === 1, "Lo hecho sigue en el dispositivo"); await pc.evaluate(() => closeSheet());
  title("2. Primera conexión"); await connect(pc, TOKEN);
  ok(await until(() => doneN(cloud()) === 1), "Crea el gist y sube lo que ya había"); ok(mine()[0].pub === false && mine()[0].description === "Next Stop · progreso", "El gist es secreto y se llama «Next Stop · progreso»");
  ok(gists.get("gITA").versions.length === 1, "El gist del italiano no se toca"); ok(/^Guardado en tu GitHub · /.test(await info(pc)), "Indicador: «" + await info(pc) + "»");
  title("3. Se guarda con cada respuesta"); await pc.evaluate(() => startSession("x", [Q.mc("w:5", "it-es"), Q.mc("w:6", "it-es"), Q.mc("w:7", "it-es")], {}));
  await pc.evaluate(() => A.mcPick({dataset: {v: SES.qs[0].opts.indexOf("w:5")}})); ok(await until(() => cloud().srs["w:5"], 9000), "Una sola respuesta, con el ejercicio a medias, ya está en GitHub");
  title("4. Cerrar a mitad de un ejercicio"); await pc.evaluate(() => { A.next(); A.mcPick({dataset: {v: SES.qs[1].opts.indexOf("w:6")}}); }); await pc.close(); await wait(200); pc = await PC.open();
  ok(await pc.evaluate(() => !!S.srs["w:6"]), "Al volver a abrir, la última respuesta está"); ok(await until(() => cloud().srs["w:6"]), "Y se sube a GitHub sola");
  title("5. Pasar la app a segundo plano"); await pc.evaluate(() => { grade("w:8", 2); save(); Object.defineProperty(document, "visibilityState", {value: "hidden", configurable: true}); document.dispatchEvent(new Event("visibilitychange")); }); ok(await until(() => cloud().srs["w:8"], 1500), "Sube en el acto, sin esperar"); await pc.reload(); await wait(500);
  title("6. Dispositivo nuevo con progreso propio"); const M = await device(browser, "móvil"); let mo = await M.open(); await work(mo, "u2", ["w:9"], 15); const x0 = cloud().xp; await connect(mo, TOKEN);
  ok(await until(async () => await done(mo) === 2), "El móvil recibe lo del ordenador y conserva lo suyo (2 paradas)"); ok(await until(() => doneN(cloud()) === 2 && cloud().xp === x0 + 15), `En GitHub queda la suma exacta: ${cloud().xp} XP = ${x0} + 15`); ok(mine().length === 1, "Los dos usan el mismo gist");
  title("7. Dos dispositivos que se alternan"); let good = true;
  for (let i = 3; i <= 8; i++) { const p = i % 2 ? pc : mo; await p.evaluate(() => ghSync()); await wait(250); await work(p, "u" + i, ["w:" + (20 + i)], 10); good = good && await until(() => doneN(cloud()) === i); }
  ok(good, "Seis cambios alternos: ninguno se pierde (8 paradas)"); await Promise.all([pc, mo].map(p => p.evaluate(() => ghSync()))); ok(await until(async () => await done(pc) === 8 && await done(mo) === 8), "Los dos acaban iguales");
  await Promise.all([work(pc, "u9", ["w:40"], 7), work(mo, "u10", ["w:41"], 9)]); ok(await until(async () => { await pc.evaluate(() => ghSync()); await mo.evaluate(() => ghSync()); return doneN(cloud()) === 10; }), "Estudiando a la vez en los dos, se suman (10 paradas)");
  title("8. Sin conexión"); down = true; await M.ctx.setOffline(true); await work(mo, "u11", ["w:50"], 10); await wait(3200);
  ok(/Sin conexión/.test(await info(mo)), "Lo dice: «" + await info(mo) + "»"); ok(await mo.evaluate(k => JSON.parse(localStorage.getItem(k)).units.u11.done === 1, KEY), "Queda guardado en el móvil"); down = false; await M.ctx.setOffline(false); ok(await until(() => doneN(cloud()) === 11, 20000), "Al volver la conexión se sube solo");
  title("9. Datos del navegador borrados"); await mo.evaluate(() => localStorage.clear()); await mo.close(); mo = await M.open(); ok(await done(mo) === 0, "La app arranca vacía"); await wait(1500); ok(doneN(cloud()) === 11, "Vacía no borra nada en GitHub"); await connect(mo, TOKEN); ok(await until(async () => await done(mo) === 11), "Al volver a poner el token recupera las 11 paradas"); ok(doneN(cloud()) === 11, "GitHub sigue entero");
  title("10. Restaurar una versión"); await mo.evaluate(() => openSettings()); await wait(700); ok(await mo.evaluate(() => (GH.hist || []).length >= 1), "Ajustes muestra el historial de versiones");
  const v = mine()[0].versions.find(x => doneN(JSON.parse(x.content).state) === 2); const nv = mine()[0].versions.length; await mo.evaluate(sha => { closeSheet(); return A.ghRestore({dataset: {v: sha, armed: "1"}, style: {}, set textContent(x) {}, set disabled(x) {}}); }, v.sha);
  ok(await until(() => doneN(cloud()) === 2 && cloud().epoch > 0), "GitHub vuelve a ese punto (2 paradas)"); ok(mine()[0].versions.length > nv, "La versión anterior a restaurar sigue en el historial"); ok(await until(async () => { await pc.evaluate(() => ghSync()); return await done(pc) === 2; }), "El otro dispositivo pasa también a la versión restaurada");
  title("11. Dos pestañas y subidas de más"); const t2 = await PC.open(); await wait(500); await work(t2, "u3", ["w:60"], 5); ok(await until(async () => await pc.evaluate(() => !!S.srs["w:60"])), "Dos pestañas del mismo navegador no se pisan"); await until(() => doneN(cloud()) === 3); await wait(3000); const n = mine()[0].versions.length; await pc.evaluate(() => ghSync()); await wait(600); ok(mine()[0].versions.length === n, "Sin cambios, no crea versiones nuevas");
  title("12. Otra persona sin GitHub"); const O = await device(browser, "otra persona"); const o = await O.open(); ok(await done(o) === 0 && doneN(cloud()) === 3, "Empieza de cero y su progreso no se mezcla con el tuyo");
  title("Errores de JavaScript"); for (const d of devs) ok(!d.errs.length, d.name + ": " + (d.errs.join(" | ") || "ninguno"));
  console.log(res.join("\n")); await browser.close();
})().catch(e => { console.log(res.join("\n")); console.error(e); process.exit(1); });
