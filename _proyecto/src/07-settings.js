/* ---------- Ajustes ---------- */
function openSettings() {
  const s = S.settings;
  sheet(`<div class="between"><h2>Ajustes</h2><button class="icon-btn" data-a="closeSheet" aria-label="Cerrar">${IC.close}</button></div>
    <div class="field"><label for="st-name">Tu nombre</label><input id="st-name" value="${esc(s.name)}"></div>
    <div class="field"><label for="st-new">Palabras nuevas al día (de las ${NW})</label><select id="st-new">${[0, 5, 8, 10, 15, 20].map(n => `<option ${n === s.newPerDay ? "selected" : ""}>${n}</option>`).join("")}</select></div>
    <div class="field"><label for="st-goal">Objetivo diario (XP)</label><select id="st-goal">${[30, 60, 100, 150].map(n => `<option ${n === s.goal ? "selected" : ""}>${n}</option>`).join("")}</select></div>
    <div class="field"><label for="st-rate">Velocidad de la voz</label><select id="st-rate">${[[.8, "Lenta"], [1, "Normal"], [1.15, "Rápida"]].map(([v, t]) => `<option value="${v}" ${v === s.rate ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    <div class="field"><label for="st-size">Tamaño del texto</label><select id="st-size">${[[1, "Normal"], [1.12, "Grande"], [1.25, "Muy grande"]].map(([v, t]) => `<option value="${v}" ${v === s.textSize ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    <div class="field"><label for="st-theme">Apariencia</label><select id="st-theme">${[["auto", "Como el sistema"], ["light", "Clara"], ["dark", "Oscura"]].map(([v, t]) => `<option value="${v}" ${v === s.theme ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    <p class="small muted">Las frases, diálogos e historias grabados suenan aunque el iPhone esté en silencio. Lo que no está grabado (tarjetas que añadas tú, por ejemplo) usa la voz del navegador, que en silencio no suena.</p>
    <label class="row"><input type="checkbox" id="st-auto" ${s.autoSpeak ? "checked" : ""}> Leer en voz alta automáticamente</label>
    <label class="row"><input type="checkbox" id="st-sound" ${s.sound ? "checked" : ""}> Sonidos al acertar y fallar</label>
    <label class="row"><input type="checkbox" id="st-unlock" ${s.unlockAll ? "checked" : ""}> Desbloquear todas las paradas</label>
    ${"caches" in window && location.protocol === "https:" ? `<div class="stack" style="gap:6px"><b>Audio sin conexión</b><p class="small muted">Lo que ya has oído se queda en el móvil. Si vas a estar sin datos, puedes descargarlo todo antes (con wifi).</p><button class="btn sm" data-a="audioAll" style="align-self:flex-start">Descargar todo el audio</button></div>` : ""}
    <button class="btn primary" data-a="saveSettings">Guardar</button>
    <hr style="border:0;border-top:1px solid var(--line);width:100%">
    <div class="stack" style="gap:10px"><h3>Tu progreso</h3><p class="small"><b id="sync-in">${esc(syncInfo().t)}</b></p>
      <p class="small muted">${SYNC.mode === "github" ? "Se guarda solo en tu GitHub cada vez que respondes, y es el mismo en todos los dispositivos que conectes." : "Ahora mismo se guarda solo en este dispositivo. Conecta tu GitHub (abajo) y tu progreso será el mismo en el móvil y en el ordenador."}</p>
      ${ghSettingsHTML()}
      <h3>Pasar el progreso a mano</h3><p class="small muted">«Copiar progreso» copia un texto con todo lo que has hecho. «Pegar progreso» lo suma a lo que ya tienes aquí: no borra nada.</p>
      <div class="modes"><button class="btn sm" data-a="exportState">Copiar progreso</button><button class="btn sm" data-a="importOpen">Pegar progreso</button></div>
      <div id="imp" hidden class="stack" style="gap:8px"><div class="field"><label for="imp-t">Pega aquí el texto copiado</label><textarea id="imp-t"></textarea></div><button class="btn sm" data-a="importDo">Sumar este progreso</button></div></div>
    <div class="stack" style="gap:8px"><h3>Empezar de cero</h3><p class="small muted">Borra todo tu progreso en todos los dispositivos conectados. Si usas GitHub, las versiones anteriores siguen en el historial y podrás restaurarlas.</p><button class="btn sm" data-a="resetArm" id="reset-btn">Borrar todo el progreso</button></div>`);
  if (SYNC.mode === "github") ghLoadHist();
}
