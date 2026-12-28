/* ---------- Pronunciación: sonidos, pares mínimos y reglas ---------- */
const PRONT = Object.fromEntries(DATA.pron.map(t => [t.id, t]));
QR.pair = q => { const st = SES.state || {};
  if (!st.played) { st.played = 1; SES.state = st; setTimeout(() => say(q.say, .9), 200); }
  return `<div class="ask">¿Qué has oído?</div>${playBtns(q.say)}
    <div class="opts pair">${[0, 1].map(i => { let c = ""; if (st.done) { if (q.p[i][0] === q.say) c = "right"; else if (st.pick === i) c = "wrong"; }
      return `<button class="opt it ${c}" data-a="pairPick" data-v="${i}" ${st.done ? "disabled" : ""}><span style="font-size:1.4rem">${esc(q.p[i][0])}</span>${st.done ? `<small>/${esc(q.p[i][1])}/ · ${esc(q.p[i][2])}</small>` : ""}</button>`; }).join("")}</div>
    ${st.done ? `<div class="row">${[0, 1].map(i => `<button class="btn sm" data-a="sayQ" data-t="${esc(q.p[i][0])}">${IC.speak} ${esc(q.p[i][0])}</button>`).join("")}</div>` : ""}`; };
QR.prq = q => { const st = SES.state || {};
  return `<div class="row"><span class="chip">${esc(q.title)}</span></div><div class="prompt" style="font-size:1.25rem">${inline(q.q)}</div>${q.say ? playBtns(q.say) : ""}
    <div class="opts">${q.o.map((o, i) => { let c = ""; if (st.done) { if (i === q.a) c = "right"; else if (st.pick === i) c = "wrong"; }
      return `<button class="opt ${c}" data-a="prqPick" data-v="${i}" ${st.done ? "disabled" : ""}>${esc(o)}</button>`; }).join("")}</div>`; };
const pairQ = (t, p) => ({type:"pair", stat:"minpair", p, say:p[Math.random() < .5 ? 0 : 1][0], tip:t.tip || ""});
const ruleQ = (t, r) => { const o = shuffle(r[1]); return {type:"prq", stat:"prq", title:t.title, q:r[0], o, a:o.indexOf(r[1][0]), x:r[2], say:r[3] || ""}; };
function startPron(id, kind) {
  const t = PRONT[id]; const mk = () => kind === "pairs" ? pick(t.pairs.concat(t.pairs), 12).map(p => pairQ(t, p)) : shuffle(t.quiz).map(r => ruleQ(t, r));
  startSession(`${kind === "pairs" ? "De oído" : "Reglas"} · ${t.title}`, mk(), {color:"var(--m3)", onDone: pct => { S.pron = Object.assign({}, S.pron, {[id + ":" + kind]: Math.max((S.pron || {})[id + ":" + kind] || 0, pct)}); return {msg: pct >= .8 ? "Buen oído. Repítelo dentro de unos días para fijarlo." : "Es normal al principio: vuelve a la explicación, escucha las palabras una a una y repite."}; }});
}
VIEWS.pron = () => `<div class="stack"><div class="top">${backBtn()}<div class="grow"><div class="label">Pronunciation</div><h1>Pronunciación</h1></div></div>
  <p class="muted">Lo que más cuesta a un español, por orden de rentabilidad. En cada tema: explicación, palabras para escuchar y ejercicios.</p>
  <div class="list">${DATA.pron.map(t => { const b = ["pairs", "quiz"].map(k => (S.pron || {})[t.id + ":" + k]).filter(x => x != null);
    return `<button class="li" data-a="go" data-v="pronT" data-id="${t.id}"><span class="hub-ic it" style="font-size:1.05rem">${esc(t.ic)}</span><span class="grow"><b>${esc(t.title)}</b><br><span class="small muted">${esc(t.sub)}</span></span>${b.length ? `<span class="chip num ${Math.min(...b) >= .8 ? "ok" : ""}">${Math.round(Math.max(...b) * 100)} %</span>` : ""}</button>`; }).join("")}</div>
  <div class="modes"><button class="btn" data-a="pronMix">Mezcla de pares</button><button class="btn" data-a="go" data-v="readAloud">${IC.mic} Leer en voz alta</button></div></div>`;
VIEWS.pronT = () => { const t = PRONT[VIEW.id]; if (!t) return VIEWS.pron();
  return `<div class="stack"><div class="top">${backBtn()}<div class="grow"><div class="label">${esc(t.sub)}</div><h1>${esc(t.title)}</h1></div></div>
    <article class="doc">${renderBody(t.body)}</article>
    ${t.words.length ? `<section class="stack" style="gap:8px"><h2>Escucha y repite</h2><div class="list">${t.words.map(([w, ipa, es]) => `<div class="word"><span class="grow"><span class="it">${esc(w)}</span> ${ipa ? `<span class="small muted">/${esc(ipa)}/</span>` : ""}<br><span class="es">${esc(es)}</span></span>${speakBtn(w)}</div>`).join("")}</div></section>` : ""}
    ${t.pairs.length ? `<section class="stack" style="gap:8px"><h2>Pares mínimos</h2><div class="list">${t.pairs.map(p => `<div class="word" style="gap:6px">${p.map(x => `<span class="grow row" style="flex-wrap:nowrap;gap:4px">${speakBtn(x[0], "icon-btn ghost")}<span><span class="it">${esc(x[0])}</span><br><span class="es">${esc(x[2])}</span></span></span>`).join("")}</div>`).join("")}</div></section>` : ""}
    <div class="modes">${t.pairs.length ? `<button class="btn primary" data-a="pronGo" data-v="${t.id}" data-k="pairs">Distinguir de oído</button>` : ""}<button class="btn ${t.pairs.length ? "" : "primary"}" data-a="pronGo" data-v="${t.id}" data-k="quiz">Practicar las reglas</button></div></div>`; };
