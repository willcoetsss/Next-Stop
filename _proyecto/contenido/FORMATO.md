# Formato de los ficheros de contenido

App para que **españoles aprendan inglés británico**. El usuario lee las explicaciones en español de España.
Un fichero = varios bloques. Cada bloque empieza por `@@ tipo cabecera…`. Codificación UTF-8. Nada de comentarios dentro.
Valida siempre con: `python3 /home/claude/next-stop/_proyecto/validar.py <fichero>` (0 errores antes de entregar).

## Reglas de estilo (obligatorias)
- Inglés **británico natural y actual** (flat, lift, queue, rubbish, holiday, at the weekend, have got…, -ise, colour, programme, practise v.). Comillas curvas NO: usa ' recto. Contracciones normales (I'm, don't, it's).
- Español **de España** (vosotros, móvil, piso, coger, ordenador, zumo, vale). Tildes y ¿¡ correctos. Traducción natural, no literal.
- Nada de inglés de libro antiguo ni frases absurdas. Que cada frase la diría un británico hoy.
- Las explicaciones: claras, breves, concretas, sin relleno, tuteando. Explica siempre desde lo que haría un hispanohablante y por qué falla. Sin rayas largas, sin emojis, sin «¡Genial!».
- Si algo es distinto en americano y viene a cuento, dilo en una frase («En EE. UU.: *apartment*»).
- Nivel MCER real: en A1 frases cortas, solo presente + can + there is/have got; A2 añade pasado simple, futuro, comparativos, continuo; B1 present perfect, condicionales 1 y 2, pasiva simple, relativas; B2 todo; C1 matiz, registro, modismos vivos, ironía, sintaxis enfática y textos densos pero que suenen a persona, no a manual (nada de llenarlo todo de palabras raras).
- Vocabulario y situaciones variados. No repitas nombres (evita que todos sean Tom, Emma y Sarah), ni tramas. Ambienta en la ciudad de la parada cuando encaje, con datos reales y seguros.
- No inventes datos verificables (horarios, precios de museos, récords).
- El inglés se lee en voz alta con voz sintética: en diálogos, historias y pódcasts escribe los números, horas y precios **con letra** (half past six, twelve pounds fifty), sin abreviaturas raras ni símbolos (£, %, &), ni paréntesis, ni barras.
- `{name}` = nombre del usuario. Solo se permite en las respuestas del usuario (`+`/`-`) de los diálogos, y como mucho una vez por diálogo.
- Separadores reservados: ` | `, ` || `, ` ; `, ` // `, ` = `, `>>`, `!!`. No los uses dentro del texto (el punto y coma dentro de una frase está prohibido en los campos con ` ; `).

## Bloques

### Mazo (16 tarjetas exactas, temáticas; la palabra, no obviedades repetidas)
```
@@ deck cafe | A1 | En el café
a cup of tea | una taza de té | Could I have a cup of tea, please? | ¿Me pones una taza de té, por favor?
```
Campos: inglés | español | ejemplo | traducción. Sustantivos contables con a/an, verbos con «to». El ejemplo contiene la palabra. No repitas palabras de otros mazos (búscalas con grep en los b*.txt y comun.txt). Alternativas de escritura separadas con ` / ` (máx. 2).

### Gramática (22 ejercicios por tema; mínimo 20)
```
@@ grammar a1-1 | A1 | El verbo be | Ser, estar y tener años
Texto en párrafos. *inglés en cursiva así* y **negrita**.

|Persona|Afirmativa|Negativa
|I|am / 'm|am not / 'm not

- lista con guiones
> nota destacada
err:
- «Tengo 20 años» es *I am 20*, no *I have 20 years*.
ex:
gap | I ___ Spanish. | am ; 'm | Con *I*, siempre *am*.
gap | ___ you tired? No, I'm ___. | Are // not | …
mc | She ___ in Oxford. | live ; *lives ; living | Con he/she/it, -s.
order | Vivimos en Londres. | We live in London.
tr | Tengo hambre. | I'm hungry. ; I am hungry. | Hambre es *hungry*, un adjetivo con be.
table | Presente de be | Persona, be | I = am ; you = are ; he / she / it = is | …
```
- Teoría: 150–320 palabras, con al menos una tabla y ejemplos con traducción («*I'm cold* = Tengo frío»). `err:` 3–5 errores típicos de hispanohablantes.
- Ejercicios, mezcla aproximada: 11 gap, 5 mc, 1 table (si el tema lo permite), 3 order, 3 tr. Orden de fácil a difícil. La corrección ignora mayúsculas y puntuación e iguala contracciones con su forma completa (I'm / I am), pero NO 'd (I'd / I would / I had): pon las dos.
- gap: huecos `___`; varias respuestas por hueco con ` ; `, varios huecos con ` // `. **Pon TODAS las respuestas válidas** (con y sin contracción). Si el hueco admite otras palabras, reescribe la frase: tiene que haber una sola solución gramatical. Si hace falta el verbo, dalo entre paréntesis al final o tras el hueco: `She ___ (work) here.`
- mc: 3 o 4 opciones, exactamente una con `*`. Las malas, errores reales de españoles, e indiscutiblemente malas. No pongas siempre la correcta en la misma posición.
- order: la frase en español y la solución en inglés (4–10 palabras, un único orden posible: cuidado con subordinadas y complementos que pueden ir delante o detrás).
- tr: todas las traducciones razonables (2–6), con y sin contracciones.
- La última columna es la explicación (obligatoria en gap, mc, tr y table; en order, opcional). Una frase útil, no «es la respuesta correcta».

### Test de nivel (1 pregunta por tema de parada, dentro de un solo bloque)
```
@@ placement
a1-1 | I ___ twenty years old. | *am | have | has | is
```

### Nota cultural (1 por parada, 45–80 palabras en español)
```
@@ culture u1 | Ponerse a la cola
Texto…
```

### Conversación guiada (6–8 nodos; 2–3 respuestas por nodo)
```
@@ dialog party | A1 | At a party | Chloe | conocida | informal | bf_emma
desc: Situación en español, 1–2 frases, en segunda persona.
vocab: a housewarming = una fiesta de inauguración ; …   (5–6)
phrases: Nice to meet you. = Encantado de conocerte. ; …   (3–4)
n1: Hi! Are you a friend of Marco's? || ¡Hola! ¿Eres amigo de Marco?
+ Yes, we work together. || Sí, trabajamos juntos. >> n2
- Yes, I have twenty years. || Sí, tengo veinte años. !! La edad va con *be*: *I'm twenty*.
n7: See you later! || ¡Hasta luego!
```
- `+` correcta (>> nodo siguiente), `-` trampa (!! explicación en español). Las trampas son errores REALES de hispanohablantes (calcos, falsos amigos, registro). Casi todos los nodos con respuestas llevan 1 trampa y 1–2 correctas. Algunas `+` llevan a ramas distintas. El último nodo no tiene respuestas. Todos los nodos alcanzables.
- La respuesta debe tener sentido con lo que contesta después el personaje, sea cual sea el camino.
- Voces: bf_emma, bf_isabella (mujer), bm_george, bm_lewis (hombre). Registro: formal | informal.

### Historia graduada (A1 10–12 frases · A2 12–14 · B1 14–16 · B2 15–18 · C1 16–20, frases más largas)
```
@@ story st-a1-1 | A1 | The Wrong Bus | El autobús equivocado | bf_emma
It is Monday morning. || Es lunes por la mañana.
gl: wrong = equivocado ; …   (6–10 palabras del texto, tal como aparecen)
q: Where is Daniel? | *On a bus | At home | At school
```
Una frase (o dos muy cortas) por línea. Trama con un pequeño giro o humor; que apetezca leerla. 3–4 preguntas en inglés, 3 opciones.

### Conversación para escuchar (≈2 minutos: 270–340 palabras inglesas, 18–26 turnos; en C1, 320–375)
```
@@ podcast flat | A2 | Finding a flat | Buscar piso | Llamada | Hannah/bf_emma, Ravi/bm_george
scene: Quiénes son y qué pasa, 1–2 frases en español.
0: Hi Ravi! || ¡Hola, Ravi!
1: Hey, how's it going? || Ey, ¿qué tal?
ideas:
- Idea en español para hablar del tema, con *palabras en inglés*.   (4–5)
phrases:
It's worth a look. = Merece la pena verlo.   (7–9)
questions:
Where do you live? || I live in a small flat in Madrid… (respuesta modelo de 2–4 frases) || Traducción de la respuesta.   (3–4)
inter: Situación de juego de rol para practicar en pareja, en español.
```
Formato: Pódcast o Llamada. Habla real: interrupciones, *well*, *I mean*, *right*, humor. Una voz femenina y otra masculina.
