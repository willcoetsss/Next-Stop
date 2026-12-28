/* ---------- Arranque ---------- */
let THEME_SET = false;
function applyPrefs() {
  const r = document.documentElement; const s = S.settings;
  r.style.setProperty("--fs", s.textSize || 1);
  if (s.theme === "light" || s.theme === "dark") { r.dataset.theme = s.theme; THEME_SET = true; }
  else if (THEME_SET) { delete r.dataset.theme; THEME_SET = false; }
}
let rzT; window.addEventListener("resize", () => { clearTimeout(rzT); rzT = setTimeout(() => { if (VIEW.name === "route" && $("#map")) mapApply(mapTarget()); }, 150); });
applyPrefs();
render();
if ("serviceWorker" in navigator && location.protocol === "https:") {
  // Al llegar una versión nueva de la app, recarga sola (salvo en mitad de un ejercicio)
  const hadCtrl = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadCtrl && !reloaded && !SES) { reloaded = true; location.reload(); } });
  navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {});
}
