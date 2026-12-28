/* ===== Listen in: conversaciones de unos 2 minutos para escuchar (pódcast o llamada) ===== */
const ORAL = {topics: DATA.podcasts};
const ORALT = Object.fromEntries(ORAL.topics.map(t => [t.id, t]));
const OP = {id: null, i: -1, playing: false, showEs: false, hide: false, rate: (() => { try { return +localStorage.getItem("ns-oral-rate") || 1; } catch { return 1; } })(), au: null};
const oralWords = t => t.lines.reduce((n, l) => n + l[1].split(/\s+/).length, 0);
const oralMins = t => t.dur ? Math.max(1, Math.round(t.dur / OP.rate / 60 * 2) / 2) : Math.max(1, Math.round(oralWords(t) / (2.3 * OP.rate) / 60 * 2) / 2);
function podCard() {
  const n = ORAL.topics.length, heard = ORAL.topics.filter(t => S.oral && S.oral[t.id]).length;
  return `<button class="li panel oral-card" data-a="go" data-v="oral"><span class="hub-ic">${IC.ear}</span><span class="grow"><span class="label">Listen in</span><br><b>${n} conversaciones para escuchar</b><br><span class="small muted">${heard ? `Has escuchado ${heard} de ${n}` : "Pódcasts y llamadas de unos 2 minutos, con ideas y preguntas para hablar"}</span></span></button>`;
}
function oralVoices() {
  if (!("speechSynthesis" in window)) return {f: null, m: null};
  const vs = speechSynthesis.getVoices().filter(v => /^en[-_]GB/i.test(v.lang));
  const male = /daniel|arthur|oliver|george|ryan|thomas|google uk english male/i;
  const female = /kate|serena|martha|stephanie|sonia|libby|hazel|susan|google uk english female/i;
  const f = vs.find(v => female.test(v.name)) || VOICE || vs[0] || null;
  const m = vs.find(v => male.test(v.name) && v !== f) || vs.find(v => v !== f && !female.test(v.name)) || f;
  return {f, m};
}
function oralMark(i) {
  document.querySelectorAll(".oline").forEach(el => el.classList.toggle("now", +el.dataset.i === i));
  const el = document.querySelector(`.oline[data-i="${i}"]`);
  if (el) el.scrollIntoView({block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
}
function oralSetBtn() { const b = $("#oral-play"); if (b) b.innerHTML = OP.playing ? "❚❚ Pausa" : (OP.i > 0 ? "▶ Seguir" : "▶ Escuchar"); }
function oralStop() { OP.playing = false; if (OP.au) OP.au.pause(); try { speechSynthesis.cancel(); } catch {} oralSetBtn(); }
// Audio grabado (suena aunque el móvil esté en silencio). Si el archivo no carga, se usa la voz del navegador.
function oralAudio(t) {
  if (!OP.au) {
    OP.au = new Audio(); OP.au.preload = "auto";
    OP.au.addEventListener("timeupdate", () => { const t2 = ORALT[OP.id]; if (!t2 || !t2.offs) return; const ct = OP.au.currentTime; let k = 0; while (k + 1 < t2.offs.length && t2.offs[k + 1] <= ct + 0.05) k++; if (k !== OP.i) { OP.i = k; oralMark(k); } });
    OP.au.addEventListener("ended", () => { const t2 = ORALT[OP.id]; OP.playing = false; OP.i = -1; oralMark(-1); oralSetBtn(); if (t2) { S.oral = Object.assign({}, S.oral, {[t2.id]: ((S.oral || {})[t2.id] || 0) + 1}); addXP(5); save(); toast("Conversación escuchada · +5 XP"); } });
    OP.au.addEventListener("error", () => { if (!OP.playing) return; const t2 = ORALT[OP.id]; if (t2) { t2.audioBroken = true; oralSpeakFrom(Math.max(0, OP.i)); } });
  }
  const src = "audio/pod-" + t.id + ".mp3";
  if (!OP.au.src.endsWith(src)) OP.au.src = src;
  return OP.au;
}
// Pone en cola todas las frases desde la i (así funciona también en el iPhone, que solo deja hablar tras un toque)
function oralPlayFrom(i) {
  const t = ORALT[OP.id]; if (!t) return;
  if (t.offs && !t.audioBroken) {
    try { speechSynthesis.cancel(); } catch {}
    const au = oralAudio(t); au.playbackRate = OP.rate;
    try { au.currentTime = t.offs[i] || 0; } catch {}
    OP.playing = true; OP.i = i; oralSetBtn(); oralMark(i);
    const pr = au.play(); if (pr && pr.catch) pr.catch(() => { t.audioBroken = true; oralSpeakFrom(i); });
    return;
  }
  oralSpeakFrom(i);
}
function oralSpeakFrom(i) {
  const t = ORALT[OP.id]; if (!t || !("speechSynthesis" in window)) { OP.playing = false; oralSetBtn(); toast("Este dispositivo no puede reproducir el audio"); return; }
  try { speechSynthesis.cancel(); } catch {}
  const {f, m} = oralVoices(); const same = f === m;
  OP.playing = true; OP.i = i; oralSetBtn(); oralMark(i);
  const run = OP.run = Math.random();
  for (let k = i; k < t.lines.length; k++) {
    const [who, it] = t.lines[k]; const g = t.sp[who][1];
    const u = new SpeechSynthesisUtterance(personal(it).replace(/[«»]/g, ""));
    u.lang = "en-GB"; const v = g === "m" ? m : f; if (v) u.voice = v;
    u.rate = OP.rate * 0.9; u.pitch = same ? (g === "m" ? 0.75 : 1.2) : 1;
    u.onstart = () => { if (OP.run !== run) return; OP.i = k; oralMark(k); };
    u.onend = () => {
      if (OP.run !== run || k !== t.lines.length - 1) return;
      OP.playing = false; OP.i = -1; oralMark(-1); oralSetBtn();
      S.oral = Object.assign({}, S.oral, {[t.id]: ((S.oral || {})[t.id] || 0) + 1}); addXP(5); save();
      toast("Conversación escuchada · +5 XP");
    };
    speechSynthesis.speak(u);
  }
}
VIEWS.oral = () => `<div class="stack">
    <div class="top">${backBtn()}<div class="grow"><div class="label">Listen in</div><h1>Conversaciones para escuchar</h1></div></div>
    <p class="muted">De unos 2 minutos cada una, como un pódcast o una llamada. Debajo tienes ideas para hablar del tema, frases útiles y preguntas con respuesta modelo.</p>
    ${LEVELS.map(l => { const ts = ORAL.topics.filter(t => t.lvl === l); if (!ts.length) return "";
      return `<section class="stack" style="gap:8px"><div class="row"><span class="pill ${LV[l].code}">${l}</span><span class="label">${LV[l].name}</span></div><div class="list">${ts.map(t => `
      <button class="li" data-a="oralOpen" data-v="${t.id}"><span class="avatar" style="--lc:${LV[l].c}">${esc(t.title.replace(/^(The |A |An )/, "").charAt(0).toUpperCase())}</span><span class="grow"><b>${esc(t.title)}</b><br><span class="small muted">${esc(t.es)} · ${esc(t.fmt)} · ≈ ${String(oralMins(t)).replace(".", ",")} min</span></span>${S.oral && S.oral[t.id] ? `<span class="chip ok">Escuchada</span>` : ""}</button>`).join("")}</div></section>`; }).join("")}
  </div>`;
VIEWS.oralTopic = () => {
  const t = ORALT[VIEW.id]; if (!t) return VIEWS.oral();
  if (OP.id !== t.id) { oralStop(); OP.id = t.id; OP.i = -1; }
  const side = k => k === 0 ? "npc" : "me";
  return `<div class="stack" style="--lc:${LV[t.lvl].c}">
    <div class="top">${backBtn()}<div class="grow"><div class="label">${esc(t.fmt)} · ${t.lvl} · ≈ ${String(oralMins(t)).replace(".", ",")} min</div><h1>${esc(t.title)}</h1></div></div>
    <p class="note small">${esc(t.scene)}</p>
    <div class="oral-bar"><button class="btn primary" id="oral-play" data-a="oralPlay">${OP.playing ? "❚❚ Pausa" : "▶ Escuchar"}</button>
      <div class="seg" role="group" aria-label="Velocidad">${[[0.8, "Lenta"], [1, "Normal"], [1.15, "Rápida"]].map(([r, l]) => `<button aria-pressed="${Math.abs(OP.rate - r) < .01}" data-a="oralRate" data-v="${r}">${l}</button>`).join("")}</div></div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" data-a="oralEs">${OP.showEs ? "Ocultar" : "Mostrar"} traducción</button><button class="btn sm" data-a="oralHide">${OP.hide ? "Mostrar el texto" : "Solo escuchar"}</button></div>
    <div class="chat oral-chat${OP.hide ? " oral-hide" : ""}">${t.lines.map(([who, it, es], i) => `
      <div class="oline bub ${side(who)}${OP.i === i ? " now" : ""}" data-i="${i}" data-a="oralLine" data-v="${i}" role="button" tabindex="0" aria-label="Escuchar desde aquí">
        <div class="small oral-who">${esc(t.sp[who][0])}</div><div class="it">${esc(personal(it))}</div>${OP.showEs ? `<div class="es small">${esc(personal(es))}</div>` : ""}</div>`).join("")}</div>
    <p class="small muted">Toca cualquier frase para escuchar desde ahí.</p>
    <section class="panel stack"><div><div class="label">Para hablar tú</div><h2>Ideas para hablar</h2></div><ul class="oral-ideas">${t.ideas.map(x => `<li>${inline(personal(x))}</li>`).join("")}</ul></section>
    <section class="stack" style="gap:8px"><div><div class="label">Apréndetelas</div><h2>Frases útiles</h2></div><div class="list">${t.frasi.map(([a, b]) => `<div class="word"><span class="grow"><span class="it">${esc(personal(a))}</span><br><span class="es">${esc(personal(b))}</span></span>${speakBtn(personal(a))}</div>`).join("")}</div></section>
    <section class="stack" style="gap:8px"><div><div class="label">Preguntas</div><h2>Y tú, ¿qué dirías?</h2></div><p class="small muted">Intenta responder tú en voz alta y luego abre la respuesta modelo.</p>
      ${t.domande.map(([q, a, es]) => `<details class="panel"><summary><span class="row" style="gap:8px"><b class="grow">${esc(personal(q))}</b></span></summary><div class="stack" style="gap:6px;margin-top:8px"><div class="row" style="gap:6px;align-items:flex-start"><span class="it grow">${esc(personal(a))}</span>${speakBtn(personal(a))}</div><span class="es small">${esc(personal(es))}</span></div></details>`).join("")}</section>
    <section class="panel stack"><div><div class="label">Juego de rol</div><h2>Practica esta situación</h2></div><p>${esc(t.inter)}</p></section>
    ${(() => { const k = ORAL.topics.indexOf(t); const nx = ORAL.topics[k + 1]; return nx ? `<button class="btn full" data-a="oralOpen" data-v="${nx.id}">Siguiente tema: ${esc(nx.title)} →</button>` : `<button class="btn full" data-a="back">Volver al índice</button>`; })()}
  </div>`;
};
Object.assign(A, {
  oralOpen: el => { oralStop(); if (VIEW.name === "oralTopic") VIEW = STACK.pop() || {name: "oral"}; go("oralTopic", {id: el.dataset.v}); },
  oralPlay: () => { if (OP.playing) { oralStop(); return; } oralPlayFrom(OP.i > 0 ? OP.i : 0); },
  oralLine: el => oralPlayFrom(+el.dataset.v),
  oralRate: el => { OP.rate = +el.dataset.v; try { localStorage.setItem("ns-oral-rate", OP.rate); } catch {} const t = ORALT[OP.id]; if (OP.au && t && t.offs && !t.audioBroken) { OP.au.playbackRate = OP.rate; const was = OP.playing, i = OP.i; render(); if (was) { OP.playing = true; oralSetBtn(); oralMark(i); } return; } const was = OP.playing; render(); if (was) oralPlayFrom(Math.max(0, OP.i)); },
  oralEs: () => { OP.showEs = !OP.showEs; const was = OP.playing, i = OP.i; render(); if (was) oralMark(i); },
  oralHide: () => { OP.hide = !OP.hide; const was = OP.playing, i = OP.i; render(); if (was) oralMark(i); },
});
// Al salir de la conversación, se para el audio
const _oralRender = render;
render = function () { if (OP.playing && VIEW.name !== "oralTopic") oralStop(); return _oralRender.apply(this, arguments); };

