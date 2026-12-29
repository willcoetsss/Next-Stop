const DATA = JSON.parse(document.getElementById("data").textContent);
DATA.words = DATA.words.map(w => w);            // [inglés, español, categoría, ejemplo, traducción]
const EXAMPLES = DATA.words.map(w => [w[3], w[4]]);
const STORIES = DATA.stories, CULTURE = DATA.culture, PLACEMENT = DATA.placement;
const NW = DATA.words.length;
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- Logo: un plato de fish and chips cuyas patatas dicen «Dunno» ---------- */
const LOGO_SVG = /*LOGO*/"";
const logo = (cls = "logo") => `<svg class="${cls}" viewBox="0 0 100 100" role="img" aria-label="Logo: un plato de fish and chips que dice «Dunno»">${LOGO_SVG}</svg>`;

/* ---------- Iconos ---------- */
const IC = {
  today:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
  route:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 3v18M18 3v8a4 4 0 0 1-4 4H6"/><circle cx="6" cy="6" r="2" fill="currentColor"/><circle cx="18" cy="6" r="2" fill="currentColor"/><circle cx="6" cy="18" r="2" fill="currentColor"/></svg>',
  words:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="6" width="13" height="15" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v12"/></svg>',
  gram:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4zM20 5h-3a3 3 0 0 0-3 3"/><path d="M20 5v13h-6"/></svg>',
  talk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h12v9H9l-5 4z"/><path d="M16 9h4v9l-3-2h-6"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>',
  close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  speak:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 8.5a5 5 0 0 1 0 7" stroke-linecap="round"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5z"/><path d="M12 6v14.5"/></svg>',
  dumb:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10"/></svg>',
  pen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/></svg>',
  ear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5 1.5"/><path d="M10 9.5a2 2 0 0 1 4 0c0 1-1 1.5-1.5 2"/></svg>',
  verb:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10M4 12h7M4 18h10"/><path d="M17 9l3 3-3 3"/></svg>',
  target:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
  spark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg>',
  mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
};

/* ---------- Niveles, rutas y paradas ---------- */
const LV = {
  A1:{code:"M1", name:"Principiante", c:"var(--m1)"},
  A2:{code:"M2", name:"Elemental", c:"var(--m2)"},
  B1:{code:"M3", name:"Intermedio", c:"var(--m3)"},
  B2:{code:"M5", name:"Intermedio alto", c:"var(--m5)"},
  C1:{code:"M6", name:"Avanzado", c:"var(--m6)"},
};
const LEVELS = ["A1","A2","B1","B2","C1"];
const UNITS = DATA.units.map(([id, lvl, city, name, deck, tid, dlg]) => ({id, lvl, name, src:{deck}, tid, dlg}));
/* Cada parada es una ciudad; cada ruta, una línea de tren real */
const MAP = JSON.parse(document.getElementById("mapdata").textContent), ROUTES = MAP.routes, CITY = MAP.cities;
const RC = r => `var(--r${r.num})`;
const ROUTE_HEX = ["#C8322A", "#1F6FB2", "#B86B0C", "#2E8540", "#7A4FA0", "#B23A74", "#0B8794", "#66701C", "#2B4C9B", "#8F4B26"];
(() => { let i = 0; ROUTES.forEach(r => r.stops.forEach((cid, j) => { const u = UNITS[i++]; u.city = cid; u.route = r; u.stopIdx = j; })); })();
const cityOf = u => CITY[u.city];
const routeUnits = r => UNITS.filter(u => u.route === r);
const ALL_REGIONS = [...new Set(ROUTES.flatMap(r => r.regions))];
const andJoin = a => a.length < 2 ? (a[0] || "") : a.slice(0, -1).join(", ") + " y " + a[a.length - 1];
const DECK = Object.fromEntries(DATA.decks.map(d => [d.id, d]));
const TOPIC = Object.fromEntries(DATA.grammar.map(t => [t.id, t]));
const DLG = Object.fromEntries(DATA.dialogs.map(d => [d.id, d]));
const POS = {v:"verbo",s:"sustantivo",adj:"adjetivo",adv:"adverbio",prep:"preposición",pron:"pronombre",conj:"conjunción",art:"artículo",num:"número",int:"interjección",expr:"expresión",det:"determinante"};

/* ---------- Estado ---------- */
const LS_KEY = "next-stop-v1";
// Identificador de este dispositivo (solo para contar bien la XP al fusionar)
const DEV = (() => { try { let d = localStorage.getItem("ns-dev"); if (!d) { d = "d" + Math.random().toString(36).slice(2, 10); localStorage.setItem("ns-dev", d); } return d; } catch { return "d" + Math.random().toString(36).slice(2, 10); } })();
function fresh() {
  return {v:1, updatedAt:0, onboarded:false,
    settings:{name:"", gender:"o", newPerDay:8, goal:60, rate:1, autoSpeak:true, unlockAll:false, sound:true, textSize:1, theme:"auto"},
    srs:{}, units:{}, grammar:{}, dialogs:{}, xp:0, days:{}, errors:{}, custom:[],
    // Desde la v2: estadísticas por tipo de ejercicio, por tema y palabras nuevas por día
    stats:{}, tstat:{}, wl:{},
    storie:{}, vstat:{t:{}, p:{}, v:{}}, vpref:null, placed:null,
    // Fase 3 (Claude): diario, errores recurrentes, mazos generados e informes de conversación
    diary:[], diaryDraft:"", aiErr:{}, aiDecks:[], aiReports:[],
    // Guardado v2: epoch (solo sube al restaurar o borrar) y registros de borrado para fusionar sin resucitar nada
    epoch:0, customDel:{}, aiDecksDel:{}, errorsFix:{}, dx:{}};
}
const hashStr = str => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0; return h.toString(36); };
function migrate(s) {
  const f = fresh();
  s = Object.assign(f, s && typeof s === "object" ? s : {});
  s.settings = Object.assign(fresh().settings, s.settings || {});
  for (const k of ["srs", "units", "grammar", "dialogs", "days", "errors", "stats", "tstat", "wl", "storie", "aiErr", "customDel", "aiDecksDel", "errorsFix", "dx"]) if (!s[k] || typeof s[k] !== "object" || Array.isArray(s[k])) s[k] = {};
  for (const k of ["custom", "diary", "aiDecks", "aiReports"]) if (!Array.isArray(s[k])) s[k] = [];
  if (!Object.keys(s.dx).length && Object.keys(s.days).length) s.dx = {base: Object.assign({}, s.days)};
  // Tarjetas propias: de posición (u:0, u:1…) a id estable (u:k…), para poder fusionar dispositivos sin mezclar tarjetas
  const ren = {}, used = new Set(s.custom.filter(c => c && c.id).map(c => String(c.id)));
  s.custom = s.custom.filter(c => c && c.it);
  s.custom.forEach((c, i) => {
    if (c.id) return;
    let id = "k" + hashStr(String(c.it).toLowerCase().trim()); while (used.has(id)) id += "x";
    used.add(id); c.id = id; c.at = +c.at || 1; ren["u:" + i] = "u:" + id;
  });
  if (Object.keys(ren).length) { const re = {}; for (const [k, v] of Object.entries(s.srs)) re[ren[k] || k] = v; s.srs = re; }
  return s;
}
let S;
try { S = migrate(JSON.parse(localStorage.getItem(LS_KEY))); } catch { S = fresh(); }
function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch {} }
function save() { S.updatedAt = Date.now(); saveLocal(); schedulePush(); }
function pushCustom(c) {
  const id0 = "k" + hashStr(String(c.it).toLowerCase().trim()); let id = id0;
  if (S.custom.some(x => String(x.id) === id)) id = id0 + Date.now().toString(36);
  S.custom.push(Object.assign({}, c, {id, at: Date.now()}));
}

const dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
const dayKey = (n = dayNum()) => new Date(n * 864e5).toISOString().slice(0, 10);
function addXP(n) { const k = dayKey(); S.days[k] = (S.days[k] || 0) + n; S.xp += n; const m = S.dx[DEV] || (S.dx[DEV] = {}); m[k] = (m[k] || 0) + n; }
function streak() {
  let n = dayNum(), c = 0;
  if (!S.days[dayKey(n)]) n--;
  while (S.days[dayKey(n)]) { c++; n--; }
  return c;
}

/* ---------- Repetición espaciada (SM-2 simplificado) ---------- */
function grade(key, q) {
  const t = dayNum();
  if (!S.srs[key] && !key.startsWith("g:")) { const k = dayKey(); S.wl[k] = (S.wl[k] || 0) + 1; }
  const s = S.srs[key] || {e:2.5, i:0, r:0, l:0, d:t};
  s.t = Date.now();
  if (q === 0) { s.r = 0; s.l++; s.i = 0; s.d = t; s.e = Math.max(1.3, s.e - 0.2); }
  else {
    s.r++;
    if (s.r === 1) s.i = q === 3 ? 3 : 1;
    else if (s.r === 2) s.i = q === 1 ? 3 : 6;
    else s.i = Math.round(s.i * (q === 1 ? 1.2 : q === 3 ? s.e * 1.3 : s.e));
    s.e = clamp(s.e + (q === 3 ? .15 : q === 1 ? -.15 : 0), 1.3, 3);
    s.d = t + s.i;
  }
  S.srs[key] = s;
}
const mastery = key => { const s = S.srs[key]; return !s ? 0 : s.r >= 3 ? 2 : 1; };
const isDue = key => { const s = S.srs[key]; return s && s.d <= dayNum(); };

/* ---------- Elementos de vocabulario ---------- */
function item(key) {
  const [k, a, b] = key.split(":");
  if (k === "w") { const w = DATA.words[+a]; const ex = EXAMPLES[+a] || []; return w && {key, it:w[0], es:w[1], pos:w[2], exIt:ex[0] || "", exEs:ex[1] || ""}; }
  if (k === "c") { const c = DECK[a] && DECK[a].cards[+b]; return c && {key, it:c[0], es:c[1], exIt:c[2], exEs:c[3]}; }
  if (k === "u") { const c = S.custom.find(x => String(x.id) === a) || (/^\d+$/.test(a) ? S.custom[+a] : null); return c && {key, it:c.it, es:c.es, exIt:c.ex || "", exEs:c.exEs || ""}; }
  if (k === "a") { const d = S.aiDecks.find(x => x.id === a); const c = d && d.cards[+b]; return c && {key, it:c.it, es:c.es, exIt:c.ex || "", exEs:c.exEs || ""}; }
  return null;
}
const deckKeys = id => DECK[id].cards.map((_, i) => `c:${id}:${i}`);
const wordKeys = (start, n) => Array.from({length:n}, (_, i) => `w:${start + i}`).filter(k => item(k));
const unitKeys = u => u.src.deck ? deckKeys(u.src.deck) : wordKeys(u.src.words[0], u.src.words[1]);

/* ---------- Normalización y comparación ---------- */
const stripAcc = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const norm = s => String(s).toLowerCase().replace(/[’`´‘]/g, "'").replace(/\(.*?\)/g, " ").replace(/[¿?¡!.,;:«»"…—–-]/g, " ").replace(/\s+/g, " ").trim();
const ART = /^(the|an|a|to|some)\s+/;
// Contracciones → forma completa, para aceptar «I am» y «I'm» por igual ('s y 'd son ambiguas: 's solo se amplía tras pronombre)
const expandC = s => (" " + s + " ").replace(/ can't /g, " cannot ").replace(/ can not /g, " cannot ").replace(/ won't /g, " will not ").replace(/ shan't /g, " shall not ").replace(/n't /g, " not ")
  .replace(/'m /g, " am ").replace(/'re /g, " are ").replace(/'ve /g, " have ").replace(/'ll /g, " will ").replace(/ let's /g, " let us ")
  .replace(/ (he|she|it|that|there|what|who|where|here|how|when)'s (?=(been|got|gone|already|just|never|had|done|lived|worked|become) )/g, " $1 has ").replace(/ (he|she|it|that|there|what|who|where|here|how|when)'s /g, " $1 is ")
  .replace(/ (i|you|he|she|it|we|they)'d (?=(like|love|rather not|prefer) )/g, " $1 would ").replace(/\s+/g, " ").trim();
// ¿Es una errata de tecleo y no un error de gramática? (una sola palabra distinta, y lo escrito no es otra palabra real)
function typoOk(x, a) {
  const X = x.split(" "), Y = a.split(" "); if (X.length !== Y.length) return false;
  const bad = X.map((w, i) => i).filter(i => X[i] !== Y[i]); if (bad.length !== 1) return false;
  const w = X[bad[0]], v = Y[bad[0]]; if (v.length < 4 || lev(w, v) > (v.length > 8 ? 2 : 1)) return false;
  if (/^\d+$/.test(w) || knownWord(w)) return false;
  const st = z => z.replace(/(ing|ies|ied|es|ed|s|d)$/, ""); return st(w) !== st(v) || w.replace(/(.)\1/g, "$1") === v.replace(/(.)\1/g, "$1");
}
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let p = Array.from({length:n + 1}, (_, i) => i);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[n];
}
/* Devuelve "ok" | "accent" | "close" | "no" */
function compare(input, answers, {lenient = false, article = false} = {}) {
  const x = norm(input);
  if (!x) return "no";
  let best = "no";
  for (const raw of answers) {
    const forms = [norm(raw)];
    if (article) forms.push(norm(raw).replace(ART, ""));
    for (const a of forms) {
      if (x === a || expandC(x) === expandC(a) || (article && x.replace(ART, "") === a)) return "ok";
      if (stripAcc(x) === stripAcc(a) && a.length > 2) best = "accent";
      else if (lenient && best === "no" && (typoOk(x, a) || (article && typoOk(x.replace(ART, ""), a.replace(ART, ""))))) best = "close";
    }
  }
  return best;
}

/* ---------- Voz ---------- */
/* Audio de verdad: cada frase grabada es un MP3 cuyo nombre es la huella (hash) de su texto.
   Si una frase no está grabada, se usa la voz del navegador (que en el iPhone no suena con el móvil en silencio). */
let VOICE = null;
function pickVoice() {
  if (!("speechSynthesis" in window)) return;
  const vs = speechSynthesis.getVoices().filter(v => /^en[-_]GB/i.test(v.lang)), en = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
  VOICE = vs.find(v => /serena|kate|sonia|libby|google uk english female|martha|stephanie|daniel|ryan|google/i.test(v.name)) || vs[0] || en[0] || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
const audioText = t => String(t).replace(/\(.*?\)/g, "").replace(/\s\/\s/g, ", ").replace(/[«»"]/g, "").replace(/\s+/g, " ").trim();
function audioId(t) {   // FNV-1a de 53 bits aprox. en base 36: la misma cuenta que hace _proyecto/audio/textos.py
  t = audioText(t); let a = 0x811c9dc5, b = 0x1000193;
  for (let i = 0; i < t.length; i++) { const k = t.charCodeAt(i); a = Math.imul(a ^ k, 0x01000193) >>> 0; b = Math.imul(b ^ (k + i), 0x5bd1e995) >>> 0; }
  return a.toString(36).padStart(7, "0") + b.toString(36).padStart(7, "0");
}
const AUDIO = new Set((document.getElementById("audioidx") ? document.getElementById("audioidx").textContent.trim() : "").match(/.{5}/g) || []);
const hasAudio = t => AUDIO.has(audioId(t).slice(0, 5)) ;
const PLAYER = new Audio(); PLAYER.preload = "auto"; let PTOK = 0;
// El iPhone solo deja sonar un reproductor que ya se haya tocado: se «despierta» con el primer toque
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
document.addEventListener("click", function wake() { document.removeEventListener("click", wake, true); if (!PLAYER.src) { PLAYER.src = SILENCE; const p = PLAYER.play(); p && p.catch(() => {}); } }, true);
function stopSay() { PTOK++; try { PLAYER.pause(); } catch {} try { speechSynthesis.cancel(); } catch {} }
function sayTTS(text, rate, onend) {
  if (!("speechSynthesis" in window) || !text) { onend && onend(); return; }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(audioText(text));
    u.lang = "en-GB"; if (VOICE) u.voice = VOICE; u.rate = rate || S.settings.rate;
    if (onend) { u.onend = onend; u.onerror = onend; }
    speechSynthesis.speak(u);
  } catch { onend && onend(); }
}
function say(text, rate, onend) {
  if (!text) { onend && onend(); return; }
  stopSay(); const tok = PTOK; const r = rate || S.settings.rate || 1;
  if (!hasAudio(text)) return sayTTS(text, r * .95, onend);
  let over = false; const fin = () => { if (over) return; over = true; if (tok === PTOK) onend && onend(); };
  const fail = () => { if (over || tok !== PTOK) return; over = true; sayTTS(text, r * .95, onend); };
  PLAYER.onended = fin; PLAYER.onerror = fail;
  PLAYER.src = `audio/${audioId(text)}.mp3`; PLAYER.defaultPlaybackRate = PLAYER.playbackRate = r; PLAYER.preservesPitch = true;
  const p = PLAYER.play(); if (p) p.catch(e => { if (e && e.name === "AbortError") return; fail(); });
}
const hasTTS = () => "speechSynthesis" in window || AUDIO.size > 0;
/* ---------- Sonidos suaves (Web Audio, sin archivos) ---------- */
let AC = null;
function sfx(kind) {
  if (!S.settings.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    const t0 = AC.currentTime + .01;
    const note = (f, at, dur, type = "sine", vol = .07) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t0 + at);
      g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(vol, t0 + at + .015);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + at + dur);
      o.connect(g).connect(AC.destination); o.start(t0 + at); o.stop(t0 + at + dur + .05);
    };
    if (kind === "ok") { note(659.3, 0, .18); note(987.8, .09, .3); }
    else if (kind === "bad") { note(246.9, 0, .22, "triangle", .06); note(207.7, .11, .3, "triangle", .05); }
    else if (kind === "arrive") { note(523.3, 0, .5, "sine", .06); note(659.3, .32, .5, "sine", .06); note(784, .64, .9, "sine", .06); }
    else if (kind === "change") { [523.3, 659.3, 784, 1046.5].forEach((f, i) => note(f, i * .16, .7, "sine", .05)); }
  } catch {}
}
function buzz(ms) { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); } catch {} }
const RM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Registro para estadísticas ---------- */
function logStat(type, ok, tid) {
  const a = S.stats[type] || (S.stats[type] = [0, 0]); a[0] += ok; a[1]++;
  if (tid) { const b = S.tstat[tid] || (S.tstat[tid] = [0, 0]); b[0] += ok; b[1]++; }
}

const speakBtn = (t, cls = "icon-btn ghost") => `<button class="${cls}" data-a="say" data-t="${esc(t)}" aria-label="Escuchar">${IC.speak}</button>`;

/* ---------- Diccionario para tocar palabras ---------- */
const DICT = new Map();
function addDict(it, es) {
  for (const f of it.split(" / ")) {
    const n = norm(f), m = n.replace(ART, "");
    if (n && !DICT.has(n)) DICT.set(n, es);
    if (m && !DICT.has(m)) DICT.set(m, es);
  }
}
const GLOSS = new Map(DATA.glos || []);
DATA.words.forEach(w => addDict(w[0], w[1]));
DATA.decks.forEach(d => d.cards.forEach(c => { if (c[0].split(" ").length <= 4) addDict(c[0], c[1]); }));
DATA.dialogs.forEach(d => d.vocab.forEach(([a, b]) => addDict(a, b)));
const IRRF = new Map();   // forma irregular → [verbo, explicación]
IRREG.forEach(([v, p, pp, es]) => { const add = (f, t) => f.split("/").forEach(x => { if (x !== v && !(IRRF.get(x) || []).some(y => y[0] === v)) IRRF.set(x, (IRRF.get(x) || []).concat([[v, `${t} de ${v} (${es})`]])); });
  if (p === pp) add(p, "pasado y participio"); else { add(p, "pasado"); add(pp, "participio"); } });
const FORMS = {am:"be: soy / estoy", is:"be: es / está", are:"be: eres, somos, son / estás…", was:"be: era / estaba / fue", were:"be: eras, eran / estabas…", been:"participio de be: sido / estado", has:"have: tiene / ha", had:"pasado de have: tenía / había", does:"do: hace; auxiliar de preguntas con he/she/it", did:"pasado de do; auxiliar de preguntas en pasado",
  "i'm":"I am: soy / estoy", "don't":"do not: no (presente)", "doesn't":"does not: no (he/she/it)", "didn't":"did not: no (pasado)", "won't":"will not: no (futuro)", "can't":"cannot: no puedo / puede", "isn't":"is not", "aren't":"are not", "wasn't":"was not", "weren't":"were not", "haven't":"have not", "hasn't":"has not", "hadn't":"had not", "wouldn't":"would not", "shouldn't":"should not", "couldn't":"could not", "mustn't":"must not: no debes", "let's":"let us: vamos a…",
  men:"plural de man: hombres", women:"plural de woman: mujeres", children:"plural de child: niños", feet:"plural de foot: pies", teeth:"plural de tooth: dientes", mice:"plural de mouse: ratones", an:"un / una (ante sonido vocálico)", mine:"mío / mía", better:"mejor", best:"el mejor", worse:"peor", worst:"el peor"};
function stems(n) {   // posibles formas base: trains → train, stopped → stop, making → make, happier → happy
  const o = []; const p = (re, ...rs) => { if (re.test(n)) rs.forEach(r => o.push(n.replace(re, r))); };
  p(/'s$/, ""); p(/s'$/, "s", ""); p(/ies$/, "y", "ie"); p(/ves$/, "f", "fe"); p(/es$/, "", "e"); p(/s$/, "");
  p(/ied$/, "y"); p(/([b-df-hj-np-tv-z])\1ed$/, "$1"); p(/ed$/, "", "e"); p(/ying$/, "ie", "y"); p(/([b-df-hj-np-tv-z])\1ing$/, "$1"); p(/ing$/, "", "e");
  p(/iest$/, "y"); p(/ier$/, "y"); p(/([b-df-hj-np-tv-z])\1e(st|r)$/, "$1"); p(/est$/, "", "e"); p(/er$/, "", "e"); p(/ily$/, "y"); p(/ly$/, "", "le");
  return o.filter(x => x.length > 1);
}
const knownWord = w => DICT.has(w) || IRRF.has(w) || w in FORMS || stems(w).some(x => DICT.has(x));
function lookup(w) {
  const n = norm(w); if (!n) return null;
  if (READ && READ.gl) for (const [k, v] of Object.entries(READ.gl)) if (norm(k) === n || norm(k).split(" ").length > 1 && norm(k).split(" ").includes(n) && n.length > 3) return norm(k) === n ? v : `${v} (${k})`;
  if (FORMS[n]) return FORMS[n];
  const irr = IRRF.get(n), d = DICT.get(n);
  if (irr) return irr.map(x => x[1]).join(" · ") + (d && !/pasado|participio/.test(d) ? " · también: " + d : "");
  if (d) return d;
  const base = n.replace(/'(s|re|ve|ll|d|m)$/, ""); if (base !== n) { const b = FORMS[base] || DICT.get(base); if (b) return b + ({re:" + are", ve:" + have", ll:" + will", d:" + would / had", m:" + am", s:" + is / has, o posesivo"}[n.slice(base.length + 1)] || ""); }
  for (const s of stems(n)) if (DICT.has(s)) return `${DICT.get(s)} (de ${s})`;
  if (GLOSS.has(n)) return GLOSS.get(n);
  for (const s of stems(n)) if (GLOSS.has(s)) return `${GLOSS.get(s)} (de ${s})`;
  if (/ /.test(n)) { const p = n.split(' ').map(lookup); if (p.every(Boolean)) return p.join(' + '); }
  return null;
}

/* ---------- Texto con formato ligero ---------- */
function inline(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, '<em class="it">$1</em>');
}
function renderBody(body) {
  const out = []; const lines = body.split("\n"); let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith("|")) {
      const rows = []; while (i < lines.length && lines[i].startsWith("|")) { rows.push(lines[i].slice(1).split("|")); i++; }
      out.push(`<div class="tbl"><table><thead><tr>${rows[0].map(c => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map((c, j) => `<td${j ? ' class="it"' : ""}>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }
    if (l.startsWith("- ")) {
      const items = []; while (i < lines.length && lines[i].startsWith("- ")) { items.push(lines[i].slice(2)); i++; }
      out.push(`<ul>${items.map(x => `<li>${inline(x)}</li>`).join("")}</ul>`); continue;
    }
    if (l.startsWith("> ")) { out.push(`<p class="note">${inline(l.slice(2))}</p>`); i++; continue; }
    const para = []; while (i < lines.length && lines[i].trim() && !/^[|>-] ?/.test(lines[i].slice(0, 2)) ) { para.push(lines[i]); i++; }
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`); else i++;
  }
  return out.join("");
}
const personal = s => s.replace(/\{name\}/g, S.settings.name || "Alex");

/* ---------- Unidades ---------- */
function unitSteps(u) {
  const st = [
    {k:"vocab", t:"Vocabulario", d:"Tarjetas nuevas de la parada"},
    {k:"theory", t:"Gramática", d:TOPIC[u.tid].title},
    {k:"practice", t:"Práctica", d:"Ejercicios del tema"},
  ];
  if (u.dlg) st.push({k:"talk", t:"Conversación", d:`${DLG[u.dlg].title} · ${DLG[u.dlg].who}`});
  st.push({k:"exam", t:"Examen de la parada", d:"Aprueba con un 80 %"});
  return st;
}
const uState = u => S.units[u.id] || (S.units[u.id] = {s:{}});
const unitDone = u => !!(S.units[u.id] && S.units[u.id].done);
function unitIndex(u) { return UNITS.indexOf(u); }
const routeDone = r => routeUnits(r).every(unitDone);
function journey() {
  let cities = 0, km = 0; const regs = new Set();
  ROUTES.forEach((r, ri) => { routeUnits(r).forEach((u, i) => { if (!unitDone(u)) return; cities++; regs.add(cityOf(u).reg);
    if (i > 0) km += r.legs[i - 1].km; else if (ri > 0) km += MAP.transfers[ri - 1].km; }); });
  return {cities, regions:regs.size, km};
}
function unitUnlocked(u) { const i = unitIndex(u); return S.settings.unlockAll || i === 0 || unitDone(UNITS[i - 1]) || unitDone(u) || (u.id === "u28" && unitDone(UNITS.find(x => x.id === "u27"))); }
// La línea 6 (ampliación de B1) se añadió después de publicar la app: quien ya iba por el B2 no tiene que volver atrás
const currentUnit = () => { const past = UNITS.some(u => /^u(2[89]|3[0-3])$/.test(u.id) && unitDone(u)); return UNITS.find(u => !unitDone(u) && !(past && u.route.id === "r7")) || UNITS.find(u => !unitDone(u)) || UNITS[UNITS.length - 1]; };
function stepAvailable(u, k) {
  const st = unitSteps(u); const i = st.findIndex(s => s.k === k);
  return S.settings.unlockAll || unitDone(u) || st.slice(0, i).every(s => uState(u).s[s.k]);
}
function markStep(u, k) { uState(u).s[k] = 1; save(); }
function completeUnit(u, score) {
  const us = uState(u); if (!us.done && score > 0) us.at = Date.now();
  us.done = 1; us.best = Math.max(us.best || 0, score);
  unitSteps(u).forEach(s => us.s[s.k] = 1);
  save();
}

/* ---------- Navegación ---------- */
const TABS = [["today","Hoy",IC.today],["route","Ruta",IC.route],["read","Historias",IC.book],["vocab","Palabras",IC.words],["practice","Practicar",IC.dumb],["talk","Hablar",IC.talk]];
let VIEW = {name:"today"};
const STACK = [];
let NAV = "";   // animación de la próxima transición: "fwd" | "back" | "fade"
function go(name, params = {}, push = true) {
  if (push) STACK.push(VIEW);
  VIEW = {name, ...params}; NAV = "fwd";
  render(); window.scrollTo(0, 0);
}
function tab(name) { STACK.length = 0; VIEW = {name}; NAV = "fade"; render(); window.scrollTo(0, 0); }
function back() { VIEW = STACK.pop() || {name:"today"}; NAV = "back"; render(); }
const backBtn = () => `<button class="icon-btn" data-a="back" aria-label="Volver">${IC.back}</button>`;
function renderNav() {
  const active = {today:"today", stats:"today", route:"route", unit:"route", placed:"route", read:"read", story:"read", vocab:"vocab", deck:"vocab", block:"vocab", practice:"practice", grammar:"practice", topic:"practice", verbs:"practice", listen:"practice", plcIntro:"practice", diary:"practice", claude:"talk", deckGen:"practice", pron:"practice", pronT:"practice", culture:"practice", talk:"talk", dialog:"talk", oral:"talk", oralTopic:"talk", ai:"talk", aiDeck:"vocab"}[VIEW.name] || "today";
  $("#nav").innerHTML = `<div class="brand">${logo()}<div><div class="label">Inglés británico</div><h2>Next Stop</h2></div></div>` +
    TABS.map(([k, t, ic]) => `<button data-a="tab" data-v="${k}" ${active === k ? 'aria-current="page"' : ""}>${ic}<span>${t}</span><span class="dot"></span></button>`).join("") + (VIEW.name === "session" ? "" : `<div class="nav-sync">${syncBadge()}</div>`);
}
function render() {
  document.body.dataset.mode = VIEW.name === "session" ? "session" : "";
  renderNav();
  const fn = VIEWS[VIEW.name] || VIEWS.today;
  const main = $("#main");
  main.innerHTML = fn();
  if (NAV) { main.classList.remove("nav-fwd", "nav-back", "nav-fade"); void main.offsetWidth; main.classList.add("nav-" + NAV); NAV = ""; }
  if (VIEW.name === "dialog") { const c = $("#chat-end"); if (c) c.scrollIntoView({block:"end"}); }
  afterRender();
}
function afterRender() {
  if (VIEW.name === "route") mapInit();
  const f = $("[data-autofocus]"); if (f && matchMedia("(hover:hover)").matches) f.focus();
}
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2600); }
function sheet(html) { $("#layer").innerHTML = `<div class="scrim" data-a="closeSheet"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`; }
function closeSheet() { $("#layer").innerHTML = ""; }

function stopArt(u, cls = "art") {
  const c = ROUTE_HEX[u.route.num - 1]; const m = STOP_ART[u.src.deck];
  return `<svg class="${cls}" viewBox="0 0 160 100" role="img" aria-label="Ilustración de la parada ${esc(u.name)}"><rect width="160" height="100" rx="10" fill="${PP}"/><circle cx="128" cy="22" r="40" fill="${c}" opacity=".13"/>${m ? m(c) : ""}</svg>`;
}
