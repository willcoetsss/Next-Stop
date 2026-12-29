# Fuentes de Next Stop

App para aprender inglés británico desde el español, en tren por Inglaterra. Hecha sobre la arquitectura de Prossima Fermata.
Web: https://willcoetsss.github.io/Next-Stop/ (GitHub Pages, rama `main`). **Es la única copia: no hay versión en Claude.**

`index.html`, `sw.js`, `manifest.webmanifest` y `dunno.svg` se generan: no se editan a mano.

| Carpeta | Qué hay |
|---|---|
| `contenido/` | Textos. `FORMATO.md` explica el formato; `plan.json` dice qué lleva cada parada; `b1…b10.txt` son los lotes por línea; `comun.txt`, falsos amigos; `pronunciacion.txt`; `palabras/w1…w5.txt`, las 3000 palabras por frecuencia |
| `contenido.py`, `validar.py` | Lector y validador: `python3 _proyecto/validar.py` |
| `src/` | Código por módulos (se unen por orden de nombre). `08-merge.js` es la fusión de progresos de Prossima Fermata, sin cambios; `11-ghsync.js`, el guardado en el gist |
| `mapa/` | `routes.json` (ciudades, líneas, conexiones), `geomap.py`; `prep_geo.py` simplificó los límites oficiales (ONS y Natural Earth) |
| `logo/` | `plato.py` dibuja el logo; `render.js` saca los PNG |
| `audio/` | `textos.py` (qué se graba y con qué voz), `fonetica.py` (correcciones de pronunciación), `generar.py` (Kokoro). Los MP3 van en `/audio`, con la huella del texto como nombre |
| `pruebas/` | `test_gh.js` (guardado), `test_sw.js` (sin conexión y actualizaciones), `test_v5.js` (quien venía de la v4 no pierde nada) y `humo.js` (pantallas y ejercicios, móvil y escritorio, claro y oscuro) |

## Cambiar algo
1. Edita la fuente y pasa `python3 _proyecto/validar.py`.
2. Sube el número de `version.txt` (así el móvil se actualiza solo).
3. `python3 _proyecto/build.py` y las dos pruebas (`NODE_PATH` con Playwright).
4. Apunta el cambio en `REGISTRO.md` y sube todo.
5. Si hay frases nuevas, cambia el número de `audio/PEDIDO.txt`: al subirlo, GitHub Actions («Grabar audio») graba solo lo que falta.
   También se puede en local: `cd _proyecto && python3 -m audio.generar`.

## Guardado
- En el dispositivo: `localStorage`, clave `next-stop-v1`, con cada respuesta.
- En GitHub: gist secreto «Next Stop · progreso», archivo `next-stop.json`. Leer → fusionar (`mergeState`) → escribir. Cada guardado es una versión del gist.
- `epoch` solo sube al restaurar una versión o borrar todo: gana entero el más alto.
- No cambies los `id` de temas, mazos, diálogos, historias ni paradas, ni el orden de las palabras: el progreso se guarda con ellos.
