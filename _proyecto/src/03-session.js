/* ---------- Motor de sesiones ---------- */
let SES = null;
function startSession(title, qs, {onDone, color = "var(--ink)", requeue = true, kind = "free"} = {}) {
  if (!qs.length) { toast("No hay nada que practicar aquí todavía"); return; }
  SES = {title, qs, i:0, pts:0, max:0, state:null, onDone, color, requeue, kind, wrong:[], gk:{}, quitArm:false, xp:0};
  STACK.push(VIEW); VIEW = {name:"session"}; NAV = "fwd"; render(); window.scrollTo(0, 0);
}
const aiDeckKeys = id => { const d = S.aiDecks.find(x => x.id === id); return d ? d.cards.map((_, i) => `a:${id}:${i}`) : []; };
function vocabPool(key) {
  if (key.startsWith("c:")) return deckKeys(key.split(":")[1]);
  if (key.startsWith("a:")) { const ks = aiDeckKeys(key.split(":")[1]); return ks.length >= 4 ? ks : ks.concat(wordKeys(0, 200)); }
  if (key.startsWith("u:")) return S.custom.length >= 4 ? S.custom.map(c => "u:" + c.id) : wordKeys(0, 200);
  const i = +key.split(":")[1]; const b = Math.floor(i / 50) * 50; return wordKeys(b, 50);
}
function mcOptions(key, dir) {
  const it = item(key); const pool = vocabPool(key).filter(k => k !== key && item(k));
  let same = it.pos ? pool.filter(k => item(k).pos === it.pos) : pool; if (same.length < 3) same = pool;
  const field = dir === "it-es" ? "es" : "it";
  const seen = new Set([it[field]]); const opts = [key];
  for (const k of shuffle(same)) { const v = item(k)[field]; if (!seen.has(v)) { seen.add(v); opts.push(k); } if (opts.length === 4) break; }
  return shuffle(opts);
}
const Q = {
  learn: key => ({type:"learn", key}),
  mc: (key, dir = Math.random() < .6 ? "it-es" : "es-it") => ({type:"mc", key, dir, opts:mcOptions(key, dir)}),
  type: key => ({type:"type", key}),
  flip: key => ({type:"flip", key}),
  g: (tid, idx) => ({type:"g", tid, idx, ex:TOPIC[tid].ex[idx]}),
};
function renderSession() {
  const s = SES; const q = s.qs[s.i];
  const pct = (s.i / s.qs.length) * 100;
  const top = `<div class="ses-top" style="--lc:${s.color}"><button class="icon-btn" data-a="quit" aria-label="Salir">${IC.close}</button><div class="prog"><i style="width:${pct}%"></i></div><span class="small muted num">${s.i + 1}/${s.qs.length}</span></div><div class="ses-sync">${syncBadge()}</div>${s.quitArm ? `<div class="panel tight between" style="margin-bottom:14px"><span class="small">¿Salir? Lo que has respondido ya cuenta para el repaso.</span><button class="btn sm" data-a="quitYes">Salir</button></div>` : ""}`;
  return top + `<div class="q">${QR[q.type](q)}</div>` + feedback();
}
function feedback() {
  const st = SES.state; if (!st || !st.done) return "";
  const cls = st.ok >= .999 ? "ok" : "ko";
  const title = st.ok >= .999 ? (st.note ? "¡Bien! " + st.note : ["¡Perfecto!", "Spot on!", "Well done!", "¡Correcto!"][Math.floor(Math.random() * 4)]) : st.ok > 0 ? "Casi" : "No es correcto";
  return `<div class="fb ${cls}" role="status"><h3>${title}</h3>${st.sol ? `<div><span class="small muted">Solución: </span><span class="it" style="font-size:1.1rem">${st.sol}</span></div>` : ""}${st.x ? `<p class="small">${inline(st.x)}</p>` : ""}${st.xh || ""}<button class="btn primary full" data-a="next" data-autofocus>Continuar</button></div>`;
}
const QR = {};
QR.geo = q => { const st = SES.state || {};
  return `<div class="ask">Geografía</div><div class="prompt" style="font-size:1.3rem">${q.q}</div><div class="opts">${q.o.map((o, i) => {
    let c = ""; if (st.done) { if (i === q.a) c = "right"; else if (st.pick === i) c = "wrong"; }
    return `<button class="opt ${c}" data-a="geoPick" data-v="${i}" ${st.done ? "disabled" : ""}>${esc(o)}</button>`; }).join("")}</div>`; };
function startGeoQuiz() {
  let pool = UNITS.filter(u => unitDone(u) || u === currentUnit()).map(u => u.city);
  if (pool.length < 4) pool = ROUTES[0].stops.slice();
  const regs = MAP.regions.map(g => g.n);
  const qs = shuffle(pool).slice(0, 8).map((cid, i) => { const c = CITY[cid];
    if (i % 2 === 0) { const o = shuffle([c.reg, ...pick(regs.filter(g => g !== c.reg), 3)]); return {type:"geo", q:`¿En qué región está <b>${esc(c.n)}</b>?`, o, a:o.indexOf(c.reg), x:c.fact}; }
    const o = shuffle([c.n, ...pick(Object.keys(CITY).filter(k => k !== cid), 3).map(k => CITY[k].n)]);
    return {type:"geo", q:`¿Qué ciudad es? ${esc(c.clue)}`, o, a:o.indexOf(c.n), x:`${c.n} (${c.reg}). ${c.fact}`}; });
  startSession("Quiz de geografía", qs.map(q => Object.assign(q, {stat:"geo"})), {color:"var(--r2)", requeue:false});
}

QR.learn = q => { const it = item(q.key);
  setTimeout(() => S.settings.autoSpeak && say(it.it), 150);
  return `<div class="label">Palabra nueva</div><div class="card"><div class="row">${speakBtn(it.it, "icon-btn")}<span class="big it">${esc(it.it)}</span></div><div style="font-size:1.15rem">${esc(it.es)}${it.pos ? ` <span class="chip">${POS[it.pos]}</span>` : ""}</div>${it.exIt ? `<div class="ex"><div class="it">${esc(it.exIt)}</div><div class="small muted">${esc(it.exEs)}</div></div>` : ""}</div><div class="actions"><button class="btn primary full" data-a="next" data-autofocus>Entendido</button></div>`; };
QR.mc = q => { const it = item(q.key); const st = SES.state || {};
  const prompt = q.dir === "it-es" ? it.it : it.es;
  return `<div class="ask">${q.dir === "it-es" ? "¿Qué significa?" : "¿Cómo se dice en inglés?"}</div>
    <div class="row">${q.dir === "it-es" ? speakBtn(it.it, "icon-btn") : ""}<div class="prompt ${q.dir === "it-es" ? "it" : ""}">${esc(prompt)}</div></div>
    <div class="opts">${q.opts.map((k, i) => { const o = item(k); const v = q.dir === "it-es" ? o.es : o.it;
      let c = ""; if (st.done) { if (k === q.key) c = "right"; else if (st.pick === i) c = "wrong"; }
      return `<button class="opt ${c} ${q.dir === "es-it" ? "it" : ""}" data-a="mcPick" data-v="${i}" ${st.done ? "disabled" : ""}>${esc(v)}</button>`; }).join("")}</div>`; };
QR.type = q => { const it = item(q.key); const st = SES.state || {};
  return `<div class="ask">Escríbelo en inglés</div><div class="prompt">${esc(it.es)}</div>
    <input class="tin" id="tin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="In English…" value="${esc(st.val || "")}" ${st.done ? "disabled" : "data-autofocus"} data-enter="check">
    ${st.done ? "" : `<div class="actions"><button class="btn" data-a="skip">No lo sé</button><button class="btn primary grow" data-a="check">Comprobar</button></div>`}`; };
QR.flip = q => { const it = item(q.key); const st = SES.state || {};
  return `<div class="ask">Tarjeta</div><div class="card"><div class="row">${speakBtn(it.it, "icon-btn")}<span class="big it">${esc(it.it)}</span></div>
    ${st.shown ? `<div style="font-size:1.2rem">${esc(it.es)}</div>${it.exIt ? `<div class="ex"><div class="it">${esc(it.exIt)}</div><div class="small muted">${esc(it.exEs)}</div></div>` : ""}` : ""}</div>
    <div class="actions">${st.shown ? `<div class="grade"><button class="btn" data-a="flipGrade" data-v="0">Otra vez<small>hoy</small></button><button class="btn" data-a="flipGrade" data-v="1">Difícil</button><button class="btn" data-a="flipGrade" data-v="2">Bien</button><button class="btn" data-a="flipGrade" data-v="3">Fácil</button></div>` : `<button class="btn primary full" data-a="flipShow" data-autofocus>Mostrar traducción</button>`}</div>`; };
QR.g = q => {
  const e = q.ex; const st = SES.state || (SES.state = {}); const r = st.res || {};
  const head = `<div class="row"><span class="chip">${esc(TOPIC[q.tid].title)}</span></div>`;
  const actions = st.done ? "" : `<div class="actions"><button class="btn" data-a="skip">No lo sé</button><button class="btn primary grow" data-a="check">Comprobar</button></div>`;
  if (e.t === "gap") {
    const parts = e.q.split("___"); let html = esc(parts[0]);
    for (let i = 1; i < parts.length; i++) { const v = (st.vals || [])[i - 1] || ""; const len = Math.max(...e.a[i - 1].map(a => a.length)) + 2;
      html += `<input class="gin ${r.cells ? (r.cells[i - 1] ? "right" : "wrong") : ""}" data-gap="${i - 1}" size="${len}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(v)}" ${st.done ? "disabled" : ""} ${i === 1 ? "data-autofocus" : ""} data-enter="check" aria-label="Hueco ${i}">` + esc(parts[i]); }
    return head + `<div class="ask">Completa el hueco</div><div class="gap-line">${html}</div>` + actions;
  }
  if (e.t === "mc") {
    return head + `<div class="ask">Elige la opción correcta</div><div class="prompt" style="font-size:1.3rem">${inline(e.q)}</div><div class="opts">${e.o.map((o, i) => {
      let c = ""; if (st.done) { if (i === e.a) c = "right"; else if (st.pick === i) c = "wrong"; }
      return `<button class="opt it ${c}" data-a="gmcPick" data-v="${i}" ${st.done ? "disabled" : ""}>${esc(o)}</button>`; }).join("")}</div>`;
  }
  if (e.t === "table") {
    let n = 0;
    return head + `<div class="ask">Completa la tabla: ${esc(e.title)}</div><div class="tbl ttable"><table><thead><tr>${e.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${e.rows.map(row => `<tr><td>${esc(row.l)}</td>${row.c.map(() => { const i = n++; const v = (st.vals || [])[i] || "";
      return `<td><input data-gap="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(v)}" class="${r.cells ? (r.cells[i] ? "right" : "wrong") : ""}" ${st.done ? "disabled" : ""} ${i === 0 ? "data-autofocus" : ""} aria-label="${esc(row.l)}"></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>` + actions;
  }
  if (e.t === "order") {
    const toks = st.toks || (st.toks = shuffle(e.a.split(" ").map((w, i) => ({w, i}))));
    const sel = st.sel || (st.sel = []);
    return head + `<div class="ask">Ordena la frase</div><div class="prompt" style="font-size:1.25rem">${esc(e.es)}</div>
      <div class="answer-line">${sel.map((ti, j) => `<button class="tok" data-a="tokOut" data-v="${j}" ${st.done ? "disabled" : ""}>${esc(toks[ti].w)}</button>`).join("")}</div>
      <div class="tokens">${toks.map((t, ti) => `<button class="tok ${sel.includes(ti) ? "used" : ""}" data-a="tokIn" data-v="${ti}" ${st.done ? "disabled" : ""}>${esc(t.w)}</button>`).join("")}</div>` + actions;
  }
  if (e.t === "tr") {
    return head + `<div class="ask">Tradúcelo al inglés</div><div class="prompt" style="font-size:1.3rem">${esc(e.es)}</div>
      <textarea class="tin" id="tin" rows="2" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="In English…" ${st.done ? "disabled" : "data-autofocus"}>${esc(st.val || "")}</textarea>` + actions;
  }
  return "";
};
/* ---- Renderizadores de la Fase 2 ---- */
const playBtns = (text, extra = "") => `<div class="row play-row"><button class="btn play" data-a="sayQ" data-t="${esc(text)}">${IC.speak} Escuchar</button><button class="btn" data-a="sayQ" data-slow="1" data-t="${esc(text)}">Más lento</button>${extra}</div>`;
QR.dict = q => { const st = SES.state || {};
  if (!st.played) { st.played = 1; SES.state = st; setTimeout(() => say(q.s[0], S.settings.listenRate || .9), 250); }
  return `<div class="ask">Escribe lo que oyes</div>${playBtns(q.s[0])}
    <textarea class="tin" id="tin" rows="3" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Write here…" ${st.done ? "disabled" : ""}>${esc(st.val || "")}</textarea>
    ${st.done ? `<div class="panel tight"><div class="small muted">Lo que se decía:</div><div class="it" style="font-size:1.15rem">${st.diff}</div><div class="small muted">${esc(q.s[1])}</div></div>` : `<div class="actions"><button class="btn" data-a="skip">No lo sé</button><button class="btn primary grow" data-a="check">Comprobar</button></div>`}`; };
QR.hear = q => { const st = SES.state || {};
  if (!st.played) { st.played = 1; SES.state = st; setTimeout(() => say(q.s[0], S.settings.listenRate || .9), 250); }
  return `<div class="ask">¿Qué frase has oído?</div>${playBtns(q.s[0])}
    <div class="opts">${q.opts.map((o, i) => { let c = ""; if (st.done) { if (o === q.s) c = "right"; else if (st.pick === i) c = "wrong"; }
      return `<button class="opt it ${c}" data-a="hearPick" data-v="${i}" ${st.done ? "disabled" : ""}>${esc(o[0])}${st.done ? `<small>${esc(o[1])}</small>` : ""}</button>`; }).join("")}</div>`; };
QR.plc = q => { const st = SES.state || {};
  return `<div class="row"><span class="chip">Pregunta ${q.i + 1}</span></div><div class="ask">Elige la opción correcta</div><div class="prompt it" style="font-size:1.3rem">${esc(q.q).replace(/___/g, '<span class="blank">___</span>')}</div>
    <div class="opts">${q.o.map((o, i) => { let c = ""; if (st.done) { if (i === q.a) c = "right"; else if (st.pick === i) c = "wrong"; }
      return `<button class="opt it ${c}" data-a="plcPick" data-v="${i}" ${st.done ? "disabled" : ""}>${esc(o)}</button>`; }).join("")}</div>`; };
QR.sq = q => { const st = SES.state || {};
  return `<div class="row"><span class="chip">${esc(q.title)}</span></div><div class="prompt it" style="font-size:1.35rem">${esc(q.q)}</div>
    <div class="opts">${q.o.map((o, i) => { let c = ""; if (st.done) { if (i === q.a) c = "right"; else if (st.pick === i) c = "wrong"; }
      return `<button class="opt it ${c}" data-a="sqPick" data-v="${i}" ${st.done ? "disabled" : ""}>${esc(o)}</button>`; }).join("")}</div>`; };
function pickAnswer(i) {
  const q = SES.qs[SES.i]; if (SES.state && SES.state.done) return;
  SES.state = Object.assign(SES.state || {}, {pick:i});
  if (q.type === "hear") return finishQ(q.opts[i] === q.s ? 1 : 0, esc(q.s[0]), q.s[1]);
  if (q.type === "pair") return finishQ(q.p[i][0] === q.say ? 1 : 0, esc(q.say), q.tip);
  if (q.type === "prq") return finishQ(i === q.a ? 1 : 0, esc(q.o[q.a]), q.x);
  if (q.type === "plc") {
    const ok = i === q.a ? 1 : 0; (SES.plc = SES.plc || []).push({u:q.u, ok});
    const r = SES.plc; const last = r.slice(-3);
    if (r.length >= 3 && last.filter(x => !x.ok).length >= 2 && !last[0].ok) SES.qs.length = SES.i + 1;   // fin anticipado
    return finishQ(ok, esc(q.o[q.a]), "");
  }
  if (q.type === "sq") return finishQ(i === q.a ? 1 : 0, esc(q.o[q.a]), "");
  if (q.type === "geo") return finishQ(i === q.a ? 1 : 0, esc(q.o[q.a]), q.x);
}
function collectGaps() { return [...document.querySelectorAll("[data-gap]")].map(x => x.value); }
function checkCurrent(skip = false) {
  const s = SES; const q = s.qs[s.i]; const st = s.state || (s.state = {});
  if (st.done) return;
  let ok = 0, sol = "", x = "", note = "";
  if (q.type === "type") {
    const it = item(q.key); st.val = skip ? "" : ($("#tin") || {}).value || "";
    const r = compare(st.val, it.it.split(" / "), {article:true, lenient:true});
    ok = r === "no" ? 0 : 1; if (r === "close") note = "Revisa la ortografía.";
    sol = esc(it.it);
  } else if (q.type === "conj") {
    st.val = skip ? "" : ($("#tin") || {}).value || "";
    const r = compare(st.val, q.ans); ok = r === "ok" ? 1 : 0;
    sol = esc(q.ans[0]); st.xh = `<details class="ctab" ${ok ? "" : "open"}><summary>${esc(q.v)}: todas las formas</summary>${verbTable(q.v)}</details>`; if (!q.retry) vlog(q, ok);
  } else if (q.type === "dict") {
    st.val = skip ? "" : ($("#tin") || {}).value || "";
    const d = wordDiff(st.val, q.s[0]); st.diff = d.html;
    ok = d.ok >= .999 ? 1 : d.ok >= .8 ? d.ok : d.ok * .8; if (ok < 1 && d.ok >= .8) note = "";
    sol = ""; x = d.ok >= .999 ? "" : `Has acertado ${Math.round(d.ok * 100)} % de las palabras. En amarillo, las que faltan o están mal.`;
    return finishQ(ok, sol, x, note, true);
  } else if (q.type === "g") {
    const e = q.ex;
    if (e.t === "gap" || e.t === "table") {
      st.vals = skip ? [] : collectGaps();
      const answers = e.t === "gap" ? e.a : e.rows.flatMap(r => r.c);
      const cells = answers.map((alts, i) => { const r = compare(st.vals[i] || "", alts); if (r === "accent") note = "Ojo con los acentos."; return r === "ok" || r === "accent"; });
      st.res = {cells}; ok = cells.filter(Boolean).length / cells.length;
      sol = e.t === "gap" ? (() => { const p = e.q.split("___"); let h = esc(p[0]); for (let i = 1; i < p.length; i++) h += `<b>${esc(e.a[i - 1][0])}</b>` + esc(p[i]); return h; })()
        : (ok < 1 ? e.rows.map(r => `${esc(r.l)}: <b>${r.c.map(c => esc(c[0])).join(", ")}</b>`).join(" · ") : "");
      x = e.x || "";
    } else if (e.t === "order") {
      const built = (st.sel || []).map(i => st.toks[i].w).join(" ");
      ok = norm(built) === norm(e.a) ? 1 : 0; sol = esc(e.a); x = e.x || "";
    } else if (e.t === "tr") {
      st.val = skip ? "" : ($("#tin") || {}).value || "";
      const r = compare(st.val, e.a, {lenient:true}); ok = r === "no" ? 0 : 1;
      if (r === "close") note = "Casi exacto: compara con la solución."; if (r === "accent") note = "Ojo con los acentos.";
      sol = esc(e.a[0]); x = e.x || "";
    }
  }
  finishQ(ok, sol, x, note);
}
function finishQ(ok, sol, x, note = "") {
  const s = SES; const q = s.qs[s.i]; const st = s.state;
  st.done = true; st.ok = ok; st.sol = ok >= .999 && !note ? "" : sol; st.x = ok >= .999 && !note && q.type !== "geo" ? "" : x; st.note = note;
  if (!q.retry) { s.pts += ok; s.max += 1; logStat(q.stat || (q.type === "g" ? "g-" + q.ex.t : q.type), ok, q.type === "g" ? q.tid : q.tid0); }
  if (ok >= .999) { sfx("ok"); buzz(12); } else { sfx("bad"); buzz([30, 40, 30]); }
  // Repetición espaciada y registro de errores
  if (q.key) { if (!q.retry || ok >= .999) grade(q.key, ok >= .999 ? 2 : 0); }
  if (q.type === "g") { const gk = "g:" + q.tid; (s.gk[gk] = s.gk[gk] || []).push(ok); }
  const ek = q.key || (q.type === "g" ? `gx:${q.tid}:${q.idx}` : null);
  if (ek) {
    if (ok < .999 && !q.retry) {
      const label = q.key ? (q.type === "mc" && q.dir === "it-es" ? "*" + item(q.key).it + "*" : item(q.key).es) : (q.ex.q || q.ex.es || q.ex.title);
      const e = S.errors[ek] || (S.errors[ek] = {n:0}); e.n++; e.d = dayNum(); e.ts = Date.now(); e.t = label; e.s = stripTags(sol);
      if (s.requeue && !q.retry && q.type !== "g") s.qs.push(Object.assign({}, q, {retry:true, opts:q.opts && shuffle(q.opts)}));
    } else if (ok >= .999 && S.errors[ek] && s.kind === "errors") { const e = S.errors[ek]; e.ts = Date.now(); if (--e.n <= 0) { delete S.errors[ek]; S.errorsFix = Object.assign({}, S.errorsFix, {[ek]: Date.now()}); } }
    const keys = Object.keys(S.errors); if (keys.length > 80) keys.sort((a, b) => S.errors[a].d - S.errors[b].d).slice(0, keys.length - 80).forEach(k => delete S.errors[k]);
  }
  if (ok >= .999) s.xp += 2;
  save();
  if (q.type === "mc" || (q.type === "g" && q.ex.t === "mc")) { if (ok >= .999 && S.settings.autoSpeak && q.key) say(item(q.key).it); }
  if (q.type === "g" && (q.ex.t === "tr" || q.ex.t === "order") && S.settings.autoSpeak && ok >= .999) { const a = q.ex.t === "tr" ? q.ex.a[0] : q.ex.a; if (hasAudio(a)) say(a); }
  render();
}
const stripTags = h => String(h).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
function nextQ() {
  const s = SES; s.i++; s.state = null;
  if (s.i >= s.qs.length) return endSession();
  render(); window.scrollTo(0, 0);
}
function endSession() {
  const s = SES; const pct = s.max ? s.pts / s.max : 1;
  for (const [gk, arr] of Object.entries(s.gk)) { const p = arr.reduce((a, b) => a + b, 0) / arr.length; if (S.srs[gk]) grade(gk, p >= .7 ? 2 : 0); }
  const xp = s.xp + 5; addXP(xp);
  const extra = s.onDone ? s.onDone(pct) : null;
  save();
  SES = null;
  VIEW = extra && extra.placement != null ? {name:"placed", u:extra.placement} : {name:"result", pct, xp, title:s.title, extra, color:s.color, hasScore:s.max > 0}; NAV = "fade";
  render(); window.scrollTo(0, 0);
}
VIEWS.session = () => SES ? renderSession() : VIEWS.today();
/* Escenas de viaje: el tren llega a la estación, cambio de línea, fin de la red */
function trainScene(u, nx) {
  const c = ROUTE_HEX[u.route.num - 1]; const cn = cityOf(u).n;
  return `<svg class="scene" viewBox="0 0 360 170" role="img" aria-label="El tren llega a la estación de ${esc(cn)}">
    <rect width="360" height="170" fill="#16191C"/>
    <rect x="0" y="0" width="360" height="12" fill="${c}"/>
    <g class="sc-sign"><path d="M120 12v14M240 12v14" stroke="#555" stroke-width="2"/><rect x="92" y="26" width="176" height="34" rx="3" fill="#0B0D0F" stroke="#3A3F44"/>
      <circle cx="109" cy="43" r="9.5" fill="${c}"/><text x="109" y="47" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="12" fill="#fff">${u.route.num}</text>
      <text x="126" y="48" font-family="Archivo,sans-serif" font-weight="800" font-size="15" fill="#F4F5F2" textLength="${Math.min(134, cn.length * 9)}" lengthAdjust="spacingAndGlyphs">${esc(cn.toUpperCase())}</text></g>
    <rect x="0" y="138" width="360" height="32" fill="#2A2E33"/><rect x="0" y="136" width="360" height="4" fill="${PY}"/>
    <g class="sc-train">
      <path d="M-10 70h250a26 26 0 0 1 26 26v28a6 6 0 0 1-6 6H-10z" fill="#E7E9E4"/>
      <rect x="-10" y="112" width="276" height="7" fill="${c}"/>
      ${[0, 60, 120, 180].map(x => `<rect x="${x + 4}" y="80" width="38" height="24" rx="3" fill="#2B3A44"/>`).join("")}
      <rect x="${4 + 44}" y="78" width="10" height="44" fill="#C9CCC6"/><rect x="${124 + 44}" y="78" width="10" height="44" fill="#C9CCC6"/>
      <path d="M232 80h14a12 12 0 0 1 12 12v8h-26z" fill="#2B3A44"/>
      <circle cx="250" cy="122" r="3" fill="${PY}"/>
    </g>
    <path d="M0 131h360" stroke="#0B0D0F" stroke-width="3"/>
  </svg>`;
}
function changeScene(u, nx) {
  const a = ROUTE_HEX[u.route.num - 1], b = ROUTE_HEX[nx.route.num - 1];
  return `<svg class="scene" viewBox="0 0 360 170" role="img" aria-label="Cambio de tren: de la ruta ${u.route.num} a la ruta ${nx.route.num}">
    <rect width="360" height="170" fill="#16191C"/>
    <path class="sc-line a" d="M20 120H150q30 0 30-30V20" fill="none" stroke="${a}" stroke-width="12" stroke-linecap="round"/>
    <path class="sc-line b" d="M180 150V90q0-30 30-30h130" fill="none" stroke="${b}" stroke-width="12" stroke-linecap="round"/>
    <circle cx="180" cy="90" r="16" fill="#fff" stroke="#16191C" stroke-width="5"/><circle cx="180" cy="90" r="16" fill="none" stroke="#fff" stroke-width="2"/>
    <text x="40" y="146" font-family="Archivo,sans-serif" font-weight="800" font-size="13" fill="#A9AFB5">Ruta ${u.route.num} completada</text>
    <text x="214" y="46" font-family="Archivo,sans-serif" font-weight="800" font-size="13" fill="#F4F5F2">Ruta ${nx.route.num} →</text>
  </svg>`;
}
function endScene() {
  return `<svg class="scene" viewBox="0 0 360 170" role="img" aria-label="Todas las rutas completadas">
    <rect width="360" height="170" fill="#16191C"/>
    ${ROUTES.map((r, i) => `<path class="sc-line" style="animation-delay:${i * .2}s" d="M30 ${16 + i * 13}H${320 - i * 13}" stroke="${ROUTE_HEX[i]}" stroke-width="6" stroke-linecap="round"/><circle cx="${320 - i * 13}" cy="${16 + i * 13}" r="4.5" fill="#fff"/>`).join("")}
    <text x="30" y="160" font-family="Archivo,sans-serif" font-weight="800" font-size="13" fill="#A9AFB5">From Paddington to the Meridian: all of England</text>
  </svg>`;
}

VIEWS.result = () => {
  const v = VIEW; const p = Math.round(v.pct * 100);
  const ex = v.extra || {};
  if (ex.scene) {
    const u = UNITS.find(x => x.id === ex.uid), nx = ex.nid && UNITS.find(x => x.id === ex.nid);
    if (!v.played) { v.played = 1; setTimeout(() => sfx(ex.scene === "arrive" ? "arrive" : "change"), RM() ? 0 : ex.scene === "arrive" ? 1500 : 700); }
    return `<div class="stack journey ${ex.scene}">
      <div class="scene-wrap">${ex.scene === "change" ? changeScene(u, nx) : ex.scene === "end" ? endScene() : trainScene(u, nx)}</div>
      <section class="sign"><div class="bar" style="background:${v.color}"></div>
        <div class="label">${esc(v.title)}</div><h1>${esc(ex.headline)}</h1>
        <p style="color:var(--sign-muted)">${p} % de aciertos · +${v.xp} XP</p>
        ${ex.scene === "change" ? `<div class="row" style="margin-top:12px"><span class="rbadge" style="--rc:${RC(u.route)}">${u.route.num}</span><span style="color:var(--sign-muted)">→</span><span class="rbadge" style="--rc:${RC(nx.route)}">${nx.route.num}</span><b>${esc(nx.route.name)}</b></div>
          <p style="margin-top:10px">${ex.msg}</p>` : ""}
      </section>
      ${nx ? `<div class="next-stop">${stopArt(nx, "art st-art")}<div class="grow"><div class="label">Next stop</div><b>${esc(cityOf(nx).n)}</b> <span class="small muted">· ${esc(cityOf(nx).reg)}</span><div class="small muted">«${esc(nx.name)}» · ${esc(TOPIC[nx.tid].title)}</div>${ex.scene === "arrive" && ex.leg ? `<div class="small muted" style="margin-top:4px">${esc(ex.leg)}</div>` : ""}</div></div>` : `<p>${ex.msg}</p>`}
      <button class="btn primary full" data-a="resultDone" data-autofocus>${esc(ex.cta || "Continuar")}</button>
    </div>`;
  }
  return `<div class="stack" style="padding-top:8vh">
    <section class="sign" style="text-align:left"><div class="bar" style="background:${v.color}"></div><div class="label">${esc(v.title)}</div>
      <h1>${v.extra && v.extra.headline ? esc(v.extra.headline) : p >= 80 ? "Great work!" : p >= 50 ? "Nearly there" : "You learn by getting it wrong"}</h1>
      <p style="color:var(--sign-muted)">${v.hasScore ? `${p} % de aciertos · ` : ""}+${v.xp} XP</p></section>
    ${v.extra && v.extra.msg ? `<p>${v.extra.msg}</p>` : ""}
    <button class="btn primary full" data-a="resultDone" data-autofocus>${v.extra && v.extra.cta ? esc(v.extra.cta) : "Continuar"}</button>
  </div>`;
};

/* Constructores de sesiones */
function learnQs(keys) {
  const out = [];
  for (let i = 0; i < keys.length; i += 4) {
    const ch = keys.slice(i, i + 4);
    ch.forEach(k => out.push(Q.learn(k)));
    shuffle(ch).forEach(k => out.push(Q.mc(k, "it-es")));
  }
  return out;
}
function reviewQ(k) { const s = S.srs[k]; const r = Math.random(); return s && s.r >= 2 && r < .4 ? Q.type(k) : Q.mc(k, r < .7 ? "it-es" : "es-it"); }
function studyKeys(kind, id) {
  if (kind === "deck") return deckKeys(id);
  if (kind === "block") return wordKeys(+id * 50, 50);
  if (kind === "ai") return aiDeckKeys(id);
  return S.custom.map(c => "u:" + c.id);
}
function startStudy(kind, id, mode) {
  const keys = studyKeys(kind, id); const title = kind === "deck" ? DECK[id].title : kind === "block" ? `Palabras ${id * 50 + 1}–${id * 50 + 50}` : kind === "ai" ? (S.aiDecks.find(x => x.id === id) || {}).title || "Mazo" : "Mis tarjetas";
  const color = kind === "deck" ? LV[DECK[id].lvl].c : "var(--ink)";
  let qs = [];
  if (mode === "learn") { const nw = keys.filter(k => !S.srs[k]).slice(0, 8); if (!nw.length) return toast("Ya has visto todas: prueba a repasar"); qs = learnQs(nw); }
  else if (mode === "flip") qs = pick(keys, 20).map(Q.flip);
  else if (mode === "mc") qs = pick(keys, 15).map(k => Q.mc(k));
  else qs = pick(keys, 12).map(Q.type);
  startSession(title, qs, {color, requeue: mode !== "flip"});
}
function startReview() {
  const t = dayNum();
  const due = Object.entries(S.srs).filter(([k, s]) => s.d <= t && !k.startsWith("g:") && item(k)).sort((a, b) => a[1].d - b[1].d).slice(0, 20).map(([k]) => k);
  const ds = dueSummary();
  const fresh = []; for (let i = 0; i < DATA.words.length && fresh.length < ds.nw; i++) if (!S.srs["w:" + i]) fresh.push("w:" + i);
  const gdue = Object.entries(S.srs).filter(([k, s]) => k.startsWith("g:") && s.d <= t).slice(0, 2).map(([k]) => k.slice(2));
  let qs = shuffle(due.map(reviewQ));
  gdue.forEach(tid => { const idxs = TOPIC[tid].ex.map((e, i) => [e, i]).filter(([e]) => e.t !== "table").map(([, i]) => i); pick(idxs, 3).forEach(i => qs.splice(Math.floor(Math.random() * (qs.length + 1)), 0, Q.g(tid, i))); });
  qs = qs.concat(learnQs(fresh));
  startSession("Repaso de hoy", qs, {color:"var(--m2)", onDone: () => { const d = dayKey(); S.newToday = {d, n:(S.newToday && S.newToday.d === d ? S.newToday.n : 0) + fresh.length}; return {msg:"Las tarjetas volverán cuando estés a punto de olvidarlas."}; }});
}
function startErrors() {
  const es = Object.keys(S.errors).sort((a, b) => S.errors[b].n - S.errors[a].n).slice(0, 15);
  const qs = es.map(k => { if (k.startsWith("gx:")) { const [, tid, idx] = k.split(":"); return TOPIC[tid] && TOPIC[tid].ex[+idx] && Q.g(tid, +idx); } return item(k) && (Math.random() < .5 ? Q.type(k) : Q.mc(k, "es-it")); }).filter(Boolean);
  startSession("Mis errores", qs, {kind:"errors", color:"var(--m1)"});
}
function grammarQs(tid, n) {
  const ex = TOPIC[tid].ex.map((_, i) => i);
  const idx = n ? pick(ex, n) : ex;
  return idx.map(i => Q.g(tid, i));
}
function startGrammar(tid, test, u) {
  const t = TOPIC[tid];
  const g = S.grammar[tid] || (S.grammar[tid] = {}); g.read = 1;
  startSession(test ? "Test: " + t.title : "Práctica: " + t.title, grammarQs(tid, test ? 10 : 0), {color:LV[t.lvl].c, requeue:false, onDone: pct => {
    g.best = Math.max(g.best || 0, pct);
    if (u) markStep(u, "practice");
    if (test && pct >= .85) {
      const first = !g.m; g.m = 1; if (!S.srs["g:" + tid]) grade("g:" + tid, 2);
      return {headline: first ? "Tema dominado" : "Sigues dominándolo", msg:`Has superado el test con un ${Math.round(pct * 100)} %. Volverá a tu repaso dentro de unos días.`};
    }
    if (test) return {msg:`Necesitas un 85 % para dominar el tema. Repasa la explicación y los errores típicos, y vuelve a intentarlo.`};
    return {msg:"Cuando te sientas seguro, haz el test de dominio (10 preguntas, 85 %)."};
  }});
}
function startUnitStep(u, k) {
  const lv = {c:RC(u.route)};
  if (k === "vocab") {
    const keys = unitKeys(u);
    startSession("Vocabulario · " + u.name, learnQs(keys), {color:lv.c, onDone: () => { markStep(u, "vocab"); return {cta:"Volver a la parada"}; }});
  } else if (k === "theory") {
    S.grammar[u.tid] = Object.assign(S.grammar[u.tid] || {}, {read:1}); save();
    go("topic", {id:u.tid, fromUnit:u.id});
  } else if (k === "practice") {
    startGrammar(u.tid, false, u);
  } else if (k === "talk") {
    openDialog(u.dlg, u.id);
  } else if (k === "exam") {
    const keys = unitKeys(u);
    const vq = pick(keys, 6).map((key, i) => i % 2 ? Q.type(key) : Q.mc(key, "es-it"));
    const gq = grammarQs(u.tid, 6);
    const qs = shuffle(vq.concat(gq));
    const wasOpen = unitUnlocked(u);
    startSession("Examen · " + u.name, qs, {color:lv.c, requeue:false, onDone: pct => {
      if (pct >= .8) {
        if (!wasOpen) UNITS.slice(0, unitIndex(u)).forEach(x => { if (!unitDone(x)) completeUnit(x, 0); });
        completeUnit(u, pct);
        const nx = UNITS[unitIndex(u) + 1]; const r = u.route, c = cityOf(u);
        JUST = u.id; MAPSEL = (nx && routeDone(r) ? nx : u).route.id;
        const scene = !nx ? "end" : nx.route !== r ? "change" : "arrive";
        const km = r.legs.reduce((a, l) => a + l.km, 0); const ri = ROUTES.indexOf(r);
        const msg = scene === "arrive" ? "" : `Has recorrido las ${r.stops.length} ciudades de <b>${esc(r.name)}</b>: ${r.stops.map(x => esc(CITY[x].n)).join(" → ")}, unos ${km} km por ${esc(andJoin(r.regions))}.` +
          (nx ? ` ${esc(MAP.transfers[ri].info)}` : " Congratulations! Has recorrido Inglaterra entera, de Paddington al meridiano de Greenwich.");
        return {headline: scene === "change" ? `Ruta ${r.num} completada` : scene === "end" ? "End of the line!" : `${c.n}: parada superada`,
          msg, leg: scene === "arrive" ? `Hacia ${cityOf(nx).n}: ${r.legs[u.stopIdx].info}` : "",
          cta:"Ver el mapa", scene, uid:u.id, nid:nx && nx.id};
      }
      return {msg:"Necesitas un 80 % para pasar. Repasa el vocabulario y la gramática de la parada y vuelve a intentarlo."};
    }});
  }
}

/* ---------- Diálogos guiados ---------- */
let D = null;   // conversación abierta
function openDialog(id, unitId) {
  const d = DLG[id];
  D = {d, nid:d.start, log:[], showEs:false, unitId, done:false, order:null};
  pushNpc();
  go("dialog", {id});
}
function pushNpc() {
  const n = D.d.nodes[D.nid];
  D.log.push({who:"npc", it:personal(n.it), es:personal(n.es)});
  D.order = shuffle(n.o.map((_, i) => i));
  if (!n.o.length) finishDialog();
  if (S.settings.autoSpeak) say(personal(n.it));
}
function finishDialog() {
  D.done = true;
  if (!S.dialogs[D.d.id]) { S.dialogs[D.d.id] = 1; addXP(15); }
  if (D.unitId) { const u = UNITS.find(x => x.id === D.unitId); markStep(u, "talk"); }
  save();
}
function chooseOption(i) {
  const n = D.d.nodes[D.nid]; const o = n.o[i];
  if (o.bad) { D.log.push({who:"me", it:personal(o.it), es:personal(o.es), struck:true}); D.log.push({who:"fb", it:o.bad}); }
  else { D.log.push({who:"me", it:personal(o.it), es:personal(o.es)}); D.nid = o.next; pushNpc(); }
  render();
}
function tappable(text, si) {
  return esc(text).split(/(\s+)/).map(w => /\S/.test(w) ? `<button class="w" data-a="lookup" data-w="${w}"${si != null ? ` data-s="${si}"` : ""}>${w}</button>` : w).join("");
}
VIEWS.dialog = () => {
  if (!D) return VIEWS.talk();
  const d = D.d; const lv = LV[d.lvl]; const n = d.nodes[D.nid];
  return `<div class="stack" style="--lc:${lv.c}">
    <div class="top">${backBtn()}<button class="btn sm" data-a="toggleEs">${D.showEs ? "Ocultar" : "Mostrar"} traducciones</button></div>
    <div class="who"><span class="avatar">${ROLE_INIT(d.who)}</span><div><h2>${esc(d.title)}</h2><p class="small muted">${esc(d.who)} · ${esc(d.role)} · ${d.reg === "formal" ? "trato formal" : "trato informal"}</p></div></div>
    <p class="note small">${esc(d.desc)} Toca cualquier palabra para ver su traducción.</p>
    <div class="chat">${D.log.map(m => m.who === "fb" ? `<div class="bub fb">${inline(m.it)}</div>` :
      `<div class="bub ${m.who} ${m.struck ? "struck" : ""}"><div class="row" style="gap:6px;align-items:flex-start"><span class="it grow">${m.who === "npc" ? tappable(m.it) : esc(m.it)}</span>${!m.struck ? speakBtn(m.it, "icon-btn ghost") : ""}</div>${D.showEs || m.struck ? `<span class="es">${esc(m.es)}</span>` : ""}</div>`).join("")}<span id="chat-end"></span></div>
    ${D.done ? `<section class="panel stack"><div class="label">Fin de la conversación</div><h3>Vocabulario clave</h3>
        <div class="list">${d.vocab.map(([a, b]) => `<div class="word"><span class="grow"><span class="it">${esc(a)}</span><br><span class="es">${esc(b)}</span></span>${speakBtn(a)}</div>`).join("")}</div>
        <h3>Expresiones útiles</h3><div class="list">${d.frasi.map(([a, b]) => `<div class="word"><span class="grow"><span class="it">${esc(a)}</span><br><span class="es">${esc(b)}</span></span>${speakBtn(a)}</div>`).join("")}</div>
        <div class="modes"><button class="btn" data-a="dlgAddVocab">Añadir a mis tarjetas</button><button class="btn" data-a="dialog" data-v="${d.id}">Repetir</button></div>
        <button class="btn primary full" data-a="back">${D.unitId ? "Volver a la parada" : "Terminar"}</button></section>`
    : `<div class="reply"><div class="label">Tu respuesta</div>${D.order.map(i => { const o = n.o[i]; return `<button class="opt" data-a="opt" data-v="${i}">${esc(personal(o.it))}${D.showEs ? `<small>${esc(personal(o.es))}</small>` : ""}</button>`; }).join("")}
      <div class="row"><input class="tin grow" id="own" placeholder="…o escríbela tú" autocomplete="off" data-enter="own"><button class="btn" data-a="own">Enviar</button></div></div>`}
  </div>`;
};
function ownAnswer() {
  const v = ($("#own") || {}).value || ""; if (!v.trim()) return;
  const n = D.d.nodes[D.nid]; const words = s => new Set(stripAcc(norm(personal(s))).split(" "));
  const vw = words(v);
  let best = -1, score = 0;
  n.o.forEach((o, i) => { const ow = words(o.it); const inter = [...vw].filter(w => ow.has(w)).length; const sc = inter / Math.max(ow.size, vw.size); if (sc > score) { score = sc; best = i; } });
  if (score >= .6) { const o = n.o[best];
    if (o.bad) { D.log.push({who:"me", it:v, es:"", struck:true}); D.log.push({who:"fb", it:o.bad}); }
    else { D.log.push({who:"me", it:v, es:""}); if (score < .95) D.log.push({who:"fb", it:"Te he entendido. Una forma natural de decirlo: *" + personal(o.it) + "*"}); D.nid = o.next; pushNpc(); }
  } else { D.log.push({who:"me", it:v, es:"", struck:true}); D.log.push({who:"fb", it:"No te he entendido bien. Prueba a reformularlo o elige una de las opciones."}); }
  render();
}
