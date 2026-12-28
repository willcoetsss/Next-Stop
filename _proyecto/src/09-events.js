/* ---------- Eventos ---------- */
let LOOK = null;
const A = {
  pronRec: () => pronRec(),
  pronNext: () => { pronNext(); render(); },
  // Fase 2
  go: el => go(el.dataset.v, el.dataset.id ? {id:el.dataset.id} : {}),
  vtog: el => { const p = Object.assign({}, vprefs()); const k = el.dataset.k, v = el.dataset.v; const arr = p[k].slice(); const i = arr.indexOf(v);
    if (i >= 0) { if (arr.length > 1) arr.splice(i, 1); } else arr.push(v); p[k] = arr; S.vpref = p; save(); render(); },
  vstart: () => { const p = Object.assign({}, vprefs(), {n:+$("#v-n").value}); S.vpref = p; save();
    startSession("Verbos", conjQs(p), {color:"var(--m5)", onDone: pct => ({msg:`${Math.round(pct * 100)} % de aciertos. Mira en el entrenador qué formas fallas más.`})}); },
  lset: el => { S.settings[el.dataset.k] = el.dataset.k === "listenRate" ? +el.dataset.v : el.dataset.v; save(); render(); },
  lstart: el => { if (!hasTTS()) return toast("Este navegador no puede leer en inglés");
    const m = el.dataset.v; const lvl = S.settings.listenLvl || (currentUnit() || {}).lvl || "A2";
    startSession({dict:"Dictado", hear:"¿Qué has oído?"}[m] + " · " + lvl, listenQs(m, lvl, m === "dict" ? 8 : 10), {color:"var(--m3)"}); },
  sayQ: el => say(el.dataset.t, el.dataset.slow ? .6 : (S.settings.listenRate || S.settings.rate)),
  hearPick: el => pickAnswer(+el.dataset.v), pairPick: el => pickAnswer(+el.dataset.v), prqPick: el => pickAnswer(+el.dataset.v), plcPick: el => pickAnswer(+el.dataset.v), sqPick: el => pickAnswer(+el.dataset.v),
  story: el => { READ = null; if (!S.storie[el.dataset.v]) { S.storie[el.dataset.v] = {}; save(); } go("story", {id:el.dataset.v}); },
  storyEs: () => { READ.showEs = !READ.showEs; render(); },
  storyPlay: () => { if (READ.playing >= 0) { READ.tok++; READ.playing = -1; stopSay(); render(); } else { READ.playing = 0; render(); playStory(0); } },
  sayS: el => { if (READ) { READ.tok = (READ.tok || 0) + 1; READ.playing = -1; } const s = STORIES.find(x => x.id === READ.id); say(s.s[+el.dataset.v][0]);
    document.querySelectorAll(".sent.on").forEach(e => e.classList.remove("on")); const n = $("#sent-" + el.dataset.v); if (n) n.classList.add("on"); },
  storyQuiz: el => { const s = STORIES.find(x => x.id === el.dataset.v); stopSay(); if (READ) READ.tok = (READ.tok || 0) + 1;
    const qs = s.q.map(q => { const order = shuffle(q.o.map((_, j) => j)); return {type:"sq", stat:"story", title:s.title, q:q.q, o:order.map(j => q.o[j]), a:order.indexOf(q.a)}; });
    startSession("Comprensión · " + s.title, qs, {requeue:false, color:LV[s.lvl].c, onDone: pct => { const r = S.storie[s.id] || (S.storie[s.id] = {}); const first = r.best == null; r.best = Math.max(r.best || 0, pct); if (first) addXP(10);
      return {headline: pct >= .99 ? "You got it all!" : pct >= .6 ? "Good!" : "Read it again", msg: pct >= .99 ? "Has entendido el relato entero." : "Vuelve a leerlo con la traducción y escucha las frases que no entendiste."}; }}); },
  plcIntro: () => go("plcIntro"),
  plcStart: () => startPlacement(),
  placeGo: el => { const p = +el.dataset.v; UNITS.slice(0, p).forEach(u => { if (!unitDone(u)) completeUnit(u, 0); }); S.onboarded = true; save(); STACK.length = 0; VIEW = {name:"route"}; NAV = "fade"; render(); toast(`Empiezas en ${UNITS[p].name}`); },
  tab: el => { if (el.dataset.v === "route") { MAPSEL = currentUnit().route.id; MAPVB = null; } tab(el.dataset.v); },
  mapSel: el => { MAPSEL = el.dataset.v || null; render(); },
  mapCity: el => citySheet(UNITS.find(x => x.id === el.dataset.v)),
  geoQuiz: startGeoQuiz,
  geoPick: el => pickAnswer(+el.dataset.v),
  back: () => { if (VIEW.name === "dialog") D = null; if (VIEW.name === "story" && READ) { READ.tok = (READ.tok || 0) + 1; stopSay(); } back(); },
  say: el => say(el.dataset.t),
  settings: openSettings,
  closeSheet,
  onboard: el => {
    S.settings.name = ($("#ob-name").value || "").trim().slice(0, 30); 
    const lvl = el.dataset.v;
    if (lvl !== "A1") { const stop = LEVELS.indexOf(lvl); UNITS.filter(u => LEVELS.indexOf(u.lvl) < stop).forEach(u => completeUnit(u, 0)); }
    S.onboarded = true; save(); render(); toast(lvl === "A1" ? "¡Buen viaje! Primera parada: Londres" : `Te subes al tren en ${cityOf(currentUnit()).n}`);
  },
  stats: () => go("stats"),
  onboardTest: () => { S.settings.name = ($("#ob-name").value || "").trim().slice(0, 30); S.onboarded = true; save(); go("plcIntro"); },
  hday: el => toast(el.dataset.v),
  review: startReview,
  errors: startErrors,
  unit: el => { closeSheet(); go("unit", {id:el.dataset.v}); },
  ustep: el => { const u = UNITS.find(x => x.id === el.dataset.v); startUnitStep(u, el.dataset.k); },
  theoryDone: el => { const u = UNITS.find(x => x.id === el.dataset.v); markStep(u, "theory"); VIEW = STACK.pop() || {name:"unit", id:u.id}; startGrammar(u.tid, false, u); },
  vseg: el => { VIEW = {name:"vocab", seg:el.dataset.v}; render(); },
  deck: el => go("deck", {id:el.dataset.v}),
  block: el => go("block", {id:el.dataset.v}),
  study: el => startStudy(el.dataset.kind, el.dataset.v, el.dataset.m),
  addCustom: () => { const it = $("#cu-it").value.trim(), es = $("#cu-es").value.trim(); if (!it || !es) return toast("Escribe la palabra y su traducción"); pushCustom({it, es}); save(); render(); toast("Tarjeta añadida"); },
  delCustom: el => {
    const id = el.dataset.v; const c = S.custom.find(x => String(x.id) === id); if (!c) return;
    S.customDel = Object.assign({}, S.customDel, {[id]: Date.now()}); S.custom = S.custom.filter(x => x !== c); delete S.srs["u:" + id]; save(); render();
  },
  topic: el => go("topic", {id:el.dataset.v}),
  gpractice: el => startGrammar(el.dataset.v, false),
  gtest: el => startGrammar(el.dataset.v, true),
  dialog: el => { if (VIEW.name === "dialog") STACK.length && (VIEW = STACK.pop()); openDialog(el.dataset.v, D && D.d.id === el.dataset.v ? D.unitId : null); },
  opt: el => chooseOption(+el.dataset.v),
  own: ownAnswer,
  toggleEs: () => { D.showEs = !D.showEs; render(); },
  dlgAddVocab: () => { let n = 0; D.d.vocab.concat(D.d.frasi).forEach(([it, es]) => { if (!S.custom.some(c => c.it === it)) { pushCustom({it, es}); n++; } }); save(); toast(n ? `${n} tarjetas añadidas a «Mis tarjetas»` : "Ya estaban en tus tarjetas"); },
  lookup: el => {
    const w = el.dataset.w.replace(/&#39;/g, "'").replace(/[.,!?;:«»"()]/g, "").replace(/^'+|'+$/g, ""); const tr = lookup(w);
    const story = READ && VIEW.name === "story" ? STORIES.find(x => x.id === READ.id) : null;
    const sent = story && el.dataset.s != null ? story.s[+el.dataset.s] : null;
    LOOK = {w, ex:sent ? sent[0] : "", exEs:sent ? sent[1] : ""};
    const has = S.custom.some(c => norm(c.it) === norm(w));
    sheet(`<div class="between"><div class="row">${speakBtn(w, "icon-btn")}<h2 class="it" style="font-family:var(--f-it);font-stretch:100%">${esc(w)}</h2></div><button class="icon-btn" data-a="closeSheet" aria-label="Cerrar">${IC.close}</button></div>
      ${tr ? `<p style="font-size:1.15rem">${esc(tr)}</p>` : `<p class="muted">${/^[A-Z]/.test(w) ? "Parece un nombre propio." : "No está en el diccionario de la app."}</p>`}
      ${sent ? `<p class="small muted it">«${esc(sent[0])}»</p>` : ""}
      ${has ? `<p class="chip ok" style="align-self:flex-start">Ya está en tus tarjetas</p>` : tr ? `<button class="btn primary" data-a="addLookup" data-quick="1">${IC.plus} Añadir a mis tarjetas</button>
        <details><summary class="small muted">Cambiar la traducción</summary><div class="field" style="margin-top:8px"><input id="lk-es" value="${esc(tr)}" aria-label="Traducción"></div></details>`
      : `<div class="field"><label for="lk-es">Traducción para tu tarjeta</label><input id="lk-es" value="" placeholder="Escribe la traducción"></div>
        <button class="btn primary" data-a="addLookup">Añadir a mis tarjetas</button>`}`);
    say(w);
  },
  addLookup: () => {
    const es = (($("#lk-es") || {}).value || "").trim(); if (!es || !LOOK) return toast("Añade una traducción");
    const c = {it:LOOK.w, es}; if (LOOK.ex) { c.ex = LOOK.ex; c.exEs = LOOK.exEs; }
    pushCustom(c); save(); closeSheet(); toast("Añadida a «Mis tarjetas»");
  },
  // sesión
  next: () => { if (SES) nextQ(); },
  check: () => checkCurrent(false),
  skip: () => checkCurrent(true),
  quit: () => { SES.quitArm = !SES.quitArm; render(); },
  quitYes: () => { const s = SES; for (const [gk, arr] of Object.entries(s.gk)) { if (S.srs[gk]) grade(gk, arr.reduce((a, b) => a + b, 0) / arr.length >= .7 ? 2 : 0); } if (s.xp) addXP(s.xp); save(); SES = null; back(); },
  mcPick: el => { const q = SES.qs[SES.i]; const i = +el.dataset.v; SES.state = {pick:i}; finishQ(q.opts[i] === q.key ? 1 : 0, esc(q.dir === "it-es" ? item(q.key).es : item(q.key).it), ""); },
  gmcPick: el => { const e = SES.qs[SES.i].ex; const i = +el.dataset.v; SES.state = {pick:i}; finishQ(i === e.a ? 1 : 0, esc(e.o[e.a]), e.x); },
  tokIn: el => { const st = SES.state || (SES.state = {}); st.sel.push(+el.dataset.v); render(); },
  tokOut: el => { SES.state.sel.splice(+el.dataset.v, 1); render(); },
  flipShow: () => { SES.state = {shown:true}; render(); },
  flipGrade: el => { const q = SES.qs[SES.i]; const g = +el.dataset.v; grade(q.key, g); if (!q.retry) logStat("flip", g >= 2 ? 1 : 0); if (g === 0) { SES.qs.push({type:"flip", key:q.key, retry:true}); } SES.xp += 1; save(); nextQ(); },
  resultDone: () => { const v = VIEW; VIEW = STACK.pop() || {name:"today"}; if (v.extra && v.extra.cta === "Ver el mapa") { STACK.length = 0; VIEW = {name:"route"}; MAPVB = null; } NAV = "back"; render(); window.scrollTo(0, 0); },
  // ajustes
  saveSettings: () => {
    const s = S.settings; s.name = $("#st-name").value.trim().slice(0, 30); s.newPerDay = +$("#st-new").value; s.goal = +$("#st-goal").value;
    s.rate = +$("#st-rate").value; s.autoSpeak = $("#st-auto").checked; s.unlockAll = $("#st-unlock").checked;
    s.sound = $("#st-sound").checked; s.textSize = +$("#st-size").value; s.theme = $("#st-theme").value;
    applyPrefs(); save(); closeSheet(); render(); toast("Ajustes guardados");
  },
  exportState: async () => {
    const t = JSON.stringify(S);
    try { await navigator.clipboard.writeText(t); toast("Progreso copiado. Pégalo en el otro dispositivo: Ajustes → Pegar progreso"); }
    catch { if (!$("#imp")) openSettings(); $("#imp").hidden = false; const ta = $("#imp-t"); ta.value = t; ta.focus(); ta.select(); toast("Selecciona el texto y cópialo"); }
  },
  importOpen: () => { $("#imp").hidden = false; $("#imp-t").focus(); },
  importDo: () => {
    let s; try { s = JSON.parse($("#imp-t").value); } catch { s = null; }
    if (!s || typeof s !== "object" || !s.srs) return toast("Ese texto no es un progreso válido");
    const imp = migrate(s); imp.epoch = +S.epoch || 0; S = mergeState(S, imp); applyPrefs(); save(); closeSheet(); render(); toast("Progreso sumado al que ya tenías");
  },
  resetArm: el => { if (el.dataset.armed) { S = fresh(); S.epoch = Date.now(); save(); closeSheet(); tab("today"); toast("Progreso borrado"); } else { el.dataset.armed = "1"; el.textContent = "Toca otra vez para confirmar"; el.style.color = "var(--bad)"; } },
  audioAll: async el => {
    if (A.dl) { A.dl = 0; return; } A.dl = 1; el.textContent = "Preparando…";
    const set = t => { const b = $('[data-a="audioAll"]'); if (b) b.textContent = t; };
    try {
      const {mb, f} = await (await fetch("audio/lista.json", {cache: "no-cache"})).json(); const c = await caches.open("ns-audio-1");
      const have = new Set((await c.keys()).map(r => r.url.split("/").pop())); const todo = f.filter(x => !have.has(x + ".mp3")); let n = f.length - todo.length, bad = 0;
      const worker = async () => { while (A.dl && todo.length) { const u = new URL(`audio/${todo.pop()}.mp3`, location.href).href; try { const r = await fetch(u); if (r.ok) await c.put(u, r); else bad++; } catch { bad++; if (bad > 20) A.dl = 0; } if (++n % 20 === 0) set(`${Math.round(n / f.length * 100)} % de ${mb} MB · toca para parar`); } };
      await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
      set(todo.length || bad ? "Descarga a medias: toca para seguir" : "Todo el audio está descargado");
    } catch { set("No se pudo descargar. Toca para reintentar"); }
    A.dl = 0; },
  addList: () => { let n = 0; for (const l of $("#cu-list").value.split("\n")) { const [it, es, ex, exEs] = l.split("|").map(x => x.trim().replace(/^[-*\d.]+\s+/, "")); if (it && es && !/^[-: ]+$/.test(es) && !S.custom.some(c => norm(c.it) === norm(it))) { pushCustom({it, es, ex:ex || "", exEs:exEs || ""}); n++; } } if (n) save(); render(); toast(n ? `${n} tarjetas añadidas` : "No he encontrado líneas con el formato inglés | español"); },
};
document.addEventListener("click", e => {
  const el = e.target.closest("[data-a]"); if (!el) return;
  if (el.classList.contains("scrim") && e.target !== el) return;
  const fn = A[el.dataset.a]; if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener("keydown", e => {
  if (e.key !== "Enter" || e.shiftKey) return;
  const t = e.target;
  if (t.dataset && t.dataset.enter) { e.preventDefault(); const fn = A[t.dataset.enter] || (t.dataset.enter === "check" ? A.check : null); fn && fn(t); return; }
  if (VIEW.name === "session" && SES && SES.state && SES.state.done) { e.preventDefault(); nextQ(); }
  if (VIEW.name === "session" && SES && t.tagName === "TEXTAREA") { e.preventDefault(); A.check(); }
});
document.addEventListener("input", e => {
  if (e.target.id === "wsearch") { VIEW.q = e.target.value; const pos = e.target.selectionStart; render(); const s = $("#wsearch"); s.focus(); try { s.setSelectionRange(pos, pos); } catch {} }
});
