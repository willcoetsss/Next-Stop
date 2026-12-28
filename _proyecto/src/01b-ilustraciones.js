/* ---------- Ilustraciones de las paradas (SVG propio, estilo cartel de metro) ---------- */
// Paleta fija de cartel: cada ilustración lleva su propio fondo, así se lee igual en claro y en oscuro.
const PK = "#1B1F23", PP = "#F3EFE4", PY = "#F2B705", PW = "#FFFFFF", PS = "#7FB6D9", PR = "#D52B1E", PG = "#00843D";
const sk = (w = 4) => `stroke="${PK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const STOP_ART = {
  hello: c => `<path d="M30 22h62a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H54l-14 12v-12h-10a10 10 0 0 1-10-10V32a10 10 0 0 1 10-10z" fill="${c}"/>
    <text x="61" y="50" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="20" fill="${PW}">Hello!</text>
    <path d="M100 48h36a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8h-6v9l-11-9h-19a8 8 0 0 1-8-8V56a8 8 0 0 1 8-8z" fill="${PW}" ${sk(3.5)}/>
    <circle cx="108" cy="62" r="3" fill="${PK}"/><circle cx="118" cy="62" r="3" fill="${PK}"/><circle cx="128" cy="62" r="3" fill="${PK}"/>`,
  cafe: c => `<ellipse cx="68" cy="80" rx="40" ry="7" fill="${PW}" ${sk(3.5)}/><path d="M42 46h52l-6 30H48z" fill="${c}" ${sk(3.5)}/><path d="M94 52h6a8 8 0 0 1 0 16h-9" fill="none" ${sk(3.5)}/>
    <path d="M58 38c-4-6 4-9 0-16M70 38c-4-6 4-9 0-16M82 38c-4-6 4-9 0-16" fill="none" ${sk(3)}/>
    <path d="M112 76c4-16 20-24 34-18-10 0-16 8-14 18z" fill="${PY}" ${sk(3)}/><path d="M121 64l5 8M131 60l3 10" ${sk(2.5)}/>`,
  family: c => `<circle cx="50" cy="34" r="10" fill="${PY}" ${sk(3.5)}/><path d="M34 84V62a16 16 0 0 1 32 0v22z" fill="${c}" ${sk(3.5)}/>
    <circle cx="104" cy="30" r="11" fill="${PY}" ${sk(3.5)}/><path d="M86 84V60a18 18 0 0 1 36 0v24z" fill="${PS}" ${sk(3.5)}/>
    <circle cx="77" cy="54" r="7" fill="${PY}" ${sk(3)}/><path d="M66 84V73a11 11 0 0 1 22 0v11z" fill="${PW}" ${sk(3)}/>`,
  daily: c => `<circle cx="80" cy="50" r="34" fill="${PW}" ${sk(4)}/>${Array.from({length:12}, (_, i) => { const a = i * Math.PI / 6; return `<path d="M${80 + 26 * Math.sin(a)} ${50 - 26 * Math.cos(a)}L${80 + 30 * Math.sin(a)} ${50 - 30 * Math.cos(a)}" ${sk(i % 3 ? 2.5 : 4.5)}/>`; }).join("")}
    <path d="M80 50L80 28M80 50L96 58" ${sk(4.5)}/><path d="M80 50L66 72" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/><circle cx="66" cy="72" r="4" fill="${c}"/><circle cx="80" cy="50" r="3.5" fill="${PK}"/>`,
  town: c => `<path d="M14 84V54h18v30M36 84V40h22v44M110 84V46h20v38M132 84V58h16v26" fill="${PW}" ${sk(3)}/>
    <path d="M62 84V48l18-14 18 14v36z" fill="${c}" ${sk(3.5)}/><path d="M66 48V24M80 34V14M94 48V24" ${sk(3)}/><path d="M74 84V66a6 6 0 0 1 12 0v18" fill="${PK}"/>
    <path d="M8 86h144" ${sk(4)}/><rect x="40" y="48" width="6" height="6" fill="${PK}"/><rect x="48" y="62" width="6" height="6" fill="${PK}"/><rect x="116" y="54" width="8" height="6" fill="${PK}"/>`,
  food: c => `<path d="M22 30h116l-8 16H30z" fill="${PW}" ${sk(3.5)}/><path d="M41 30l-4 16M60 30l-2 16M80 30v16M100 30l2 16M119 30l4 16" stroke="${c}" stroke-width="9"/>
    <path d="M30 46v38M130 46v38" ${sk(3.5)}/><rect x="40" y="64" width="80" height="20" rx="2" fill="${PY}" ${sk(3.5)}/>
    <circle cx="54" cy="60" r="7" fill="${PR}" ${sk(3)}/><circle cx="70" cy="58" r="7" fill="${PR}" ${sk(3)}/><circle cx="90" cy="60" r="7" fill="#F08A1C" ${sk(3)}/><circle cx="106" cy="58" r="7" fill="${PG}" ${sk(3)}/>`,
  house: c => `<path d="M40 50l40-30 40 30" fill="none" ${sk(4)}/><path d="M48 46v38h64V46" fill="${PW}" ${sk(3.5)}/><path d="M44 52l36-27 36 27" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="58" y="56" width="18" height="16" fill="${PS}" ${sk(3)}/><path d="M67 56v16M58 64h18" ${sk(2)}/><rect x="86" y="58" width="16" height="26" fill="${PY}" ${sk(3)}/>
    <path d="M128 84v-14M128 70c-8-2-10-10-6-16 6 2 8 8 6 16zM128 70c8-2 10-10 6-16-6 2-8 8-6 16z" fill="${PG}" ${sk(2.5)}/><path d="M24 86h112" ${sk(4)}/>`,
  leisure: c => `<circle cx="122" cy="26" r="13" fill="${PY}" ${sk(3)}/><circle cx="48" cy="68" r="16" fill="none" ${sk(4)}/><circle cx="104" cy="68" r="16" fill="none" ${sk(4)}/>
    <path d="M48 68l18-26h30l8 26M66 42l14 26 16-26M62 36h12M96 42l-4-8h8" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  travel: c => `<rect x="40" y="38" width="64" height="46" rx="8" fill="${c}" ${sk(3.5)}/><path d="M60 38v-8a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v8" fill="none" ${sk(3.5)}/>
    <path d="M56 38v46M88 38v46" stroke="${PK}" stroke-width="2.5" opacity=".5"/><circle cx="72" cy="56" r="8" fill="${PY}" ${sk(2.5)}/><rect x="90" y="62" width="12" height="9" fill="${PW}" ${sk(2)}/>
    <path d="M110 30c10-4 22-6 34-14" fill="none" stroke="${PK}" stroke-width="2.5" stroke-dasharray="4 5"/><path d="M144 16l-10 1 4 5z" fill="${PK}"/>`,
  office: c => `<path d="M24 86h112" ${sk(4)}/><path d="M52 84l4-24h48l4 24z" fill="${c}" ${sk(3.5)}/><path d="M60 60l-4-24h48l-4 24z" fill="${PW}" ${sk(3.5)}/>
    <path d="M70 36l2-8h16l2 8M104 46h10l-6 10" fill="none" ${sk(3.5)}/><path d="M80 60v24" stroke="${PK}" stroke-width="2.5"/>
    <circle cx="128" cy="40" r="14" fill="${PY}" ${sk(3)}/><path d="M128 40v-6M128 40l4 4" ${sk(2.5)}/>`,
  shopping: c => `<path d="M34 42h44l4 44H30z" fill="${c}" ${sk(3.5)}/><path d="M46 42v-8a10 10 0 0 1 20 0v8" fill="none" ${sk(3.5)}/>
    <path d="M80 50h48l4 36H76z" fill="${PW}" ${sk(3.5)}/><path d="M94 50v-6a10 10 0 0 1 20 0v6" fill="none" ${sk(3.5)}/><text x="104" y="76" text-anchor="middle" font-family="Newsreader,serif" font-style="italic" font-size="17" fill="${PK}">sale</text>`,
  childhood: c => `<path d="M88 18l26 22-26 26-26-26z" fill="${c}" ${sk(3.5)}/><path d="M88 18v48M62 40h52" ${sk(2.5)}/>
    <path d="M88 66c-6 8 4 12-2 20M86 72l-6 4M86 80l6 2" fill="none" ${sk(2.5)}/><path d="M24 86c20-8 40-8 60 0" fill="none" stroke="${PG}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="36" cy="30" r="10" fill="${PY}" ${sk(3)}/>`,
  health: c => `<path d="M72 18h16v16h16v16H88v16H72V50H56V34h16z" fill="${PG}" ${sk(3.5)}/><path d="M80 66v20M60 86h40" ${sk(4)}/>
    <path d="M118 40a12 12 0 1 1 0 24" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="118" cy="40" r="4" fill="${PK}"/>`,
  work: c => `<rect x="30" y="66" width="56" height="12" rx="2" fill="${c}" ${sk(3)}/><rect x="34" y="54" width="50" height="12" rx="2" fill="${PY}" ${sk(3)}/><rect x="28" y="42" width="54" height="12" rx="2" fill="${PS}" ${sk(3)}/>
    <rect x="96" y="40" width="40" height="28" rx="3" fill="${PW}" ${sk(3.5)}/><path d="M90 78h52l-6-10h-40z" fill="${PK}"/><path d="M104 50h20M104 58h14" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
  describe: c => `<path d="M80 22v58M56 86h48M40 34h80" ${sk(4)}/><path d="M40 34l-14 26h28zM120 34l-14 22h28z" fill="none" ${sk(2.5)}/>
    <path d="M24 60a16 8 0 0 0 32 0z" fill="${c}" ${sk(3)}/><path d="M104 56a16 8 0 0 0 32 0z" fill="${PY}" ${sk(3)}/><circle cx="80" cy="22" r="5" fill="${PK}"/>`,
  eating: c => `<path d="M40 50h70v26a10 10 0 0 1-10 10H50a10 10 0 0 1-10-10z" fill="${c}" ${sk(3.5)}/><path d="M34 50h82" ${sk(4)}/>
    <path d="M58 42c-4-6 4-10 0-16M76 42c-4-6 4-10 0-16M94 42c-4-6 4-10 0-16" fill="none" ${sk(3)}/>
    <rect x="120" y="30" width="26" height="34" rx="2" fill="${PW}" ${sk(3)}/><path d="M126 40h14M126 47h14M126 54h9" ${sk(2)}/>`,
  friends: c => `<rect x="44" y="44" width="72" height="40" fill="${c}" ${sk(3.5)}/><rect x="38" y="34" width="84" height="12" fill="${c}" ${sk(3.5)}/>
    <path d="M80 34v50" stroke="${PY}" stroke-width="8"/><path d="M80 34c-12-14-26-6-16 0zM80 34c12-14 26-6 16 0z" fill="${PY}" ${sk(3)}/>`,
  opinions: c => `<path d="M24 24h54a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8H48l-12 10V58H24a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" fill="${c}" ${sk(3)}/><text x="51" y="50" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="22" fill="${PW}">!</text>
    <path d="M136 40H84a8 8 0 0 0-8 8v18a8 8 0 0 0 8 8h28l12 10V74h12a8 8 0 0 0 8-8V48a8 8 0 0 0-8-8z" fill="${PY}" ${sk(3)}/><text x="110" y="66" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="22" fill="${PK}">?</text>`,
  history: c => `<path d="M28 80c18-6 34-6 52 0 18-6 34-6 52 0V44c-18-6-34-6-52 0-18-6-34-6-52 0z" fill="${PW}" ${sk(3.5)}/><path d="M80 44v36" ${sk(3)}/>
    <path d="M58 44V24h6v6h6v-6h6v6h4V16l4-6 4 6v14h4v-6h6v6h6v-6h6v20" fill="${c}" ${sk(3)}/>`,
  dreams: c => `<path d="M30 70c16-8 84-8 100 0v12H30z" fill="${PS}" ${sk(3)}/><path d="M50 74c8-3 16-3 24 0M88 74c8-3 16-3 24 0" fill="none" stroke="${PW}" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="80" cy="50" r="8" fill="${PY}" ${sk(3)}/><path d="M80 60v6" ${sk(2.5)} stroke-dasharray="2 4"/>
    <path d="M118 14l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="${c}" ${sk(2.5)}/><path d="M112 34l-30 6" fill="none" stroke="${PK}" stroke-width="2" stroke-dasharray="3 5"/>`,
  phrasal: c => `<path d="M80 16a24 24 0 0 1 14 44v8H66v-8a24 24 0 0 1 14-44z" fill="${PY}" ${sk(3.5)}/><path d="M68 74h24M70 82h20" ${sk(3.5)}/>
    <path d="M74 52l6-10 6 10" fill="none" ${sk(2.5)}/><path d="M40 40H28M132 40h-12M48 18l-8-8M112 18l8-8" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,
  news: c => `<rect x="34" y="20" width="84" height="64" rx="3" fill="${PW}" ${sk(3.5)}/><rect x="42" y="28" width="68" height="12" fill="${c}"/><text x="76" y="38" text-anchor="middle" font-family="Newsreader,serif" font-weight="600" font-size="10" fill="${PW}">DAILY NEWS</text>
    <rect x="42" y="46" width="28" height="22" fill="${PS}"/><path d="M76 48h34M76 55h34M76 62h26M42 74h68" ${sk(2.5)}/><path d="M118 32h8v46a6 6 0 0 1-6 6h-2" fill="none" ${sk(3)}/>`,
  places: c => `<path d="M14 84L52 28l24 34 16-20 54 42z" fill="${PG}" ${sk(3.5)}/><path d="M52 28l-12 18 8 4 6-6 8 6 4-4z" fill="${PW}" ${sk(3)}/><circle cx="118" cy="24" r="11" fill="${PY}" ${sk(3)}/><path d="M8 86h144" ${sk(4)}/><path d="M104 84c-4-10 10-12 4-22" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
  weather: c => `<path d="M80 18c24 0 42 16 44 36-6-5-14-5-20 0-7-5-17-5-24 0-7-5-17-5-24 0-6-5-14-5-20 0 2-20 20-36 44-36z" fill="${c}" ${sk(3.5)}/><path d="M80 12v6M80 54v24a7 7 0 0 1-14 0" fill="none" ${sk(3.5)}/><path d="M28 62l-4 10M44 72l-4 10M112 66l-4 10M130 60l-4 10M98 78l-3 8" stroke="${PS}" stroke-width="4" stroke-linecap="round"/>`,
  chores: c => `<path d="M112 14L70 62" ${sk(5)}/><path d="M72 56l14 12-16 20-26-8c10-4 20-12 28-24z" fill="${PY}" ${sk(3.5)}/><path d="M58 76l8 6M66 70l9 7" ${sk(2.5)}/><path d="M100 58h36l-5 28h-26z" fill="${c}" ${sk(3.5)}/><path d="M100 58c4-16 32-16 36 0" fill="none" ${sk(3)}/><circle cx="40" cy="30" r="6" fill="${PW}" ${sk(2.5)}/><circle cx="54" cy="20" r="4" fill="${PW}" ${sk(2.5)}/>`,
  feelings: c => `<circle cx="52" cy="50" r="28" fill="${PY}" ${sk(3.5)}/><circle cx="43" cy="44" r="3.5" fill="${PK}"/><circle cx="61" cy="44" r="3.5" fill="${PK}"/><path d="M40 57c6 9 18 9 24 0" fill="none" ${sk(3.5)}/><circle cx="110" cy="54" r="24" fill="${c}" ${sk(3.5)}/><circle cx="102" cy="50" r="3" fill="${PW}"/><circle cx="118" cy="50" r="3" fill="${PW}"/><path d="M100 66c5-7 15-7 20 0" fill="none" stroke="${PW}" stroke-width="3.5" stroke-linecap="round"/>`,
  arts: c => `<path d="M24 16h112v10c-6 20-14 28-26 32V26H50v32C38 54 30 46 24 26z" fill="${c}" ${sk(3.5)}/><path d="M34 86h92" ${sk(4)}/><path d="M66 86v-6h28v6" fill="${PY}" ${sk(3)}/><circle cx="80" cy="46" r="10" fill="${PW}" ${sk(3)}/><path d="M70 80l3-20h14l3 20z" fill="${PK}"/><path d="M72 62h16" stroke="${PW}" stroke-width="3"/><circle cx="77" cy="45" r="1.6" fill="${PK}"/><circle cx="83" cy="45" r="1.6" fill="${PK}"/>`,
  incidents: c => `<path d="M80 16l40 68H40z" fill="${PY}" ${sk(4)}/><path d="M80 38v22" ${sk(6)}/><circle cx="80" cy="73" r="4" fill="${PK}"/><path d="M22 30l10 8M18 50h12M138 30l-10 8M142 50h-12" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>`,
  music: c => `<path d="M64 70V26l48-10v44" fill="none" ${sk(4.5)}/><path d="M64 38l48-10" ${sk(4.5)}/><ellipse cx="54" cy="72" rx="12" ry="9" fill="${c}" ${sk(3.5)}/><ellipse cx="102" cy="62" rx="12" ry="9" fill="${c}" ${sk(3.5)}/><path d="M24 30c6-6 10 6 16 0M126 78c6-6 10 6 16 0" fill="none" stroke="${PY}" stroke-width="4" stroke-linecap="round"/>`,
  regrets: c => `<circle cx="80" cy="50" r="32" fill="${PW}" ${sk(4)}/><path d="M80 50V28M80 50l-15 9" ${sk(4.5)}/><path d="M36 50a44 44 0 0 1 24-39" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M26 42l10 12 11-11z" fill="${c}" ${sk(2.5)}/><circle cx="80" cy="50" r="3.5" fill="${PK}"/>`,
  mystery: c => `<circle cx="72" cy="44" r="25" fill="${PS}" ${sk(4.5)}/><path d="M91 62l26 24" ${sk(8)}/><path d="M64 50c-2-14 16-14 14-3-1 5-6 5-6 10" fill="none" ${sk(3.5)}/><circle cx="72" cy="61" r="2.6" fill="${PK}"/><path d="M116 22c6 0 8 6 4 10s-10 2-10-3M132 34c5 1 6 7 2 10" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,
  services: c => `<path d="M104 18a18 18 0 0 0-22 23L46 74a8 8 0 0 0 11 11l34-35a18 18 0 0 0 23-22l-11 10-9-2-2-9z" fill="${c}" ${sk(3.5)}/><path d="M36 20l12 4 4 10 40 40" fill="none" ${sk(4)}/><path d="M90 68l22 18 8-8-20-20z" fill="${PY}" ${sk(3.5)}/>`,
  nature: c => `<path d="M10 74c20-12 40-12 60 0s50 10 80 0v14H10z" fill="${PS}" ${sk(3)}/><path d="M28 66L58 26l22 30 16-18 34 30" fill="${PG}" ${sk(3.5)}/><path d="M112 66V50M112 52c-9-2-11-12-6-20 8 4 11 12 6 20z" fill="${c}" ${sk(3)}/><path d="M54 82c5-3 10-3 15 0" fill="none" stroke="${PW}" stroke-width="3" stroke-linecap="round"/><circle cx="126" cy="20" r="9" fill="${PY}" ${sk(3)}/>`,
};
