const SYNC = {mode: "local"};
/* ===== Sincronización por GitHub =====
   Guarda el progreso en un gist
   SECRETO de tu propia cuenta de GitHub («Next Stop · progreso»), con un token que solo
   tiene permiso para gists. Usa mergeState (08-merge.js): nunca reemplaza, suma.
   Cada guardado crea una versión del gist: ese historial son las copias de seguridad. */
const GH_DESC = "Next Stop · progreso";
const GH_FILE = "next-stop.json";
const GH_API = "https://api.github.com";
const GH_NEW_TOKEN = "https://github.com/settings/tokens/new?scopes=gist&description=Next%20Stop%20(progreso)";
const lsGet = k => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const lsSet = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
const GH = {token: lsGet("ns-gh-token"), gist: lsGet("ns-gh-gist"), login: lsGet("ns-gh-login"), state: "off", lastAt: 0, sent: null, remote: null,
  busy: false, again: false, pt: 0, first: 0, retry: 0, rt: 0, err: "", hist: null, histErr: false};
async function ghFetch(path, opt = {}) {
  const r = await fetch(path.startsWith("http") ? path : GH_API + path, Object.assign({cache: "no-store"}, opt, {headers: Object.assign({
    "Authorization": "Bearer " + GH.token, "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"}, opt.body ? {"Content-Type": "application/json"} : {})}));
  if (r.status === 401 || r.status === 403) throw {code: r.status === 401 ? "badtoken" : "forbidden"};
  if (r.status === 404) throw {code: "notfound"};
  if (!r.ok) throw {code: "http" + r.status};
  return r.status === 204 ? null : r.json();
}
async function ghFileText(g) {
  const f = g && g.files && g.files[GH_FILE]; if (!f) return null;
  if (!f.truncated) return f.content;
  const r = await fetch(f.raw_url, {cache: "no-store"}); return r.ok ? r.text() : null;
}
// Busca el gist del progreso; si no existe, se creará en la primera subida
async function ghFind() {
  if (GH.gist) return GH.gist;
  for (let page = 1; page <= 5; page++) {
    const list = await ghFetch(`/gists?per_page=100&page=${page}`);
    const g = (list || []).find(x => x.description === GH_DESC && x.files && x.files[GH_FILE]);
    if (g) { GH.gist = g.id; lsSet("ns-gh-gist", g.id); return g.id; }
    if (!list || list.length < 100) break;
  }
  return null;
}
function ghParse(txt) { try { const d = JSON.parse(txt); return d && d.state ? Object.assign(d.state, {epoch: +d.epoch || 0}) : null; } catch { return null; } }
// Baja lo que hay en GitHub y lo fusiona con lo de este dispositivo
async function ghPull() {
  const id = await ghFind();
  if (!id) { GH.remote = null; GH.sent = ""; return; }
  const txt = await ghFileText(await ghFetch(`/gists/${id}`));
  GH.sent = txt || ""; const R = txt ? ghParse(txt) : null; GH.remote = R;
  if (R) applyMerged(mergeState(S, R));
}
const ghContent = () => JSON.stringify({app: "next-stop", v: 2, epoch: +S.epoch || 0, updatedAt: +S.updatedAt || Date.now(), xp: +S.xp || 0, state: S});
async function ghSync() {
  if (SYNC.mode !== "github") return;
  if (GH.busy) { GH.again = true; return; }
  clearTimeout(GH.pt); GH.first = 0;
  if (!navigator.onLine) { GH.state = "offline"; updateSyncBadge(); return; }
  GH.busy = true; GH.state = GH.lastAt ? "pending" : "connecting"; updateSyncBadge();
  try {
    await ghPull();                                    // leer, fusionar y luego escribir
    const R = GH.remote;
    if (R && (+R.epoch || 0) === (+S.epoch || 0) && progressScore(S) < progressScore(R)) throw {code: "guard"};
    const body = ghContent(), cmp = s => { try { const d = JSON.parse(s), st = Object.assign({}, d.state); delete st.updatedAt; return (+d.epoch || 0) + "|" + jstr(canon(st)); } catch { return s; } };
    if (!GH.remote || cmp(body) !== cmp(GH.sent)) {
      if (GH.gist) await ghFetch(`/gists/${GH.gist}`, {method: "PATCH", body: JSON.stringify({files: {[GH_FILE]: {content: body}}})});
      else { const g = await ghFetch(`/gists`, {method: "POST", body: JSON.stringify({description: GH_DESC, public: false, files: {[GH_FILE]: {content: body}}})}); GH.gist = g.id; lsSet("ns-gh-gist", g.id); }
      GH.sent = body; GH.hist = null;
    }
    GH.lastAt = Date.now(); GH.state = "ok"; GH.retry = 0; GH.err = "";
  } catch (e) {
    GH.err = (e && e.code) || "net";
    if (GH.err === "notfound" && GH.gist) { GH.gist = ""; lsSet("ns-gh-gist", ""); }
    GH.state = GH.err === "badtoken" ? "badtoken" : (navigator.onLine ? "error" : "offline");
    if (GH.err !== "badtoken" && GH.err !== "guard") { clearTimeout(GH.rt); GH.rt = setTimeout(ghSync, [5, 15, 45, 90, 180][Math.min(GH.retry++, 4)] * 1000); }
  }
  GH.busy = false; updateSyncBadge();
  if (GH.again) { GH.again = false; ghSync(); }
}
function ghSchedule(ms = 2500) {
  const now = Date.now(); if (!GH.first) GH.first = now;
  if (GH.state === "ok") { GH.state = "pending"; updateSyncBadge(); }
  clearTimeout(GH.pt); GH.pt = setTimeout(ghSync, Math.max(0, Math.min(ms, GH.first + 8000 - now)));
}
function ghStart() { if (SYNC.mode !== "local" || !GH.token) return; SYNC.mode = "github"; GH.state = "connecting"; updateSyncBadge(); ghSync(); }
// Engancha el guardado existente: en modo GitHub, cada save() programa una subida
function schedulePush() { if (SYNC.mode === "github") ghSchedule(); else updateSyncBadge(); }
function flushNow() { if (SYNC.mode === "github" && (GH.first || GH.state === "pending")) ghSync(); }
window.addEventListener("pagehide", flushNow);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushNow(); });
// Dos pestañas abiertas en el mismo navegador: cada una suma lo que guarda la otra
window.addEventListener("storage", e => { if (e.key !== LS_KEY || !e.newValue) return; try { applyMerged(mergeState(S, JSON.parse(e.newValue))); } catch {} });
document.addEventListener("visibilitychange", () => { if (SYNC.mode === "github" && document.visibilityState === "visible" && Date.now() - GH.lastAt > 20000) ghSync(); });
window.addEventListener("online", () => { GH.retry = 0; if (SYNC.mode === "github") ghSync(); });
window.addEventListener("offline", () => updateSyncBadge());
setInterval(() => { if (document.visibilityState === "visible") updateSyncBadge(); }, 15000);
setInterval(() => { if (SYNC.mode === "github" && document.visibilityState === "visible" && !GH.busy && Date.now() - GH.lastAt > 60000) ghSync(); }, 15000);
function syncInfo() {
  if (SYNC.mode !== "github") return {k: "warn", t: "Guardado solo aquí · activar GitHub"};
  if (GH.state === "badtoken") return {k: "warn", t: "El token de GitHub no funciona: revísalo en Ajustes"};
  if (GH.state === "offline" || !navigator.onLine) return {k: "wait", t: "Sin conexión: guardado aquí, se subirá al volver"};
  if (GH.state === "error") return {k: "warn", t: "No se pudo guardar en GitHub: guardado aquí, reintentando…"};
  if (GH.state === "connecting") return {k: "wait", t: "Conectando con tu GitHub…"};
  if (GH.busy || GH.state === "pending") return {k: "wait", t: "Guardando en tu GitHub…"};
  return {k: "on", t: `Guardado en tu GitHub · ${ago(GH.lastAt || Date.now())}`};
}
function syncBadge() { const i = syncInfo(); return `<button class="sync ${i.k}" id="sync" data-a="ghOpen" aria-live="polite"><i></i>${esc(i.t)}</button>`; }
function updateSyncBadge() { const b = $("#sync"); if (b) b.outerHTML = syncBadge(); const si = $("#sync-in"); if (si) si.textContent = syncInfo().t; const w = $("#sync-warn"); if (w) w.outerHTML = syncBanner(); }
function syncBanner() {
  if (SYNC.mode === "local") return `<section class="panel stack sync-warn" id="sync-warn"><div><div class="label">Tu progreso</div><h3>Ahora mismo se guarda solo en este dispositivo</h3></div>
    <p class="small">Conecta tu cuenta de GitHub (2 minutos, una vez en cada dispositivo) y tu progreso se guardará solo y será el mismo en el móvil y en el ordenador.</p>
    <button class="btn primary" data-a="ghOpen">Activar el guardado</button></section>`;
  const i = syncInfo(); return i.k === "warn" ? `<section class="panel stack sync-warn" id="sync-warn"><div><div class="label">Tu progreso</div><h3>${esc(i.t)}</h3></div><p class="small">No pierdes nada: se guarda en este dispositivo y se subirá en cuanto se pueda.</p>${GH.state === "badtoken" ? `<button class="btn sm" data-a="ghOpen">Revisar</button>` : ""}</section>` : `<div id="sync-warn" hidden></div>`;
}
function ghSettingsHTML() {
  if (SYNC.mode === "github") return `<div class="stack" style="gap:8px"><p class="small">Conectado a GitHub${GH.login ? ` como <b>${esc(GH.login)}</b>` : ""}. Tu progreso está en un gist secreto llamado «${esc(GH_DESC)}».</p>
    <h3>Copias de seguridad</h3><p class="small muted">Cada guardado queda como una versión en GitHub. Restaurar te devuelve a ese punto; antes se guarda cómo estás ahora.</p>
    <div id="gh-hist">${ghHistHTML()}</div>
    <button class="btn sm" data-a="ghOff" style="align-self:flex-start">Desconectar este dispositivo</button></div>`;
  return `<div class="stack" style="gap:10px" id="gh-setup"><h3>Guardar en tu GitHub</h3>
    <ol class="small gh-steps"><li>Abre <a href="${GH_NEW_TOKEN}" target="_blank" rel="noopener">este enlace de GitHub</a> (inicia sesión si te lo pide). Ya viene marcado solo el permiso <b>gist</b>.</li>
      <li>En «Expiration» elige <b>No expiration</b>, baja y pulsa <b>Generate token</b>.</li>
      <li>Copia el código que empieza por <code>ghp_</code> y pégalo aquí.</li></ol>
    <div class="field"><label for="gh-tok">Token de GitHub</label><input id="gh-tok" type="password" autocomplete="off" spellcheck="false" placeholder="ghp_…"></div>
    <button class="btn sm primary" data-a="ghConnect" style="align-self:flex-start">Conectar</button>
    ${pfToken() ? `<button class="btn sm" data-a="ghReuse" style="align-self:flex-start">Usar el token de Prossima Fermata</button>` : ""}
    <p class="small muted">Repite esto en cada dispositivo (puedes usar el mismo token, también el de Prossima Fermata: cada app guarda en un gist distinto). El token solo deja tocar tus gists; se guarda únicamente en este dispositivo.</p></div>`;
}
function ghHistHTML() {
  if (GH.histErr) return `<p class="small muted">No se pudo cargar el historial.</p>`;
  if (!GH.hist) return `<p class="small muted">Cargando versiones…</p>`;
  if (!GH.hist.length) return `<p class="small muted">Todavía no hay versiones.</p>`;
  return `<div class="list">${GH.hist.map(h => `<div class="li"><span class="grow"><b>${esc(fmtDay(h.day))}</b><br><span class="small muted">${esc(h.time)}</span></span><button class="btn sm" data-a="ghRestore" data-v="${esc(h.sha)}">Restaurar</button></div>`).join("")}</div>`;
}
async function ghLoadHist() {
  if (SYNC.mode !== "github" || !GH.gist) { GH.hist = []; const b0 = $("#gh-hist"); if (b0) b0.innerHTML = ghHistHTML(); return; }
  try {
    const list = await ghFetch(`/gists/${GH.gist}/commits?per_page=100`);
    const byDay = {}; for (const c of list || []) { const d = new Date(c.committed_at); const day = dayKey(Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5)); if (!byDay[day]) byDay[day] = {sha: c.version, day, time: "Última versión del día · " + d.toLocaleTimeString("es-ES", {hour: "2-digit", minute: "2-digit"})}; }
    GH.hist = Object.values(byDay).slice(0, 30); GH.histErr = false;
  } catch { GH.histErr = true; }
  const b = $("#gh-hist"); if (b) b.innerHTML = ghHistHTML();
}
// Si en este navegador ya está conectada la app de italiano, se puede usar su mismo token (el gist es otro)
const pfToken = () => lsGet("pf-gh-token");
Object.assign(A, {
  ghOpen: () => { openSettings(); setTimeout(() => { const s = $("#gh-setup") || $("#gh-hist"); if (s) s.scrollIntoView({block: "center"}); }, 80); },
  ghReuse: el => { const i = $("#gh-tok"); if (i) i.value = pfToken(); A.ghConnect(el); },
  ghConnect: async el => {
    const tok = ($("#gh-tok") || {}).value ? $("#gh-tok").value.trim() : "";
    if (!/^(ghp_|github_pat_|gho_)[A-Za-z0-9_]{20,}$/.test(tok)) return toast("Eso no parece un token de GitHub (empieza por ghp_)");
    el.disabled = true; el.textContent = "Comprobando…";
    GH.token = tok;
    try {
      const u = await ghFetch("/user"); GH.login = u && u.login || ""; lsSet("ns-gh-login", GH.login); lsSet("ns-gh-token", tok);
      SYNC.mode = "github"; GH.state = "connecting"; await ghSync();
      closeSheet(); render(); toast(GH.state === "ok" ? "Conectado: tu progreso se guarda en GitHub" : "Conectado; terminando de sincronizar…");
    } catch (e) {
      GH.token = ""; el.disabled = false; el.textContent = "Conectar";
      toast(e && e.code === "badtoken" ? "GitHub no acepta ese token. Genera uno nuevo con el permiso «gist»." : "No se pudo conectar con GitHub. Prueba otra vez.");
    }
  },
  ghOff: () => { lsSet("ns-gh-token", ""); lsSet("ns-gh-gist", ""); lsSet("ns-gh-login", ""); Object.assign(GH, {token: "", gist: "", login: "", state: "off"}); SYNC.mode = "local"; closeSheet(); render(); toast("Este dispositivo ya no guarda en GitHub"); },
  ghRestore: async el => {
    if (!el.dataset.armed) { el.dataset.armed = "1"; el.textContent = "Toca otra vez"; el.style.color = "var(--bad)"; return; }
    el.disabled = true; el.textContent = "Restaurando…";
    try {
      const g = await ghFetch(`/gists/${GH.gist}/${el.dataset.v}`); const st = ghParse(await ghFileText(g)); if (!st) throw 0;
      const now = migrate(st); now.epoch = Date.now(); now.updatedAt = Date.now();
      S = now; saveLocal(); applyPrefs(); await ghSync();
      closeSheet(); STACK.length = 0; VIEW = {name: "today"}; render(); toast("Versión restaurada");
    } catch { el.disabled = false; el.textContent = "Restaurar"; delete el.dataset.armed; toast("No se pudo restaurar. Prueba otra vez."); }
  },
});
// Restaurar desde GitHub crea una versión nueva, así que la anterior también queda en el historial.
setTimeout(ghStart, 0);
/* ===== FIN sincronización por GitHub ===== */
