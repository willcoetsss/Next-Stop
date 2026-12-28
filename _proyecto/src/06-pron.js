/* ---- Pronunciación (leer en voz alta) ---- */
const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
const pronAvailable = () => !!(SR());
let PRON = {s:null, rec:null, listening:false, said:"", res:null, err:""};
function pronNext() { const pool = sentPool(userLvl()).filter(s => s[0].split(" ").length <= 12); PRON = {s:pick(pool, 1)[0], rec:null, listening:false, said:"", res:null, err:""}; }
VIEWS.readAloud = () => {
  if (!pronAvailable()) return `<div class="stack"><div class="top">${backBtn()}<div class="grow"><div class="label">Pronunciation</div><h1>Pronunciación</h1></div></div>
    <section class="panel stack"><h3>Tu navegador no reconoce la voz</h3><p class="muted">En el iPhone funciona con Safari (a veces no desde el icono de la pantalla de inicio: si no va, abre la web en Safari). En Android y en el ordenador, con Chrome.</p></section></div>`;
  if (!PRON.s) pronNext();
  const r = PRON.res;
  return `<div class="stack">
    <div class="top">${backBtn()}<div class="grow"><div class="label">Pronunciation</div><h1>Lee en voz alta</h1></div></div>
    <section class="panel stack"><p class="it" style="font-size:1.45rem;line-height:1.35">${r ? r.html : esc(PRON.s[0])}</p><p class="small muted">${esc(PRON.s[1])}</p>
      <div class="row">${speakBtn(PRON.s[0], "btn sm")}<span class="small muted">Escucha el modelo</span></div></section>
    <button class="btn primary full mic ${PRON.listening ? "on" : ""}" data-a="pronRec">${IC.mic} ${PRON.listening ? "Escuchando… toca para parar" : "Grabar mi lectura"}</button>
    ${PRON.said ? `<p class="small"><span class="muted">He entendido:</span> <span class="it">${esc(PRON.said)}</span></p>` : ""}
    ${r ? `<div class="fbx ${r.ok >= .85 ? "ok" : ""}"><b class="num">${Math.round(r.ok * 100)} %</b> ${r.ok >= .95 ? "Perfect!" : r.ok >= .85 ? "Very good!" : "En amarillo, las palabras que no se han entendido. Escúchalas y repite."}</div>` : ""}
    ${PRON.err ? `<p class="errs small">${esc(PRON.err)}</p>` : ""}
    <button class="btn full" data-a="pronNext">Otra frase</button>
  </div>`;
};
function pronRec() {
  if (PRON.listening && PRON.rec) { try { PRON.rec.stop(); } catch {} return; }
  const R = SR(); if (!R) return;
  const rec = new R(); rec.lang = "en-GB"; rec.interimResults = true; rec.maxAlternatives = 3; rec.continuous = false;
  PRON.rec = rec; PRON.listening = true; PRON.said = ""; PRON.res = null; PRON.err = ""; render();
  rec.onresult = e => { PRON.said = [...e.results].map(r => r[0].transcript).join(" "); render(); };
  rec.onerror = e => { PRON.err = e.error === "not-allowed" ? "No hay permiso para usar el micrófono. Actívalo en los ajustes del navegador." : e.error === "no-speech" ? "No te he oído. Acércate al micrófono y vuelve a intentarlo." : "No se ha podido reconocer la voz."; };
  rec.onend = () => { PRON.listening = false; if (PRON.said) { const d = wordDiff(PRON.said, PRON.s[0]); PRON.res = d; logStat("pron", d.ok >= .85 ? 1 : d.ok); if (d.ok >= .85) { sfx("ok"); addXP(3); } else sfx("bad"); save(); } render(); };
  try { rec.start(); } catch { PRON.listening = false; PRON.err = "No se ha podido iniciar el micrófono."; render(); }
}
