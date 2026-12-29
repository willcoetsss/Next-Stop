const LVL_IDX = l => LEVELS.indexOf(l);
const ANSWERS_SEP = /\s+/;
function sentPool(lvl) {
  const out = []; const add = (it, es) => { const n = it.split(ANSWERS_SEP).length; if (n >= 3 && n <= 16 && !/[{}]/.test(it)) out.push([it, es]); };
  DATA.decks.filter(d => d.lvl === lvl).forEach(d => d.cards.forEach(c => c[2] && add(c[2], c[3])));
  STORIES.filter(s => s.lvl === lvl).forEach(s => s.s.forEach(([a, b]) => add(a.replace(/[«»]/g, ""), b)));
  const k = LEVELS.indexOf(lvl), cut = [0, 400, 900, 1500, 2200, NW]; const band = [cut[k], cut[k + 1]];
  EXAMPLES.slice(band[0], band[1]).forEach(([a, b]) => add(a, b));
  DATA.dialogs.filter(d => d.lvl === lvl).forEach(d => Object.values(d.nodes).forEach(n => add(personal(n.it), personal(n.es))));
  const rec = out.filter(x => hasAudio(x[0])); return rec.length > 30 ? rec : out;   // si hay frases grabadas, solo esas
}
function listenQs(mode, lvl, n = 10) {
  const pool = sentPool(lvl);
  if (mode === "dict") return pick(pool, n).map(s => ({type:"dict", stat:"dict", s}));
  return pick(pool, n).map(s => {
    const len = s[0].length;
    const near = shuffle(pool.filter(x => x !== s && Math.abs(x[0].length - len) < 25)).slice(0, 3);
    return {type:"hear", stat:"hear", s, opts:shuffle([s].concat(near.length === 3 ? near : pick(pool.filter(x => x !== s), 3)))};
  });
}
VIEWS.listen = () => {
  const lvl = S.settings.listenLvl || (currentUnit() || {}).lvl || "A2"; const rate = S.settings.listenRate || .9;
  return `<div class="stack">
    <div class="top">${backBtn()}<div class="grow"><div class="label">Listening</div><h1>Comprensión auditiva</h1></div></div>
    ${hasTTS() ? "" : `<p class="errs small">Este navegador no puede leer en inglés. Prueba en Safari o Chrome.</p>`}
    <section class="panel stack">
      <div class="field"><span class="label">Nivel de las frases</span><div class="seg" role="group" aria-label="Nivel">${LEVELS.map(l => `<button aria-pressed="${l === lvl}" data-a="lset" data-k="listenLvl" data-v="${l}">${l}</button>`).join("")}</div></div>
      <div class="field"><span class="label">Velocidad de la voz</span><div class="seg" role="group" aria-label="Velocidad">${[[.65, "Lenta"], [.8, "Media"], [.9, "Normal"], [1.05, "Rápida"]].map(([v, t]) => `<button aria-pressed="${v === rate}" data-a="lset" data-k="listenRate" data-v="${v}">${t}</button>`).join("")}</div></div>
    </section>
    <div class="list">
      <button class="li" data-a="lstart" data-v="dict"><span class="hub-ic">${IC.pen}</span><span class="grow"><b>Dictado</b><br><span class="small muted">Escucha una frase y escríbela. Puedes repetirla y ralentizarla.</span></span></button>
      <button class="li" data-a="lstart" data-v="hear"><span class="hub-ic">${IC.ear}</span><span class="grow"><b>¿Qué has oído?</b><br><span class="small muted">Elige la frase exacta entre cuatro parecidas.</span></span></button>
      <button class="li" data-a="go" data-v="pron"><span class="hub-ic">${IC.speak}</span><span class="grow"><b>Pares mínimos y pronunciación</b><br><span class="small muted">ship o sheep, sink o think: los sonidos que más confundimos.</span></span></button>
    </div>
  </div>`;
};
// Comparación palabra a palabra para el dictado (subsecuencia común más larga)
function wordDiff(input, target) {
  const tk = s => s.split(/\s+/).filter(Boolean);
  const T = tk(target), U = tk(input);
  const nt = T.map(w => stripAcc(norm(w))), nu = U.map(w => stripAcc(norm(w)));
  const L = Array.from({length:T.length + 1}, () => new Array(U.length + 1).fill(0));
  for (let i = T.length - 1; i >= 0; i--) for (let j = U.length - 1; j >= 0; j--) L[i][j] = nt[i] && nt[i] === nu[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const marks = []; let i = 0, j = 0, hit = 0;
  while (i < T.length) {
    if (j < U.length && nt[i] === nu[j] && nt[i]) { marks.push([T[i], 1]); hit++; i++; j++; }
    else if (j < U.length && L[i][j + 1] >= L[i + 1][j]) j++;
    else { marks.push([T[i], nt[i] ? 0 : 1]); if (!nt[i]) hit++; i++; }
  }
  return {ok: T.length ? hit / T.length : 0, html: marks.map(([w, k]) => k ? esc(w) : `<mark class="miss">${esc(w)}</mark>`).join(" ")};
}

/* =====================================================================
   FASE 2 · Storie (lectura graduada)
   ===================================================================== */
let READ = null;   // relato abierto: {id, gl, playing}
VIEWS.read = () => `<div class="stack">
  <div class="top"><div><div class="label">Graded reading</div><h1>Historias</h1></div></div>
  <p class="muted">Relatos cortos por nivel. Toca cualquier palabra para traducirla y guardarla, escucha frase a frase y responde a las preguntas del final.</p>
  ${LEVELS.map(l => { const ss = STORIES.filter(s => s.lvl === l); if (!ss.length) return "";
    return `<section class="stack" style="gap:8px"><div class="row"><span class="pill ${LV[l].code}">${l}</span><span class="label">${LV[l].name}</span></div>
      <div class="list">${ss.map(s => { const r = S.storie[s.id];
        return `<button class="li" data-a="story" data-v="${s.id}"><span class="grow"><b class="it" style="font-size:1.1rem">${esc(s.title)}</b><br><span class="small muted">${esc(s.es)} · ${s.s.length} frases · ${s.q.length} preguntas</span></span>${r && r.best != null ? `<span class="chip ${r.best >= .99 ? "ok" : ""} num">${Math.round(r.best * 100)} %</span>` : r ? `<span class="chip">Leída</span>` : ""}</button>`; }).join("")}</div></section>`; }).join("")}
</div>`;
VIEWS.story = () => {
  const s = STORIES.find(x => x.id === VIEW.id); if (!s) return VIEWS.read();
  if (!READ || READ.id !== s.id) READ = {id:s.id, gl:s.g || {}, playing:-1, showEs:false};
  const lv = LV[s.lvl];
  return `<div class="stack" style="--lc:${lv.c}">
    <div class="top">${backBtn()}<button class="btn sm" data-a="storyEs">${READ.showEs ? "Ocultar" : "Mostrar"} traducción</button></div>
    <div><div class="row"><span class="pill ${lv.code}">${s.lvl}</span><span class="label">${esc(s.es)}</span></div><h1 class="it" style="font-family:var(--f-it);font-stretch:100%;font-weight:600;margin-top:6px">${esc(s.title)}</h1></div>
    <div class="row"><button class="btn sm" data-a="storyPlay">${READ.playing >= 0 ? "Parar" : "Escuchar todo"}</button><span class="small muted">Toca una palabra para traducirla.</span></div>
    <article class="reader">${s.s.map(([it, es], i) => `<div class="sent ${READ.playing === i ? "on" : ""}" id="sent-${i}">
      <button class="icon-btn ghost" data-a="sayS" data-v="${i}" aria-label="Escuchar la frase">${IC.speak}</button>
      <div class="grow"><p class="it">${tappable(it, i)}</p>${READ.showEs ? `<p class="small muted">${esc(es)}</p>` : ""}</div></div>`).join("")}</article>
    <section class="panel stack"><h3>¿Lo has entendido?</h3><p class="small muted">${s.q.length} preguntas de comprensión en inglés.</p>
      <button class="btn primary full" data-a="storyQuiz" data-v="${s.id}">Responder a las preguntas</button></section>
  </div>`;
};
function playStory(from = 0) {
  const s = STORIES.find(x => x.id === READ.id); const token = (READ.tok = (READ.tok || 0) + 1);
  const step = i => {
    if (!READ || READ.tok !== token || i >= s.s.length || VIEW.name !== "story") { if (READ && READ.tok === token) { READ.playing = -1; if (VIEW.name === "story") render(); } return; }
    READ.playing = i; document.querySelectorAll(".sent.on").forEach(e => e.classList.remove("on"));
    const el = $("#sent-" + i); if (el) { el.classList.add("on"); el.scrollIntoView({block:"center", behavior:RM() ? "auto" : "smooth"}); }
    say(s.s[i][0], null, () => setTimeout(() => step(i + 1), 350));
  };
  step(from);
}

/* =====================================================================
   FASE 2 · Test de nivel
   ===================================================================== */
// En los niveles A, una pregunta por parada; desde B1, una de cada dos, para que no se haga eterno
const PLC = PLACEMENT.filter((p, i) => /A/.test(UNITS[p.u].lvl) || (i - PLACEMENT.findIndex(x => !/A/.test(UNITS[x.u].lvl))) % 2 === 0);
function startPlacement() {
  const qs = PLC.map((p, i) => { const order = shuffle(p.o.map((_, j) => j)); return {type:"plc", stat:"plc", i, u:p.u, q:p.q, o:order.map(j => p.o[j]), a:order.indexOf(p.a)}; });
  startSession("Test de nivel", qs, {requeue:false, color:"var(--m5)", kind:"placement", onDone: () => {
    const res = SES.plc || []; let place = null;
    for (let k = 0; k < res.length; k++) { const win = res.slice(k, k + 3); if (!res[k].ok && win.filter(x => !x.ok).length >= 2) { place = res[k].u; break; } }
    if (place === null) place = res.length ? Math.min(UNITS.length - 1, res[res.length - 1].u + (res[res.length - 1].ok ? 1 : 0)) : 0;
    S.placed = {u:place, at:Date.now()};
    return {headline:"Tu parada: " + cityOf(UNITS[place]).n, msg:"", placement:place, cta:"Ver resultado"};
  }});
}
VIEWS.placed = () => {
  const p = VIEW.u; const u = UNITS[p]; const cur = unitIndex(currentUnit()); const c = cityOf(u);
  return `<div class="stack" style="--lc:${RC(u.route)};--rc:${RC(u.route)}">
    <section class="plate"><div class="plate-in"><div class="plate-main"><div class="grow"><div class="label">Test de nivel · tu parada</div><h1>${esc(c.n)}</h1><div class="plate-sub">Ruta ${u.route.num} · ${esc(u.route.name)} · ${u.lvl} · «${esc(u.name)}»</div></div>${stopArt(u, "art board-art")}</div></div></section>
    <p>${p === 0 ? "Lo mejor es empezar desde el principio, en Londres: así consolidas la base." : `Dominas lo anterior a <b>${esc(c.n)}</b> («${esc(u.name)}», ${esc(TOPIC[u.tid].title)}). Es ahí donde empiezas a fallar con frecuencia, así que es tu parada ideal.`}</p>
    ${p > cur ? `<button class="btn primary full" data-a="placeGo" data-v="${p}">Subir al tren en ${esc(c.n)}</button><p class="small muted">Las paradas anteriores se marcarán como superadas. Podrás repetir cualquiera cuando quieras.</p>`
      : `<p class="note small">Tu progreso ya está en esta parada o más adelante, así que no cambio nada.</p>`}
    <button class="btn full" data-a="tab" data-v="route">Ver el mapa</button>
  </div>`;
};

/* =====================================================================
   FASE 2 · Practicar (centro de entrenamiento)
   ===================================================================== */
VIEWS.practice = () => {
  const ne = Object.keys(S.errors).length;
  const card = (a, ic, t, d, extra = "") => `<button class="li" data-a="${a}"${extra}><span class="hub-ic">${ic}</span><span class="grow"><b>${t}</b><br><span class="small muted">${d}</span></span></button>`;
  return `<div class="stack">
    <div class="top"><div><div class="label">Training</div><h1>Practicar</h1></div></div>
    <div class="list">
      ${card("go", IC.gram, "Gramática por temas", `${DATA.grammar.length} temas con teoría, errores típicos y tests`, ' data-v="grammar"')}
      ${card("go", IC.verb, "Entrenador de verbos", "Irregulares, la -s, -ing y -ed; ve dónde fallas", ' data-v="verbs"')}
      ${card("go", IC.ear, "Comprensión auditiva", "Dictados y «¿qué has oído?» con voces británicas", ' data-v="listen"')}
      ${ne ? card("errors", IC.target, "Mis errores", `${ne} fallos guardados para repasar`) : ""}
      ${card("go", IC.mic, "Pronunciación", "Pares mínimos, schwa, th, -ed, letras mudas, acento y habla encadenada", ' data-v="pron"')}
      ${card("deck", IC.words, "Falsos amigos", "actually, embarrassed, carpet, library…: el mazo completo", ' data-v="falsefriends"')}
      ${card("go", IC.book, "Cultura inglesa", `${Object.keys(CULTURE).length} notas: colas, té, pubs, el NHS, los bank holidays…`, ' data-v="culture"')}
      ${card("plcIntro", IC.route, "Test de nivel", `${PLC.length} preguntas como máximo para encontrar tu parada`)}
      ${card("geoQuiz", IC.target, "Quiz de geografía", "Regiones y ciudades de tu ruta")}
      ${card("go", IC.spark, "Practicar en Claude", "Conversación libre, corrección de textos y ejercicios a tu medida", ' data-v="claude"')}
    </div>
  </div>`;
};
VIEWS.culture = () => `<div class="stack"><div class="top">${backBtn()}<div class="grow"><div class="label">English life</div><h1>Cultura inglesa</h1></div></div>
  ${UNITS.filter(u => CULTURE[u.id]).map(u => `<details class="culture" style="--lc:${RC(u.route)}"><summary><span class="label">${esc(cityOf(u).n)}</span><b>${esc(CULTURE[u.id].t)}</b></summary><p>${inline(CULTURE[u.id].b)}</p></details>`).join("")}</div>`;
VIEWS.plcIntro = () => `<div class="stack">
  <div class="top">${backBtn()}<div class="grow"><div class="label">Level test</div><h1>¿En qué parada te subes?</h1></div></div>
  <p>Son preguntas de gramática ordenadas de A1 a C1, de todas las líneas. El test termina solo cuando empiezas a fallar a menudo, así que suele durar entre 3 y 8 minutos.</p>
  <p class="small muted">No mires apuntes: si no sabes una respuesta, elige la que te suene mejor. El resultado nunca te hace retroceder.</p>
  <button class="btn primary full" data-a="plcStart">Empezar el test</button>
</div>`;
