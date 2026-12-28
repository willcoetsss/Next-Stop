/* ---------- Entrenador de verbos: irregulares, -ed, -s y -ing ---------- */
const VREG = [["work","trabajar"],["live","vivir"],["study","estudiar"],["stop","parar"],["play","jugar, tocar"],["try","intentar"],["plan","planear"],["travel","viajar"],["carry","llevar, cargar"],["watch","ver, mirar"],["like","gustar"],["need","necesitar"],["want","querer"],["enjoy","disfrutar"],["arrive","llegar"],["decide","decidir"],["marry","casarse con"],["prefer","preferir"],["finish","terminar"],["miss","perder, echar de menos"],["fix","arreglar"],["wash","lavar"],["help","ayudar"],["open","abrir"],["happen","ocurrir"],["visit","visitar"],["worry","preocuparse"],["cry","llorar"],["stay","quedarse"],["chat","charlar"],["cancel","cancelar"],["apologise","disculparse"],["use","usar"],["cook","cocinar"],["walk","andar"],["answer","responder"],["listen","escuchar"],["drop","dejar caer"],["hurry","darse prisa"],["change","cambiar"]];
const VERB = {}; IRREG.forEach(([v, p, pp, es]) => VERB[v] = {v, es, irr:1, p:p.split("/"), pp:pp.split("/")}); VREG.forEach(([v, es]) => VERB[v] = VERB[v] || {v, es});
const DOUBLE = new Set("stop plan prefer chat drop travel cancel begin cut forget get hit let put quit run set shut sit swim win".split(" "));
const third = v => v === "be" ? "is" : v === "have" ? "has" : /(s|x|z|ch|sh|o)$/.test(v) ? v + "es" : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + "ies" : v + "s";
const ing = v => v === "be" ? "being" : /ie$/.test(v) ? v.slice(0, -2) + "ying" : /ee$/.test(v) ? v + "ing" : /e$/.test(v) ? v.slice(0, -1) + "ing" : DOUBLE.has(v) ? v + v.slice(-1) + "ing" : v + "ing";
const ed = v => /e$/.test(v) ? v + "d" : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + "ied" : DOUBLE.has(v) ? v + v.slice(-1) + "ed" : v + "ed";
const pastOf = v => VERB[v].p || [ed(v)], partOf = v => VERB[v].pp || [ed(v)];
const TENSES = {past:"Pasado", part:"Participio", third:"he / she / it", ing:"Forma en -ing"};
const TENSE_LVL = {past:"A2", part:"B1", third:"A1", ing:"A2"};
const TENSE_HINT = {past:"Yesterday I…", part:"I have…", third:"Every day she…", ing:"Right now they are…"};
const VGROUPS = {irr:"Irregulares", reg:"Regulares"};
const vform = (v, t) => t === "past" ? pastOf(v) : t === "part" ? partOf(v) : t === "third" ? [third(v)] : [ing(v)];
function verbTable(v) {
  return `<div class="tbl"><table><tbody>${Object.entries(TENSES).map(([t, n]) => `<tr><td>${n}</td><td class="it">${esc(vform(v, t).join(" / "))}</td></tr>`).join("")}</tbody></table></div>`;
}
QR.conj = q => { const st = SES.state || {}; const x = VERB[q.v];
  return `<div class="row"><span class="chip">${esc(TENSES[q.t])}</span><span class="chip">${TENSE_LVL[q.t]}</span></div>
    <div><div class="prompt it">${esc(q.v)}</div><div class="small muted">${esc(x.es)}</div></div>
    <div class="conj-p"><span class="label">Forma</span><b>${esc(TENSES[q.t])}</b><span class="small muted it">${esc(TENSE_HINT[q.t])}</span></div>
    <input class="tin" id="tin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="solo el verbo" value="${esc(st.val || "")}" ${st.done ? "disabled" : "data-autofocus"} data-enter="check">
    ${st.done ? "" : `<div class="actions"><button class="btn" data-a="skip">No lo sé</button><button class="btn primary grow" data-a="check">Comprobar</button></div>`}`; };
function vprefs() { const p = S.vpref || {}; const ok = (a, o) => Array.isArray(a) ? a.filter(k => k in o) : []; const t = ok(p.t, TENSES), g = ok(p.g, VGROUPS); return {t: t.length ? t : ["past", "part"], g: g.length ? g : ["irr", "reg"], n: p.n || 15}; }
function conjQs(pref) {
  const pool = [];
  for (const x of Object.values(VERB)) { if (!pref.g.includes(x.irr ? "irr" : "reg")) continue; for (const t of pref.t) if (!(x.v === "be" && t === "past")) pool.push({type:"conj", stat:"conj", v:x.v, t, ans:vform(x.v, t)}); }
  // más peso a los verbos que ya has fallado
  const bad = pool.filter(q => { const a = S.vstat.v[q.v]; return a && a[0] / a[1] < .7; });
  const first = pick(bad, Math.floor(pref.n / 3)); return shuffle(first.concat(pick(pool.filter(q => !first.includes(q)), pref.n - first.length)));
}
function vlog(q, ok) {
  const V = S.vstat; const add = (o, k) => { const a = o[k] || (o[k] = [0, 0]); a[0] += ok; a[1]++; };
  add(V.t, q.t); add(V.v, q.v);
}
VIEWS.verbs = () => {
  const pref = vprefs(); const V = S.vstat;
  const worst = Object.entries(V.v).filter(([v, a]) => VERB[v] && a[1] >= 2 && a[0] / a[1] < .9).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 8);
  return `<div class="stack">
    <div class="top">${backBtn()}<div class="grow"><div class="label">Verbs</div><h1>Entrenador de verbos</h1></div></div>
    <p class="muted">Los ${IRREG.length} irregulares que hacen falta de verdad, y la ortografía de los regulares (stopped, tried, making…).</p>
    <section class="panel stack"><h3>Formas</h3>
      <div class="chips">${Object.entries(TENSES).map(([k, t]) => `<button class="tchip" aria-pressed="${pref.t.includes(k)}" data-a="vtog" data-k="t" data-v="${k}">${t} <small>${TENSE_LVL[k]}</small></button>`).join("")}</div>
      <h3>Verbos</h3>
      <div class="chips">${Object.entries(VGROUPS).map(([k, t]) => `<button class="tchip" aria-pressed="${pref.g.includes(k)}" data-a="vtog" data-k="g" data-v="${k}">${t} <small class="num">${Object.values(VERB).filter(x => !!x.irr === (k === "irr")).length}</small></button>`).join("")}</div>
      <div class="field"><label for="v-n">Preguntas</label><select id="v-n">${[10, 15, 25, 40].map(n => `<option ${n === pref.n ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <button class="btn primary full" data-a="vstart">Empezar</button></section>
    ${Object.keys(V.t).some(k => TENSES[k]) ? `<section class="stack" style="gap:10px"><h2>Tus aciertos</h2><div class="list">${Object.keys(TENSES).filter(k => V.t[k]).map(k => { const p = Math.round(V.t[k][0] / V.t[k][1] * 100);
      return `<div class="li bar-row"><span class="grow"><span class="between"><span>${TENSES[k]}</span><b class="num">${p} %</b></span><span class="prog" style="display:block;margin-top:6px"><i style="width:${p}%;background:${p >= 80 ? "var(--ok)" : p >= 60 ? "var(--m3)" : "var(--bad)"}"></i></span><span class="small muted num">${V.t[k][1]} respuestas</span></span></div>`; }).join("")}</div></section>
      ${worst.length ? `<section class="stack" style="gap:10px"><h2>Verbos que más fallas</h2><div class="list">${worst.map(([v, a]) => `<div class="li"><span class="grow"><span class="it">${esc(v)} · ${esc(pastOf(v)[0])} · ${esc(partOf(v)[0])}</span> <span class="small muted">${esc(VERB[v].es)}</span></span><span class="chip num">${Math.round(a[0] / a[1] * 100)} %</span></div>`).join("")}</div></section>` : ""}` : ""}
    <details class="panel"><summary><b>Tabla completa de irregulares</b></summary><div class="list" style="margin-top:10px">${IRREG.map(([v, p, pp, es]) => `<div class="word"><span class="grow"><span class="it">${v} · ${esc(p.replace("/", " / "))} · ${esc(pp.replace("/", " / "))}</span><br><span class="es">${esc(es)}</span></span>${speakBtn(`${v}, ${p.replace("/", ", ")}, ${pp.replace("/", ", ")}`)}</div>`).join("")}</div></details>
  </div>`;
};
