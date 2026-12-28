/* ---------- Practicar en Claude: prepara un mensaje, lo copia y abre un chat ---------- */
const CP = {k:"talk", lvl:"", topic:""};
const CP_KINDS = {
  talk:["Conversación libre", "Un nativo te da charla y te corrige", "Situación o tema", ["Pedir en un pub", "Alquilar una habitación", "Entrevista de trabajo", "Conocer a alguien en una fiesta", "Hablar de mi carrera"]],
  text:["Corregir un texto", "Pega lo que has escrito y te explica cada error", "Tu texto en inglés", []],
  drill:["Ejercicios a mi medida", "Con tus errores de la app, que ya van en el mensaje", "Algo en lo que insistir (opcional)", ["Present perfect", "In, on, at", "Phrasal verbs", "Condicionales"]],
  deck:["Crear tarjetas", "Una lista que luego pegas en Palabras → Mis tarjetas", "Tema", ["Arquitectura", "Cocina", "Viajes", "El trabajo"]],
};
function claudePrompt(k, lvl, topic) {
  const u = currentUnit(); const errs = Object.values(S.errors).sort((a, b) => b.n - a.n).slice(0, 10).map(e => `- ${stripTags(inline(e.t))} → ${e.s}`).join("\n"); const weak = weakTopics().map(w => w.t.title).join("; ");
  const base = `Soy español${S.settings.name ? `, me llamo ${S.settings.name}` : ""} y aprendo inglés británico. Mi nivel aproximado es ${lvl} (MCER); ahora estudio «${TOPIC[u.tid].title}». Explícame las cosas en español de España y usa inglés británico.`;
  if (k === "talk") return `${base}\n\nVamos a practicar una conversación. Situación: ${topic || "elige tú una cotidiana en Inglaterra y dime cuál es"}.\n- Haz el papel de la otra persona, con naturalidad y a mi nivel. Mensajes de 1 a 3 frases y una sola pregunta cada vez.\n- Después de cada mensaje mío, primero corrige brevemente mis errores (lo que he dicho → cómo se dice, y por qué en pocas palabras). Si está bien, no lo comentes. Luego sigue la conversación.\n- Cuando escriba «fin», dame un resumen: 3 errores que repito, 5 expresiones útiles y mi nivel estimado.\nEmpieza tú.`;
  if (k === "text") return `${base}\n\nCorrige este texto mío como un profesor nativo exigente y amable:\n1. La versión corregida, respetando mi estilo.\n2. Una tabla con cada error: original, corrección y explicación breve en español. Solo errores reales, no gustos.\n3. Dos frases sobre qué hago bien y qué debo practicar primero.\n\nMi texto:\n"""\n${topic}\n"""`;
  if (k === "drill") return `${base}\n\nPrepárame 10 ejercicios nuevos, de uno en uno: me pones uno, espero tu corrección con explicación breve, y pasas al siguiente. Mezcla huecos, traducir del español y corregir frases.\n${topic ? `Insiste en: ${topic}.\n` : ""}${weak ? `Temas en los que flojeo: ${weak}.\n` : ""}${errs ? `Fallos recientes (enunciado → solución):\n${errs}\n` : ""}Empieza por el primero.`;
  return `${base}\n\nHazme 15 tarjetas de vocabulario sobre «${topic || "la vida diaria"}» con palabras y expresiones que de verdad se usan al hablar de ello. Devuelve solo un bloque de texto, una tarjeta por línea, exactamente con este formato y sin numerar:\ninglés | español | frase de ejemplo en inglés | traducción de la frase`;
}
VIEWS.claude = () => { const lvl = CP.lvl || userLvl(); const [, , ph, sug] = CP_KINDS[CP.k];
  return `<div class="stack"><div class="top">${backBtn()}<div class="grow"><div class="label">Con inteligencia artificial</div><h1>Practicar en Claude</h1></div></div>
    <p class="muted">Elige qué quieres hacer. La app prepara el mensaje con tu nivel y tus fallos, y tú lo pegas en un chat de Claude.</p>
    <div class="list">${Object.entries(CP_KINDS).map(([k, [t, d]]) => `<button class="li" data-a="cpKind" data-v="${k}" aria-pressed="${CP.k === k}"><span class="cp-dot ${CP.k === k ? "on" : ""}"></span><span class="grow"><b>${t}</b><br><span class="small muted">${d}</span></span></button>`).join("")}</div>
    <section class="panel stack"><div class="field"><label for="cp-t">${ph}</label><textarea id="cp-t" class="tin" rows="${CP.k === "text" ? 6 : 2}">${esc(CP.topic)}</textarea></div>
      ${sug.length ? `<div class="row">${sug.map(s => `<button class="chip" style="border:0;height:32px" data-a="cpSug" data-v="${esc(s)}">${esc(s)}</button>`).join("")}</div>` : ""}
      <div class="field"><label for="cp-l">Nivel</label><select id="cp-l">${LEVELS.map(l => `<option ${l === lvl ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <button class="btn primary full" data-a="cpCopy">Copiar el mensaje</button>
      <a class="btn full" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir Claude</a>
      <div id="cp-out" hidden class="field"><label for="cp-p">Si no se ha copiado, selecciónalo aquí</label><textarea id="cp-p" rows="6" readonly></textarea></div></section></div>`; };
const userLvl = () => (currentUnit() || {}).lvl || "A2";
const cpRead = () => { const t = $("#cp-t"), l = $("#cp-l"); if (t) CP.topic = t.value.trim(); if (l) CP.lvl = l.value; };
Object.assign(A, {
  cpKind: el => { cpRead(); if (CP.k !== el.dataset.v) CP.topic = ""; CP.k = el.dataset.v; render(); },
  cpSug: el => { cpRead(); CP.topic = el.dataset.v; render(); },
  cpCopy: async () => { cpRead(); if (CP.k === "text" && CP.topic.split(/\s+/).length < 5) return toast("Escribe o pega primero tu texto");
    const p = claudePrompt(CP.k, CP.lvl || userLvl(), CP.topic);
    try { await navigator.clipboard.writeText(p); toast("Copiado. Ábrelo en Claude y pégalo"); } catch { $("#cp-out").hidden = false; const t = $("#cp-p"); t.value = p; t.focus(); t.select(); } },
  pronGo: el => startPron(el.dataset.v, el.dataset.k),
  pronMix: () => { const all = DATA.pron.flatMap(t => t.pairs.map(p => [t, p])); startSession("Mezcla de pares mínimos", pick(all, 15).map(([t, p]) => pairQ(t, p)), {color:"var(--m3)"}); },
});
