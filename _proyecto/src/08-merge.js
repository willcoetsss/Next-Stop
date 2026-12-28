/* Fusión de progresos: tal cual la de Prossima Fermata. Nunca se reemplaza un progreso por otro: se suman campo a campo.
   Un progreso solo puede «retroceder» a propósito (restaurar una versión o borrar todo): eso sube `epoch`, y gana el epoch más alto. */
const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
// Copia con las claves ordenadas: así dos fusiones iguales dan exactamente el mismo texto
const canon = x => Array.isArray(x) ? x.map(canon) : (x && typeof x === "object") ? Object.fromEntries(Object.keys(x).sort().filter(k => x[k] !== undefined).map(k => [k, canon(x[k])])) : x;
const jstr = x => JSON.stringify(x === undefined ? null : x);
const jcmp = (a, b) => { const x = jstr(a), y = jstr(b); return x === y ? 0 : x > y ? 1 : -1; };
const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
// Fusión «monótona»: números → máximo; booleanos → o; objetos → unión de claves; listas de números → máximo por posición.
function gmax(a, b) {
  if (a === undefined || a === null) return canon(b);
  if (b === undefined || b === null) return canon(a);
  if (typeof a === "number" && typeof b === "number") return Math.max(a, b);
  if (typeof a === "boolean" && typeof b === "boolean") return a || b;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length === b.length && a.every(x => typeof x === "number") && b.every(x => typeof x === "number")) return a.map((x, i) => Math.max(x, b[i]));
    return canon(jcmp(a, b) >= 0 ? a : b);
  }
  if (isObj(a) && isObj(b)) { const o = {}; for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) o[k] = gmax(a[k], b[k]); return o; }
  return canon(jcmp(a, b) >= 0 ? a : b);
}
function mapMerge(a, b, pick) {
  a = isObj(a) ? a : {}; b = isObj(b) ? b : {}; const o = {};
  for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) o[k] = canon(k in a && k in b ? pick(a[k], b[k]) : (k in a ? a[k] : b[k]));
  return o;
}
const rankPick = rank => (a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i] ? a : b; return jcmp(a, b) >= 0 ? a : b; };
// Tarjeta: gana la del repaso más reciente (t); en datos antiguos sin t, la que lleva más repasos y vence más tarde.
const pickSrs = rankPick(s => [+s.t || 0, +s.r || 0, +s.d || 0, +s.i || 0, +s.l || 0]);
const errTs = e => +e.ts || (+e.d || 0) * 864e5;
const pickErr = rankPick(e => [errTs(e), +e.n || 0]);
// Listas con borrado (tarjetas propias, mazos de Claude): unión por id; un borrado gana si es posterior a la creación.
function listMerge(a, b, del, at) {
  const m = {};
  for (const x of [].concat(Array.isArray(a) ? a : [], Array.isArray(b) ? b : [])) {
    if (!x || x.id === undefined) continue;
    const k = String(x.id); m[k] = m[k] ? (at(x) !== at(m[k]) ? (at(x) > at(m[k]) ? x : m[k]) : (jcmp(x, m[k]) >= 0 ? x : m[k])) : x;
  }
  return Object.values(m).filter(x => !(del[x.id] >= at(x))).sort((x, y) => at(x) - at(y) || (String(x.id) > String(y.id) ? 1 : -1)).map(clone);
}
const sumVals = o => Object.values(o || {}).reduce((n, v) => n + (+v || 0), 0);
const PREFS = ["settings", "vpref", "placed", "diaryDraft", "aiErr", "fir"];
function mergeState(a, b) {
  a = migrate(JSON.parse(jstr(a))); b = migrate(JSON.parse(jstr(b)));
  const ea = +a.epoch || 0, eb = +b.epoch || 0;
  if (ea !== eb) return canon(ea > eb ? a : b);
  const ua = +a.updatedAt || 0, ub = +b.updatedAt || 0;
  const newer = ua !== ub ? (ua > ub ? a : b) : (jcmp(a, b) >= 0 ? a : b);
  const o = {};
  for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) o[k] = PREFS.includes(k) ? canon(newer[k] !== undefined ? newer[k] : (a[k] !== undefined ? a[k] : b[k])) : gmax(a[k], b[k]);
  o.v = Math.max(+a.v || 1, +b.v || 1); o.epoch = ea; o.updatedAt = Math.max(ua, ub);
  o.onboarded = !!(a.onboarded || b.onboarded);
  o.srs = mapMerge(a.srs, b.srs, pickSrs);
  const nt = [a.newToday, b.newToday].filter(isObj);
  o.newToday = nt.length < 2 ? canon(nt[0] || null) : (nt[0].d !== nt[1].d ? canon(nt[0].d > nt[1].d ? nt[0] : nt[1]) : {d: nt[0].d, n: Math.max(+nt[0].n || 0, +nt[1].n || 0)});
  // XP exacta aunque estudies el mismo día en dos dispositivos: cada dispositivo lleva su propio contador (dx)
  o.dx = gmax(a.dx || {}, b.dx || {});
  const old = dayKey(dayNum() - 60);
  for (const dv of Object.keys(o.dx)) { for (const d of Object.keys(o.dx[dv])) if (d < old) delete o.dx[dv][d]; if (!Object.keys(o.dx[dv]).length) delete o.dx[dv]; }
  o.days = gmax(a.days || {}, b.days || {});
  for (const dv of Object.keys(o.dx)) for (const [d, n] of Object.entries(o.dx[dv])) o.days[d] = o.days[d] || 0;
  for (const d of Object.keys(o.days)) { let s = 0; for (const dv of Object.keys(o.dx)) s += +o.dx[dv][d] || 0; o.days[d] = Math.max(o.days[d], s); }
  o.days = Object.fromEntries(Object.keys(o.days).sort().map(k => [k, o.days[k]]));
  o.xp = Math.max(+a.xp || 0, +b.xp || 0, sumVals(o.days));
  o.customDel = gmax(a.customDel || {}, b.customDel || {});
  o.custom = listMerge(a.custom, b.custom, o.customDel, c => +c.at || 0);
  o.aiDecksDel = gmax(a.aiDecksDel || {}, b.aiDecksDel || {});
  o.aiDecks = listMerge(a.aiDecks, b.aiDecks, o.aiDecksDel, d => +d.at || parseInt(d.id, 36) || 0);
  o.errorsFix = gmax(a.errorsFix || {}, b.errorsFix || {});
  const fk = Object.keys(o.errorsFix); if (fk.length > 300) fk.sort((x, y) => o.errorsFix[x] - o.errorsFix[y] || (x > y ? 1 : -1)).slice(0, fk.length - 300).forEach(k => delete o.errorsFix[k]);
  const er = mapMerge(a.errors, b.errors, pickErr);
  for (const k of Object.keys(er)) if (!(+er[k].n > 0) || o.errorsFix[k] >= errTs(er[k])) delete er[k];
  const ek = Object.keys(er); if (ek.length > 80) ek.sort((x, y) => errTs(er[x]) - errTs(er[y]) || (x > y ? 1 : -1)).slice(0, ek.length - 80).forEach(k => delete er[k]);
  o.errors = er;
  const reps = {}; for (const r of [].concat(a.aiReports || [], b.aiReports || [])) reps[jstr(r)] = r;
  o.aiReports = Object.keys(reps).sort((x, y) => (String(reps[x].d || "") > String(reps[y].d || "") ? 1 : String(reps[x].d || "") < String(reps[y].d || "") ? -1 : x > y ? 1 : -1)).slice(-10).map(k => canon(reps[k]));
  const dia = {}; for (const e of [].concat(a.diary || [], b.diary || [])) { if (!e || !e.d) continue; const c = dia[e.d]; dia[e.d] = !c ? e : (!!e.res !== !!c.res ? (e.res ? e : c) : (jcmp(e, c) >= 0 ? e : c)); }
  o.diary = Object.keys(dia).sort().slice(-40).map(k => canon(dia[k]));
  return Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));
}
// Una medida del progreso, solo para comprobar que nunca se sube algo con menos progreso que la nube.
const progressScore = s => (+s.xp || 0) + 10 * Object.values(s.units || {}).filter(u => u && u.done).length + Object.keys(s.srs || {}).length;
const coreOf = s => { const c = Object.assign({}, s); delete c.srs; return c; };

function ago(ms) {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 10) return "ahora mismo"; if (s < 60) return `hace ${s} s`;
  const m = Math.round(s / 60); if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60); return h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`;
}
function fmtDay(d) { if (!d) return ""; const [y, m, dd] = String(d).split("-").map(Number); const ES_M = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]; return `${dd} de ${ES_M[m - 1]} de ${y}`; }
function applyMerged(M) {
  if (jstr(M) === jstr(S)) return false;
  S = M; saveLocal(); applyPrefs();
  if (!SES && VIEW.name !== "dialog" && !document.querySelector("#main input:focus, #main textarea:focus, #main select:focus")) render();
  return true;
}
