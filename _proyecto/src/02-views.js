/* ---------- Vistas ---------- */
const VIEWS = {};
const EN_DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const EN_MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
function greeting() { const h = new Date().getHours(); return h >= 5 && h < 12 ? "Good morning" : h >= 12 && h < 18 ? "Good afternoon" : "Good evening"; }
function dueSummary() {
  const t = dayNum(); let due = 0, gdue = 0;
  for (const [k, s] of Object.entries(S.srs)) if (s.d <= t) { if (k.startsWith("g:")) gdue++; else if (item(k)) due++; }
  const newLeft = Math.max(0, S.settings.newPerDay - (S.newToday && S.newToday.d === dayKey() ? S.newToday.n : 0));
  return {due, gdue, nw: Math.min(newLeft, DATA.words.length - Object.keys(S.srs).filter(k => k.startsWith("w:")).length)};
}
function ring(v, max, color) {
  const r = 30, c = 2 * Math.PI * r, p = clamp(v / max, 0, 1);
  return `<svg width="76" height="76" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="${r}" fill="none" stroke="var(--sunk)" stroke-width="9"/><circle cx="38" cy="38" r="${r}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 38 38)"/><text x="38" y="43" text-anchor="middle" font-size="16" font-weight="800" fill="var(--ink)" font-family="Archivo,sans-serif">${Math.round(p * 100)}%</text></svg>`;
}

/* Panel de salidas: lo que toca hoy, con minutos estimados */
function stepMinutes(u, k) {
  if (k === "vocab") return Math.max(3, Math.round(unitKeys(u).length * 20 / 60));
  if (k === "theory") return 6;
  if (k === "practice") return Math.max(3, Math.round(TOPIC[u.tid].ex.length * 20 / 60));
  if (k === "talk") return 4;
  return 5;
}
function departures(u, next, ds) {
  const out = [];
  if (ds.due + ds.gdue + ds.nw) {
    const due = Math.min(ds.due, 20), g = Math.min(ds.gdue, 2);
    out.push({a:"review", t:"Repaso de hoy", min:Math.max(1, Math.round((due * 8 + g * 60 + ds.nw * 20) / 60)),
      d:[due && `${due} tarjeta${due > 1 ? "s" : ""}`, ds.nw && `${ds.nw} nueva${ds.nw > 1 ? "s" : ""}`, g && `${g} tema${g > 1 ? "s" : ""}`].filter(Boolean).join(" · ")});
  }
  if (!unitDone(u)) out.push({a:"ustep", v:u.id, k:next.k, t:`${cityOf(u).n}: ${next.t.toLowerCase()}`, d:next.d, min:stepMinutes(u, next.k)});
  const ne = Object.keys(S.errors).length;
  if (ne >= 3) out.push({a:"errors", t:"Mis errores", d:`${Math.min(ne, 15)} fallos para corregir`, min:Math.max(1, Math.round(Math.min(ne, 15) * 15 / 60))});
  return out;
}
const i18nGo = d => d.a === "review" ? "Empezar el repaso" : d.a === "errors" ? "Practicar mis errores" : "Continuar el trayecto";

/* Calendario de actividad (últimos 3 meses, semanas de lunes a domingo) */
const dayDate = n => new Date(n * 864e5);
function heatmap() {
  const today = dayNum(); const wd = (dayDate(today).getUTCDay() + 6) % 7;
  const start = today - wd - 12 * 7;             // 13 semanas completas
  const g = S.settings.goal || 60;
  let cols = "", months = "", lastM = -1, active = 0;
  for (let w = 0; w < 13; w++) {
    const first = dayDate(start + w * 7); const m = first.getUTCMonth();
    if (m !== lastM) months += `<span class="hm-m" style="grid-column:${w + 2}">${EN_MONTHS[m].slice(0, 3)}</span>`; lastM = m;
    for (let d = 0; d < 7; d++) {
      const n = start + w * 7 + d; const k = dayKey(n); const xp = S.days[k] || 0;
      if (n > today) { cols += `<i class="hm-c fut" style="grid-column:${w + 2};grid-row:${d + 2}"></i>`; continue; }
      if (xp) active++;
      const lvl = !xp ? 0 : xp < g * .5 ? 1 : xp < g ? 2 : xp < g * 1.5 ? 3 : 4;
      const dt = dayDate(n);
      cols += `<button class="hm-c l${lvl} ${n === today ? "today" : ""}" style="grid-column:${w + 2};grid-row:${d + 2}" data-a="hday" data-v="${dt.getUTCDate()} ${EN_MONTHS[dt.getUTCMonth()]}: ${xp} XP" aria-label="${dt.getUTCDate()} ${EN_MONTHS[dt.getUTCMonth()]}, ${xp} XP"></button>`;
    }
  }
  return `<div class="hm-wrap"><div class="between"><div class="label">Últimos 3 meses</div><span class="small muted num">${active} días activos</span></div>
    <div class="hm" role="group" aria-label="Calendario de actividad">${months}
      <span class="hm-d" style="grid-row:2">L</span><span class="hm-d" style="grid-row:4">X</span><span class="hm-d" style="grid-row:6">S</span>${cols}</div>
    <div class="hm-legend small muted"><span>Menos</span>${[0,1,2,3,4].map(l => `<i class="hm-c l${l}"></i>`).join("")}<span>Objetivo ×1,5</span></div></div>`;
}

VIEWS.today = () => {
  const now = new Date();
  const u = currentUnit(); const lv = {c:RC(u.route)};
  const st = unitSteps(u); const next = st.find(s => !uState(u).s[s.k]) || st[st.length - 1];
  const xpToday = S.days[dayKey()] || 0;
  const ds = dueSummary();
  const wordsM = DATA.words.reduce((n, _, i) => n + (mastery("w:" + i) === 2), 0);
  const topicsM = DATA.grammar.filter(t => S.grammar[t.id] && S.grammar[t.id].m).length;
  const dlgDone = DATA.dialogs.filter(d => S.dialogs[d.id]).length;
  const errs = Object.entries(S.errors).sort((a, b) => b[1].n - a[1].n).slice(0, 4);
  const onboard = !S.onboarded && GH.token && !GH.lastAt && GH.state === "connecting" ? `<section class="panel stack"><div><div class="label">Tu progreso</div><h2>Cargando tu progreso…</h2></div><p class="muted small">Un momento: estoy trayendo lo que tienes guardado en tu GitHub.</p></section>` : !S.onboarded ? `
    <section class="panel stack">
      <div><div class="label">Antes de empezar</div><h2>¿En qué parada te subes?</h2></div>
      <p class="muted small">Si ya tienes base, salta las paradas que dominas. Siempre podrás volver a cualquier unidad.</p>
      <div class="field"><label for="ob-name">Tu nombre (aparece en las conversaciones)</label><input id="ob-name" value="${esc(S.settings.name)}" placeholder="Por ejemplo: Dani"></div>
      <div class="stack" style="gap:8px">
        <button class="btn primary full" data-a="onboardTest">No sé mi nivel: hacer la prueba (5 min)</button>
        ${LEVELS.map((l, i) => { const u = UNITS.find(x => x.lvl === l); return !u ? "" : `<button class="btn full" data-a="onboard" data-v="${l}">${i ? `Ya tengo ${LEVELS[i - 1]}: subir en` : "Desde el principio: salir de"} ${esc(cityOf(u).es)} (${l})</button>`; }).join("")}
      </div>
    </section>` : "";
  const deps = departures(u, next, ds);
  const total = deps.reduce((a, d) => a + d.min, 0);
  const allDone = u === UNITS[UNITS.length - 1] && unitDone(u);
  return `
  <div class="stack">
    <div class="top">
      <div class="brand-row">${logo("logo today-logo")}<div class="grow"><div class="label">${EN_DAYS[now.getDay()]} ${now.getDate()} ${EN_MONTHS[now.getMonth()]}</div><h1>${greeting()}${S.settings.name ? ", " + esc(S.settings.name) : ""}!</h1></div></div>
      <button class="icon-btn" data-a="settings" aria-label="Ajustes">${IC.gear}</button>
    </div>
    ${syncBanner()}${onboard}
    <section class="board" data-l="${u.lvl}" style="--lc:${lv.c}" aria-label="Panel de salidas">
      <div class="bar" style="background:${lv.c}"></div>
      <div class="board-head"><span class="rbadge" style="--rc:${RC(u.route)}">${u.route.num}</span><span class="label">${esc(u.route.name)} · ${allDone ? "End of the line" : "Next stop"}</span>
        <span class="eta num" title="Tiempo estimado de la sesión de hoy">${IC.today}<b>${total}</b> min hoy</span></div>
      <div class="board-main">
        <div class="grow"><h1>${esc(cityOf(u).n)}</h1>
          <p class="board-sub">${esc(cityOf(u).reg)} · «${esc(u.name)}» · ${esc(TOPIC[u.tid].title)}</p></div>
        ${stopArt(u, "art board-art")}
      </div>
      <div class="deps" role="list">
        <div class="dep dep-h" aria-hidden="true"><span>Min</span><span>Destination</span><span>Plat.</span></div>
        ${deps.map((d, i) => `<button class="dep ${i === 0 ? "first" : ""}" role="listitem" data-a="${d.a}" ${d.v ? `data-v="${d.v}"` : ""} ${d.k ? `data-k="${d.k}"` : ""}>
          <span class="dep-t num">${d.min}'</span><span class="dep-d"><b>${esc(d.t)}</b><small>${esc(d.d)}</small></span><span class="dep-b num">${i + 1}</span></button>`).join("") ||
          `<div class="dep-empty">Nada pendiente hoy. Puedes leer una historia o repasar una parada.</div>`}
      </div>
      ${deps.length ? `<button class="btn board-cta" data-a="${deps[0].a}" ${deps[0].v ? `data-v="${deps[0].v}"` : ""} ${deps[0].k ? `data-k="${deps[0].k}"` : ""}>${i18nGo(deps[0])}</button>` : ""}
    </section>
    <section class="panel stack" style="gap:14px">
      <div class="goal">
        ${ring(xpToday, S.settings.goal, "var(--m2)")}
        <div class="grow">
          <div class="label">Objetivo diario</div>
          <p><b class="num">${xpToday}</b> <span class="muted">/ ${S.settings.goal} XP</span> · racha de <b class="num">${streak()}</b> ${streak() === 1 ? "día" : "días"}</p>
          <p class="small muted">${ds.due + ds.gdue ? `Te tocan ${ds.due} tarjetas${ds.gdue ? ` y ${ds.gdue} tema${ds.gdue > 1 ? "s" : ""} de gramática` : ""}` : "Nada pendiente de repaso"}${ds.nw ? ` · ${ds.nw} palabras nuevas` : ""}.</p>
        </div>
      </div>
      ${heatmap()}
      <button class="btn full" data-a="stats">Ver estadísticas y previsión</button>
    </section>
    <div class="stats">
      <div class="stat"><b>${wordsM}</b><span>de ${NW} palabras dominadas</span></div>
      <div class="stat"><b>${topicsM}</b><span>de ${DATA.grammar.length} temas de gramática</span></div>
      <div class="stat"><b>${dlgDone}</b><span>de ${DATA.dialogs.length} conversaciones</span></div>
    </div>
    ${errs.length ? `<section class="stack" style="gap:10px">
      <div class="between"><h3>Lo que más fallas</h3><button class="btn sm" data-a="errors">Practicar</button></div>
      <div class="list">${errs.map(([, e]) => `<div class="li"><div class="grow"><div class="small muted">${inline(e.t)}</div><div class="it">${esc(e.s)}</div></div><span class="chip">${e.n}×</span></div>`).join("")}</div>
    </section>` : ""}
    <p class="small muted num">${S.xp} XP en total</p>
  </div>`;
};

/* ---------- Estadísticas ---------- */
const TYPE_LBL = {pron:"Pronunciación", plc:"Test de nivel", mc:"Opción múltiple (vocabulario)", type:"Escribir en inglés", flip:"Tarjetas (Bien o Fácil)", "g-gap":"Huecos de gramática", "g-table":"Tablas de conjugación",
  "g-mc":"Gramática: elegir opción", "g-order":"Ordenar frases", "g-tr":"Traducir frases", dict:"Dictado", hear:"¿Qué has oído?", conj:"Entrenador de verbos", prq:"Pronunciación: reglas", story:"Comprensión lectora", geo:"Geografía", minpair:"Pares mínimos"};
function bestStreak() {
  const ks = Object.keys(S.days).filter(k => S.days[k]).sort(); let best = 0, cur = 0, prev = null;
  for (const k of ks) { const n = Math.round(Date.parse(k) / 864e5); cur = prev !== null && n === prev + 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = n; }
  return best;
}
function pace() {
  const now = Date.now(); const real = UNITS.filter(u => unitDone(u) && (S.units[u.id].best || 0) > 0);
  const stamped = real.filter(u => S.units[u.id].at).map(u => S.units[u.id].at);
  const firstDay = Object.keys(S.days).sort()[0];
  let span;
  if (stamped.length >= 2) span = (now - Math.min(...stamped)) / 864e5;
  else if (firstDay) span = (now - Date.parse(firstDay)) / 864e5;
  if (!real.length || !span) return null;
  const n = stamped.length >= 2 ? stamped.length : real.length;
  return n / Math.max(7, span);           // paradas por día
}
function weekBars() {
  const today = dayNum(); const wd = (dayDate(today).getUTCDay() + 6) % 7; const start = today - wd - 11 * 7;
  const weeks = Array.from({length:12}, (_, w) => { let n = 0; for (let d = 0; d < 7; d++) n += S.wl[dayKey(start + w * 7 + d)] || 0; return {n, d:dayDate(start + w * 7)}; });
  const max = Math.max(10, ...weeks.map(w => w.n)); const top = Math.ceil(max / 10) * 10;
  const W = 340, H = 150, L = 28, B = 22, bw = (W - L - 4) / 12;
  const y = v => 8 + (H - B - 8) * (1 - v / top);
  const grid = [0, top / 2, top].map(v => `<path d="M${L} ${y(v)}H${W}" stroke="var(--line)" stroke-width="1"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="var(--muted)">${v}</text>`).join("");
  const bars = weeks.map((w, i) => { const x = L + 4 + i * bw; const h = (H - B) - y(w.n);
    return `<g><title>Semana del ${w.d.getUTCDate()} ${EN_MONTHS[w.d.getUTCMonth()]}: ${w.n} palabras nuevas</title>${w.n ? `<rect x="${x + 3}" y="${y(w.n)}" width="${bw - 6}" height="${Math.max(2, h)}" rx="3" fill="var(--m2)"/>` : ""}
      ${i === 11 || w.n === Math.max(...weeks.map(z => z.n)) && w.n ? `<text x="${x + bw / 2}" y="${y(w.n) - 4}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--ink)">${w.n}</text>` : ""}
      ${i % 3 === 0 || i === 11 ? `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="10" fill="var(--muted)">${w.d.getUTCDate()}/${w.d.getUTCMonth() + 1}</text>` : ""}</g>`; }).join("");
  const total = weeks.reduce((a, w) => a + w.n, 0);
  return {svg:`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Palabras nuevas por semana, últimas 12 semanas" font-family="Archivo,sans-serif">${grid}${bars}</svg>`, total, avg: Math.round(weeks.slice(-4).reduce((a, w) => a + w.n, 0) / 4)};
}
function weakTopics() {
  const out = [];
  for (const t of DATA.grammar) {
    const ts = S.tstat[t.id], g = S.grammar[t.id] || {};
    const errs = Object.entries(S.errors).filter(([k]) => k.startsWith("gx:" + t.id + ":")).reduce((a, [, e]) => a + e.n, 0);
    let acc = null, n = 0;
    if (ts && ts[1] >= 4) { acc = ts[0] / ts[1]; n = ts[1]; } else if (g.best) acc = g.best;
    if (acc === null && !errs) continue;
    out.push({t, acc: acc === null ? .5 : acc, n, errs, score:(acc === null ? .5 : acc) - errs * .03});
  }
  return out.filter(x => x.acc < .95 || x.errs).sort((a, b) => a.score - b.score).slice(0, 5);
}
const fmtDate = d => `${d.getDate()} ${EN_MONTHS[d.getMonth()].slice(0, 3)}${d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : ""}`;
VIEWS.stats = () => {
  const types = Object.entries(S.stats).filter(([, a]) => a[1] > 0).sort((a, b) => b[1][1] - a[1][1]);
  const wb = weekBars(); const weak = weakTopics(); const rate = pace();
  const active = Object.values(S.days).filter(Boolean).length;
  const seen = Object.keys(S.srs).filter(k => !k.startsWith("g:")).length;
  const pred = LEVELS.filter(l => UNITS.some(u => u.lvl === l)).map(l => {
    const us = UNITS.filter(u => u.lvl === l); const done = us.filter(unitDone).length;
    const lastIdx = unitIndex(us[us.length - 1]); const remaining = UNITS.slice(0, lastIdx + 1).filter(u => !unitDone(u)).length;
    let when = "";
    if (done === us.length) when = `<span class="chip ok">Completado</span>`;
    else if (rate) { const days = Math.ceil(remaining / rate); const d = new Date(Date.now() + days * 864e5);
      when = `<span class="num"><b>${fmtDate(d)}</b><br><span class="small muted">${days < 14 ? `en ${days} días` : `en ${Math.round(days / 7)} semanas`}</span></span>`; }
    else when = `<span class="small muted">Sin datos aún</span>`;
    return `<div class="li"><span class="pill ${LV[l].code}">${l}</span><span class="grow"><span class="prog" style="display:block"><i style="width:${done / us.length * 100}%;background:${LV[l].c}"></i></span><span class="small muted num">${done}/${us.length} paradas</span></span><span style="text-align:right">${when}</span></div>`;
  }).join("");
  return `<div class="stack">
    <div class="top">${backBtn()}<div class="grow"><div class="label">Your journey</div><h1>Estadísticas</h1></div></div>
    <div class="stats four">
      <div class="stat"><b>${S.xp}</b><span>XP en total</span></div>
      <div class="stat"><b>${active}</b><span>días activos</span></div>
      <div class="stat"><b>${bestStreak()}</b><span>mejor racha</span></div>
      <div class="stat"><b>${seen}</b><span>tarjetas vistas</span></div>
    </div>
    <section class="stack" style="gap:10px"><h2>¿Cuándo llegas a cada nivel?</h2>
      <p class="small muted">${rate ? `A tu ritmo actual (${(rate * 7).toFixed(1).replace(".", ",")} paradas por semana).` : "Supera tu primera parada con el examen para calcular tu ritmo."}</p>
      <div class="list">${pred}</div></section>
    <section class="stack" style="gap:10px"><h2>Precisión por tipo de ejercicio</h2>
      ${types.length ? `<div class="list">${types.map(([k, a]) => { const p = Math.round(a[0] / a[1] * 100);
        return `<div class="li bar-row"><span class="grow"><span class="between"><span>${esc(TYPE_LBL[k] || k)}</span><b class="num">${p} %</b></span><span class="prog" style="display:block;margin-top:6px"><i style="width:${p}%;background:${p >= 80 ? "var(--ok)" : p >= 60 ? "var(--m3)" : "var(--bad)"}"></i></span><span class="small muted num">${a[1]} respuestas</span></span></div>`; }).join("")}</div>`
        : `<p class="empty panel">A partir de ahora la app anota cada respuesta. Haz un repaso y aquí verás en qué tipo de ejercicio fallas más.</p>`}</section>
    <section class="stack" style="gap:10px"><div class="between"><h2>Palabras nuevas por semana</h2><span class="small muted num">media: ${wb.avg}/sem.</span></div>
      <div class="panel">${wb.total ? wb.svg : `<p class="empty">Se registran desde esta versión. Aprende palabras nuevas en el repaso diario para ver tu curva.</p>`}</div></section>
    <section class="stack" style="gap:10px"><h2>Temas más débiles</h2>
      ${weak.length ? `<div class="list">${weak.map(w => `<button class="li" data-a="topic" data-v="${w.t.id}"><span class="pill ${LV[w.t.lvl].code}">${w.t.lvl}</span><span class="grow"><b>${esc(w.t.title)}</b><br><span class="small muted num">${Math.round(w.acc * 100)} % de aciertos${w.errs ? ` · ${w.errs} errores pendientes` : ""}</span></span><span class="chip">Repasar</span></button>`).join("")}</div>`
        : `<p class="empty panel">Todavía no hay temas flojos. Haz tests de gramática y aparecerán aquí los que más te cuestan.</p>`}</section>
  </div>`;
};

VIEWS.route = () => {
  const j = journey(); const sel = ROUTES.find(r => r.id === MAPSEL);
  return `<div class="stack">
    <div class="top"><div><div class="label">England by train</div><h1>Tu ruta por Inglaterra</h1></div></div>
    <div class="stats">
      <div class="stat"><b class="num">${j.cities}<small>/ ${UNITS.length}</small></b><span>ciudades recorridas</span></div>
      <div class="stat"><b class="num">${j.regions}<small>/ ${ALL_REGIONS.length}</small></b><span>regiones visitadas</span></div>
      <div class="stat"><b class="num">${j.km.toLocaleString("es-ES")}</b><span>km de viaje</span></div>
    </div>
    <div class="chips-row" role="group" aria-label="Elegir ruta">
      <button class="rchip all" aria-pressed="${!sel}" data-a="mapSel" data-v="">Toda Inglaterra</button>
      ${ROUTES.map(r => `<button class="rchip" style="--rc:${RC(r)}" aria-pressed="${sel === r}" data-a="mapSel" data-v="${r.id}"><span class="rbadge">${r.num}</span>${esc(r.name)}</button>`).join("")}
    </div>
    <div class="map-wrap" id="mapwrap">${mapSVG()}<span class="map-hint">${sel ? "Toca una ciudad para conocerla" : "Toca una ruta para acercarte"}</span></div>
    ${sel ? routePanel(sel) : routesList()}
    <div class="route-tools"><button class="btn" data-a="geoQuiz">Quiz de geografía</button><button class="btn" data-a="plcIntro">Test de nivel</button></div>
  </div>`;
};
function routesList() {
  const cur = currentUnit();
  return `<div class="list">${ROUTES.map(r => { const us = routeUnits(r); const d = us.filter(unitDone).length;
    return `<button class="li" data-a="mapSel" data-v="${r.id}" style="--rc:${RC(r)}"><span class="rbadge">${r.num}</span>
      <span class="grow"><b>${esc(r.name)}</b> <span class="small muted">· ${esc(r.tag)}</span><br><span class="small muted">${esc(andJoin(r.regions))} · ${r.stops.map(c => esc(CITY[c].n)).join(" – ")}</span></span>
      ${d === us.length ? `<span class="chip ok">Completada</span>` : cur.route === r ? `<span class="chip">En curso · ${d}/${us.length}</span>` : `<span class="chip num">${r.lvl} · ${d}/${us.length}</span>`}</button>`; }).join("")}</div>`;
}
function routePanel(r) {
  const us = routeUnits(r); const d = us.filter(unitDone).length; const cur = currentUnit();
  const km = r.legs.reduce((a, l) => a + l.km, 0); const ri = ROUTES.indexOf(r);
  return `<section class="stack" style="--rc:${RC(r)};--lc:${RC(r)};gap:12px">
    <div class="row" style="flex-wrap:nowrap;align-items:flex-start"><span class="rbadge lg">${r.num}</span><div class="grow"><div class="label">Ruta ${r.num} · ${esc(r.tag)}</div><h2>${esc(r.name)}</h2></div><span class="pill ${LV[r.lvl].code}">${r.lvl}</span></div>
    <p class="muted">${esc(r.desc)}</p>
    <div class="row">${r.regions.map(g => `<span class="chip">${esc(g)}</span>`).join("")}<span class="chip num">${r.stops.length} ciudades · ${km} km</span>${d === us.length ? `<span class="chip ok">Completada</span>` : `<span class="chip num">${d}/${us.length} recorridas</span>`}</div>
    <div class="stations">${us.map(u => {
      const dn = unitDone(u), open = unitUnlocked(u), c = u === cur && !dn; const n = unitSteps(u).filter(x => uState(u).s[x.k]).length, tot = unitSteps(u).length;
      return `<button class="station ${dn ? "done" : ""} ${c ? "current" : ""} ${open ? "" : "locked"}" data-a="unit" data-v="${u.id}">
        <span class="st-track"><span class="st-dot">${dn ? IC.check : ""}</span></span>
        ${stopArt(u, "art st-art")}
        <span class="grow"><span class="st-name">${esc(cityOf(u).n)}</span><br><span class="st-sub">«${esc(u.name)}» · ${esc(TOPIC[u.tid].title)}</span></span>
        <span class="chip num">${open ? `${n}/${tot}` : "cerrada"}</span></button>`; }).join("")}</div>
    ${ri < ROUTES.length - 1 ? `<p class="leg-info">${IC.route}<span>${esc(MAP.transfers[ri].info)} Sigue en la ruta ${ROUTES[ri + 1].num}, ${esc(ROUTES[ri + 1].name)}.</span></p>` : `<p class="leg-info">${IC.route}<span>Final de trayecto: es la última ruta. Al terminarla habrás recorrido las nueve regiones de Inglaterra.</span></p>`}
  </section>`;
}

/* ---------- Mapa SVG ---------- */
let MAPSEL = null, MAPVB = null, MAPANIM = 0, JUST = null;
function fitBox(bb, w, h, pad = .14, minW = 240) {
  const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
  let bw = Math.max((bb[2] - bb[0]) * (1 + 2 * pad), minW), bh = Math.max((bb[3] - bb[1]) * (1 + 2 * pad), minW * .7);
  if (bw / bh > w / h) bh = bw * h / w; else bw = bh * w / h;
  return [cx - bw / 2, cy - bh / 2, bw, bh];
}
const LBL = {r:[10, 4.5, "start"], l:[-10, 4.5, "end"], t:[0, -11, "middle"], b:[0, 19, "middle"]};
function legMid(pts) {
  let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let t = L / 2; for (let i = 0; i < seg.length; i++) { if (t <= seg[i]) { const k = t / seg[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } t -= seg[i]; }
  return pts[0];
}
function mapSVG() {
  const sel = ROUTES.find(r => r.id === MAPSEL); const cur = currentUnit();
  const hl = new Set(sel ? sel.regions : []);
  const vb = MAPVB || [MAP.home[0], MAP.home[1], MAP.home[2] - MAP.home[0], MAP.home[3] - MAP.home[1]];
  const P = pts => pts.map(p => p.join(",")).join(" ");
  const sc = (x, y, inner, cls = "", extra = "") => `<g class="sc ${cls}" data-x="${x}" data-y="${y}" ${extra}>${inner}</g>`;
  let o = `<svg id="map" viewBox="${vb.join(" ")}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa de Inglaterra con las rutas de tren">`;
  o += `<rect x="-3000" y="-3000" width="7000" height="7000" fill="var(--sea)"/>`;
  o += `<path class="m-neigh" d="${MAP.neigh}" vector-effect="non-scaling-stroke" stroke-width=".7"/>`;
  o += MAP.regions.map(g => `<path class="m-reg ${hl.has(g.n) ? "hl" : ""}"${hl.has(g.n) ? ` style="--rc:${RC(sel)}"` : ""} d="${g.d}" vector-effect="non-scaling-stroke" stroke-width=".8"/>`).join("");
  if (sel) o += MAP.regions.map(g => sc(g.l[0], g.l[1], `<text class="m-regl" font-size="9.5" y="3">${esc(g.n)}</text>`)).join("");
  o += MAP.seas.map(m => sc(m.xy[0], m.xy[1], `<text class="m-sea" font-size="13">${esc(m.n)}</text>`)).join("");
  o += MAP.transfers.map(t => `<polyline class="m-tr" points="${P(t.pts)}" vector-effect="non-scaling-stroke" stroke-width="2.2"/>`).join("");
  ROUTES.forEach(r => { const us = routeUnits(r);
    o += `<g class="m-route ${sel && sel !== r ? "dim" : ""}" style="--rc:${RC(r)}" data-a="mapSel" data-v="${r.id}">`;
    o += r.legs.map(l => `<polyline class="m-case" points="${P(l.pts)}" vector-effect="non-scaling-stroke" stroke-width="${unitDone(us[r.legs.indexOf(l) + 1]) ? 8.5 : 6.5}"/>`).join("");
    o += r.legs.map((l, i) => { const dn = unitDone(us[i + 1]); const just = JUST === us[i + 1].id;
      return `<polyline class="m-leg ${dn ? "" : "todo"} ${l.sea ? "sea" : ""}" ${just ? `id="m-just"` : ""} data-pts="${just ? P(l.pts) : ""}" points="${P(l.pts)}" vector-effect="non-scaling-stroke" stroke-width="${dn ? 5 : 3.5}"/>`; }).join("");
    o += `</g>`; });
  UNITS.forEach(u => { const c = cityOf(u); const dn = unitDone(u); const isCur = u === cur && !dn;
    o += sc(c.xy[0], c.xy[1], `<circle class="m-hit" r="15"/>${isCur ? `<circle class="m-halo" r="13"/>` : ""}<circle class="m-st ${dn ? "done" : ""}" r="${isCur ? 6.5 : 5}"/>`,
      `m-stg ${sel && sel !== u.route ? "dim" : ""}`, `style="--rc:${RC(u.route)}" data-a="mapCity" data-v="${u.id}" role="button" aria-label="${esc(c.n)}"`); });
  // Número de cada ruta: en el tramo más despejado, lejos de ciudades y de otros números
  const spots = [], far = (m, ps) => Math.min(...ps.map(q => Math.hypot(q[0] - m[0], q[1] - m[1])));
  ROUTES.forEach(r => { const all = UNITS.map(u => cityOf(u).xy);
    const m = r.legs.map(l => legMid(l.pts)).map(m => [m, Math.min(far(m, all) * 1.6, spots.length ? far(m, spots) : 1e9, 60)]).reduce((a, b) => b[1] > a[1] ? b : a)[0]; spots.push(m);
    o += sc(m[0].toFixed(1), m[1].toFixed(1), `<circle r="11"/><text>${r.num}</text>`, `m-badge ${sel && sel !== r ? "dim" : ""}`, `style="--rc:${RC(r)}" data-a="mapSel" data-v="${r.id}" role="button" aria-label="Ruta ${r.num}: ${esc(r.name)}"`); });
  UNITS.forEach(u => { if (sel ? u.route !== sel : u !== cur) return; const c = cityOf(u); const [dx, dy, an] = LBL[c.lbl] || LBL.r;
    o += sc(c.xy[0], c.xy[1], `<text class="m-lbl" x="${dx}" y="${dy}" text-anchor="${an}" font-size="${u === cur ? 13.5 : 12.5}">${esc(c.n)}</text>`, "", `pointer-events="none"`); });
  return o + `</svg>`;
}
function mapApply(vb) {
  const svg = $("#map"); if (!svg) return;
  MAPVB = vb; svg.setAttribute("viewBox", vb.map(v => v.toFixed(2)).join(" "));
  const s = Math.max(vb[2] / (svg.clientWidth || 1), vb[3] / (svg.clientHeight || 1)).toFixed(4);
  svg.querySelectorAll(".sc").forEach(g => g.setAttribute("transform", `translate(${g.dataset.x} ${g.dataset.y}) scale(${s})`));
}
function mapTarget() {
  const svg = $("#map"); const w = svg.clientWidth, h = svg.clientHeight; const sel = ROUTES.find(r => r.id === MAPSEL);
  return sel ? fitBox(sel.bbox, w, h, .24) : fitBox(MAP.home, w, h, .015, 0);
}
function mapInit() {
  const svg = $("#map"); if (!svg || !svg.clientWidth) return;
  mapApply(MAPVB || fitBox(MAP.home, svg.clientWidth, svg.clientHeight, .015, 0));
  const from = MAPVB, to = mapTarget(); cancelAnimationFrame(MAPANIM);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { mapApply(to); return drawJust(); }
  const t0 = performance.now(), D = 700;
  const step = now => { const k = Math.min(1, (now - t0) / D); const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    mapApply(from.map((v, i) => v + (to[i] - v) * e)); if (k < 1) MAPANIM = requestAnimationFrame(step); else drawJust(); };
  MAPANIM = requestAnimationFrame(step);
}
/* Dibuja poco a poco el tramo recién recorrido */
function drawJust() {
  const el = $("#m-just"); JUST = null; if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const pts = el.dataset.pts.split(" ").map(p => p.split(",").map(Number));
  const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  const t0 = performance.now(), D = 1100;
  const step = now => { const k = Math.min(1, (now - t0) / D); let t = L * (1 - Math.pow(1 - k, 2)); const out = [pts[0]];
    for (let i = 0; i < seg.length; i++) { if (t >= seg[i]) { out.push(pts[i + 1]); t -= seg[i]; } else { const f = t / seg[i]; out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]); break; } }
    el.setAttribute("points", out.map(p => p.join(",")).join(" ")); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function citySheet(u) {
  const c = cityOf(u), r = u.route, open = unitUnlocked(u), dn = unitDone(u);
  const nx = r.legs[u.stopIdx]; const nxc = nx && cityOf(routeUnits(r)[u.stopIdx + 1]);
  sheet(`<div class="between"><span class="row" style="gap:8px;--rc:${RC(r)}"><span class="rbadge">${r.num}</span><span class="label">${esc(r.name)} · parada ${u.stopIdx + 1} de ${r.stops.length}</span></span><button class="icon-btn" data-a="closeSheet" aria-label="Cerrar">${IC.close}</button></div>
    <section class="plate"><div class="plate-in"><div class="label">${esc(c.reg)}</div><h1>${esc(c.n)}</h1>${c.es !== c.n ? `<div class="plate-sub">En español: ${esc(c.es)}</div>` : ""}</div></section>
    <p class="city-fact">${inline(c.fact)}</p>
    ${nx ? `<p class="leg-info">${IC.route}<span><b>Hacia ${esc(nxc.n)}:</b> ${esc(nx.info)} · ${nx.km} km</span></p>` : ""}
    <div class="panel tight between"><span class="grow"><span class="small muted">Lección de esta parada</span><br><b>«${esc(u.name)}»</b> · ${esc(TOPIC[u.tid].title)}</span>${dn ? `<span class="chip ok">Superada</span>` : open ? `<span class="chip">Abierta</span>` : `<span class="chip">Cerrada</span>`}</div>
    ${open ? `<button class="btn primary" data-a="unit" data-v="${u.id}">${dn ? "Repasar la parada" : "Ir a la parada"}</button>` : `<button class="btn" data-a="unit" data-v="${u.id}">Ver la parada (examen para saltar aquí)</button>`}`);
}

VIEWS.unit = () => {
  const u = UNITS.find(x => x.id === VIEW.id); const open = unitUnlocked(u);
  const steps = unitSteps(u); const us = uState(u); const r = u.route, c = cityOf(u);
  return `<div class="stack" style="--lc:${RC(r)};--rc:${RC(r)}">
    <div class="top">${backBtn()}<span class="row" style="gap:8px"><span class="pill ${LV[u.lvl].code}">${u.lvl}</span><span class="rbadge">${r.num}</span></span></div>
    <section class="plate"><div class="plate-in"><div class="plate-main"><div class="grow"><div class="label">Ruta ${r.num} · ${esc(r.name)} · parada ${u.stopIdx + 1} de ${r.stops.length}</div><h1>${esc(c.n)}</h1><div class="plate-sub">${esc(c.reg)} · «${esc(u.name)}» · ${esc(TOPIC[u.tid].title)}</div></div>${stopArt(u, "art board-art")}</div></div></section>
    <details class="panel tight"><summary class="small" style="cursor:pointer;font-weight:650">Sobre ${esc(c.es)}</summary><p class="city-fact" style="margin-top:8px">${inline(c.fact)}</p>${r.legs[u.stopIdx] ? `<p class="leg-info" style="margin-top:8px">${IC.route}<span><b>Hacia ${esc(cityOf(routeUnits(r)[u.stopIdx + 1]).n)}:</b> ${esc(r.legs[u.stopIdx].info)}</span></p>` : ""}</details>
    ${open ? `<div class="steps">${steps.map((s, i) => {
      const ok = us.s[s.k]; const av = stepAvailable(u, s.k);
      return `<button class="step ${ok ? "ok" : ""}" data-a="ustep" data-v="${u.id}" data-k="${s.k}" ${av ? "" : "disabled"}>
        <span class="n">${ok ? IC.check.replace('stroke-width="3.2"', 'stroke-width="3.2" width="14" height="14"') : i + 1}</span>
        <span class="grow"><b>${s.t}</b><br><span class="small muted">${esc(s.d)}</span></span>${av ? "" : `<span class="muted" style="width:18px">${IC.lock}</span>`}</button>`; }).join("")}</div>
      ${us.done ? `<p class="small muted">Parada superada${us.best ? ` con un ${Math.round(us.best * 100)} %` : ""}. Puedes repetir cualquier paso.</p>` : ""}
      ${CULTURE[u.id] ? `<details class="culture" ${us.done ? "" : "open"}><summary><span class="label">Nota cultural</span><b>${esc(CULTURE[u.id].t)}</b></summary><p>${inline(CULTURE[u.id].b)}</p></details>` : ""}`
    : `<section class="panel stack"><h3>Parada cerrada</h3><p class="muted">Termina la parada anterior o, si ya dominas lo anterior, haz el examen de esta parada para saltar hasta aquí.</p><button class="btn primary" data-a="ustep" data-v="${u.id}" data-k="exam">Examen para saltar aquí</button></section>`}
  </div>`;
};

/* Palabras */
VIEWS.vocab = () => {
  const seg = VIEW.seg || "decks";
  const segs = [["decks","Mazos"],["k1000",`${NW} palabras`],["mine","Mis tarjetas"]];
  let body = "";
  if (seg === "decks") {
    body = (S.aiDecks.length ? `<section class="stack" style="gap:8px"><div class="row"><span class="label">Creados con Claude</span></div><div class="list">${S.aiDecks.map(d => {
        const ks = aiDeckKeys(d.id); const m = ks.filter(k => mastery(k) === 2).length;
        return `<button class="li" data-a="aiDeck" data-v="${d.id}"><span class="grow"><b>${esc(d.title)}</b><br><span class="small muted num">${d.lvl} · ${ks.length} tarjetas · ${m} dominadas</span></span><span style="width:70px" class="prog"><i style="width:${(m / ks.length) * 100}%"></i></span></button>`; }).join("")}</div></section>` : "") +
      LEVELS.map(l => {
      const ds = DATA.decks.filter(d => d.lvl === l); if (!ds.length) return "";
      return `<section class="stack" style="gap:8px"><div class="row"><span class="pill ${LV[l].code}">${l}</span></div><div class="list">${ds.map(d => {
        const ks = deckKeys(d.id); const seen = ks.filter(k => S.srs[k]).length; const m = ks.filter(k => mastery(k) === 2).length;
        return `<button class="li" data-a="deck" data-v="${d.id}"><span class="grow"><b>${esc(d.title)}</b><br><span class="small muted num">${ks.length} tarjetas · ${seen} vistas · ${m} dominadas</span></span><span style="width:70px" class="prog"><i style="width:${(m / ks.length) * 100}%;background:${LV[l].c}"></i></span></button>`; }).join("")}</div></section>`;
    }).join("");
  } else if (seg === "k1000") {
    const m = DATA.words.reduce((n, _, i) => n + (mastery("w:" + i) === 2), 0);
    const q = VIEW.q || "";
    let list = "";
    if (q.trim()) {
      const nq = stripAcc(norm(q));
      const hits = DATA.words.map((w, i) => [w, i]).filter(([w]) => stripAcc(norm(w[0])).includes(nq) || stripAcc(norm(w[1])).includes(nq)).slice(0, 40);
      list = `<div class="list">${hits.map(([w, i]) => wordRow("w:" + i)).join("") || `<div class="empty">Sin resultados</div>`}</div>`;
    }
    body = `<section class="panel"><div class="between"><div><div class="label">Palabras dominadas</div><h2 class="num">${m} / ${NW}</h2></div><span class="chip">3 aciertos espaciados = dominada</span></div><div class="prog" style="margin-top:12px"><i style="width:${m / NW * 100}%"></i></div></section>
      <input class="search" id="wsearch" placeholder="Buscar en inglés o español" value="${esc(q)}" data-a-input="wsearch">
      ${list || `<div class="blocks">${Array.from({length:Math.ceil(NW / 50)}, (_, b) => {
        const ks = wordKeys(b * 50, 50); const mm = ks.filter(k => mastery(k) === 2).length; const seen = ks.filter(k => S.srs[k]).length;
        return `<button class="block" data-a="block" data-v="${b}"><b>${b * 50 + 1}–${b * 50 + 50}</b><div class="small muted it" style="margin:2px 0 8px">${esc(DATA.words[b * 50][0])}, ${esc((DATA.words[b * 50 + 1] || [""])[0])}…</div><div class="prog"><i style="width:${mm * 2}%"></i></div><div class="small muted num" style="margin-top:4px">${mm} dominadas · ${seen} vistas</div></button>`; }).join("")}</div>`}`;
  } else {
    const ks = S.custom.map(c => "u:" + c.id);
    body = `<section class="panel stack"><h3>Añadir tarjeta</h3>
      <div class="field"><label for="cu-it">Inglés</label><input id="cu-it" placeholder="Ej.: fingers crossed" autocomplete="off"></div>
      <div class="field"><label for="cu-es">Español</label><input id="cu-es" placeholder="Ej.: mucha suerte" autocomplete="off"></div>
      <button class="btn primary" data-a="addCustom">Añadir</button>
      <details><summary class="small">Pegar una lista (por ejemplo, la que te haga Claude)</summary><div class="field" style="margin-top:8px"><label for="cu-list">Una tarjeta por línea: inglés | español | ejemplo | traducción</label><textarea id="cu-list" rows="4"></textarea></div><button class="btn sm" data-a="addList" style="margin-top:8px">Añadir la lista</button></details></section>
      ${ks.length ? `${studyModes("mine", "")}<div class="list">${ks.map(k => wordRow(k, true)).join("")}</div>` : `<p class="empty">Aquí aparecerán las palabras que añadas a mano o tocando una palabra en las conversaciones.</p>`}`;
  }
  return `<div class="stack"><div class="top"><div><div class="label">Vocabulario</div><h1>Palabras</h1></div></div>
    <div class="seg" role="group" aria-label="Tipo de vocabulario">${segs.map(([k, t]) => `<button aria-pressed="${seg === k}" data-a="vseg" data-v="${k}">${t}</button>`).join("")}</div>${body}</div>`;
};
function wordRow(k, del = false) {
  const it = item(k); if (!it) return "";
  return `<div class="word"><span class="mdot l${mastery(k)}" title="${["Nueva","Aprendiendo","Dominada"][mastery(k)]}"></span><span class="grow"><span class="it">${esc(it.it)}</span><br><span class="es">${esc(it.es)}${it.pos ? ` · ${POS[it.pos] || ""}` : ""}</span>${it.exIt ? `<span class="wex"><span class="it">${esc(it.exIt)}</span> <span class="muted">${esc(it.exEs || "")}</span></span>` : ""}</span>${speakBtn(it.it)}${del ? `<button class="icon-btn ghost" data-a="delCustom" data-v="${k.split(":")[1]}" aria-label="Borrar">${IC.close}</button>` : ""}</div>`;
}
function studyModes(kind, id) {
  return `<div class="modes">
    <button class="btn" data-a="study" data-kind="${kind}" data-v="${id}" data-m="learn">Aprender nuevas</button>
    <button class="btn" data-a="study" data-kind="${kind}" data-v="${id}" data-m="flip">Tarjetas</button>
    <button class="btn" data-a="study" data-kind="${kind}" data-v="${id}" data-m="mc">Opción múltiple</button>
    <button class="btn" data-a="study" data-kind="${kind}" data-v="${id}" data-m="type">Escribir en inglés</button></div>`;
}
VIEWS.deck = () => {
  const d = DECK[VIEW.id]; const ks = deckKeys(d.id);
  return `<div class="stack"><div class="top">${backBtn()}<span class="pill ${LV[d.lvl].code}">${d.lvl}</span></div>
    <div><div class="label">Mazo</div><h1>${esc(d.title)}</h1></div>
    ${studyModes("deck", d.id)}
    <div class="list">${ks.map(k => { const it = item(k); return `<div class="word"><span class="mdot l${mastery(k)}"></span><span class="grow"><span class="it">${esc(it.it)}</span><br><span class="es">${esc(it.es)}</span><br><span class="small muted it">${esc(it.exIt)}</span></span>${speakBtn(it.it)}</div>`; }).join("")}</div></div>`;
};
VIEWS.block = () => {
  const b = +VIEW.id; const ks = wordKeys(b * 50, 50);
  return `<div class="stack"><div class="top">${backBtn()}<span class="chip num">${ks.filter(k => mastery(k) === 2).length}/50 dominadas</span></div>
    <div><div class="label">Las ${NW} más usadas</div><h1 class="num">Palabras ${b * 50 + 1}–${b * 50 + 50}</h1></div>
    ${studyModes("block", b)}
    <div class="list">${ks.map(k => wordRow(k)).join("")}</div></div>`;
};

/* Gramática */
VIEWS.grammar = () => `<div class="stack"><div class="top"><div><div class="label">Grammar</div><h1>Gramática por temas</h1></div></div>
  <p class="muted">Ordenados por dificultad. Un tema queda <b>dominado</b> al superar su test con un 85 %, y volverá al repaso más adelante para que no se te olvide.</p>
  ${LEVELS.filter(l => DATA.grammar.some(t => t.lvl === l)).map(l => `<section class="stack" style="gap:8px"><div class="row"><span class="pill ${LV[l].code}">${l}</span><span class="label">${LV[l].name}</span></div>
    <div class="list">${DATA.grammar.filter(t => t.lvl === l).map(t => { const g = S.grammar[t.id] || {};
      return `<button class="li" data-a="topic" data-v="${t.id}"><span class="grow"><b>${esc(t.title)}</b><br><span class="small muted">${esc(t.sub)}</span></span>${g.m ? `<span class="chip ok">Dominado</span>` : g.best ? `<span class="chip num">${Math.round(g.best * 100)} %</span>` : g.read ? `<span class="chip">Leído</span>` : ""}</button>`; }).join("")}</div></section>`).join("")}</div>`;
VIEWS.topic = () => {
  const t = TOPIC[VIEW.id]; const g = S.grammar[t.id] || {};
  return `<div class="stack"><div class="top">${backBtn()}<span class="pill ${LV[t.lvl].code}">${t.lvl}</span></div>
    <div><div class="label">${esc(t.sub)}</div><h1>${esc(t.title)}</h1></div>
    <article class="doc">${renderBody(t.body)}</article>
    ${t.err.length ? `<section class="errs"><h3>Errores típicos de hispanohablantes</h3><ul style="margin:0;padding-left:20px">${t.err.map(e => `<li>${inline(e)}</li>`).join("")}</ul></section>` : ""}
    <section class="panel stack"><div class="between"><h3>Demuestra que lo dominas</h3>${g.m ? `<span class="chip ok">Dominado</span>` : g.best ? `<span class="chip num">Mejor: ${Math.round(g.best * 100)} %</span>` : ""}</div>
      <p class="small muted">${t.ex.length} ejercicios: huecos, tablas, opción múltiple, ordenar y traducir.</p>
      <div class="modes"><button class="btn" data-a="gpractice" data-v="${t.id}">Practicar todo</button><button class="btn primary" data-a="gtest" data-v="${t.id}">Test de dominio</button></div></section>
    ${VIEW.fromUnit ? `<button class="btn primary full" data-a="theoryDone" data-v="${VIEW.fromUnit}">Lo he leído: seguir con la práctica</button>` : ""}
  </div>`;
};

/* Conversar */
const ROLE_INIT = name => name.replace(/^(The |Mrs? |Ms |Dr |Professor )/i, "").slice(0, 1).toUpperCase();
VIEWS.talk = () => `<div class="stack"><div class="top"><div><div class="label">Conversation</div><h1>Hablar</h1></div></div>${podCard()}
  <button class="li panel" data-a="go" data-v="claude"><span class="hub-ic">${IC.spark}</span><span class="grow"><b>Practicar en Claude</b><br><span class="small muted">Conversación libre, correcciones y ejercicios a tu medida: copias un mensaje preparado y lo pegas en un chat</span></span></button>
  ${LEVELS.map(l => { const ds = DATA.dialogs.filter(d => d.lvl === l); if (!ds.length) return "";
    return `<section class="stack" style="gap:8px"><div class="row"><span class="pill ${LV[l].code}">${l}</span><span class="label">Situaciones guiadas</span></div><div class="list">${ds.map(d => `
      <button class="li" data-a="dialog" data-v="${d.id}" style="--lc:${LV[l].c}"><span class="avatar">${ROLE_INIT(d.who)}</span><span class="grow"><b>${esc(d.title)}</b><br><span class="small muted">${esc(d.who)} · ${esc(d.role)} · ${d.reg === "formal" ? "trato formal" : "trato informal"}</span></span>${S.dialogs[d.id] ? `<span class="chip ok">Hecha</span>` : ""}</button>`).join("")}</div></section>`; }).join("")}
</div>`;
