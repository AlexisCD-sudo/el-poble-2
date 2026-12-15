# FASE V — escala, bassal, calcomanies, sons de tensió i segon puzle de la cabana

## Què canvia
1. **Escala de gat del pou** (sala final): el punt d'interacció era 0,9 m DAVANT l'escala; si t'hi enganxaves, el punt et quedava a l'esquena i la E no deixava pujar. Ara el punt és a l'escala (`FINALE.interact`, rang 2,4 m) i `nearFree` 1,7 m.
2. **Bassal d'aigua** a la base de l'escala (a la sala final, sempre visible): material fosc, brillant, amb polygonOffset; un bassalet petit al costat.
3. **Textures superposades**: la molsa, l'heura i les taques de terra humida eren plans a 1–3 cm de la paret/terra i parpellejaven a distància (z-fighting). Ara cada tipus té la seva capa de `polygonOffset` (taca 3, molsa 2, heura 4; el terra del clos és 1). Afecta tot el poble (és el mateix material).
4. **Sons**: l'ombra de les clavegueres i les punxes amb l'esquelet (`sting`) i els dos foscos de la cadira/monjo ja no fan servir el so sintètic antic: sona el *cinematic boom* en fitxer (`SCARE_AUDIO`, `FINALE_AUDIO.shortOpts`: més fluix i tallat). **Xiuxiueig** (`whispers-loop.mp3`) de tant en tant a les clavegueres (`src/audio/whispers.js`, primer entre 14 i 28 s, després cada 38–85 s, 6–11 s de durada, volum 0,28–0,5). `samples.play` accepta `dur` (fade-out i parada).
5. **Porta de la cambra**: res no tapa el forat (el rasclet era just davant, una mata a 1 m, la pedra solta solapava la vora, i el terra de la cambra s'aturava 40 cm abans de la porta, deixant un graó). El rasclet és ara a x −15,15 (l'«ull del rasclet» continua sent a la pedra del pany).
6. **Segon puzle** (només a dins la cambra, un cop oberta la porta secreta). Vegeu sota.

## El segon puzle: «El tauler dels carrils» + «Quin és el número que falta?»
La taula és al **mig** de la cambra, amb dos forats a la tapa: un de **pentàgon** i un de **rodó**. Cal aconseguir dues peces, una a cada paret:
- **Paret est — tauler dels carrils** (referència: la imatge del pentàgon amb cinc botons numerats i dues plaques): cinc botons de bronze units per carrils daurats; dues plaques de ferro tanquen els carrils 1–4 i 3–5. Cal recórrer els sis carrils oberts **un sol cop** (camí d'Euler): només és possible començant pel botó 2 o pel 5. Dóna la **peça de bronze**.
- **Paret nord — les xifres** (referència: el pàrquing «Quin és el número que falta?»): «16 06 68 88 ?? 98», llegit del revés = 91 90 89 88 ?? 86 → **87**. A sota hi ha gravat «Qui es posa cap per avall, ho veu tot clar». Dóna el **disc de ferro**.
- Posar les dues peces a la taula (E): una tapa amagada s'enlaira i apareix el **diari** (la pista narrativa, que abans era a la taula des del principi).
Interfície (`src/ui/chamberUI.js`): superposició amb teclat — xifra del botó per moure el fil (R reinicia, E surt), dues xifres + Intro per a la resposta. Mentre és oberta el jugador queda aturat mirant el tauler i el desat queda bloquejat. **Cap interacció amb el ratolí ni amb el comandament** (només teclat). Les xifres es dibuixen píxel a píxel (`pixelDigits.js`) perquè la font del joc escriu les xifres en romà i el zero és buit; el text va amb la font del joc (`FONT_PIXEL`).
Estat desat: `sewer.garden.cham = { a, b }` (0 = sense resoldre, 1 = peça a les mans, 2 = posada); només si la porta del jardiner és oberta (validat).

## Fitxers
src/player/chamberPuzzle.js, src/ui/chamberUI.js, src/ui/pixelDigits.js, src/audio/whispers.js (nous); src/player/gardenPuzzle.js, finaleDirector.js; src/world/{gardenData,garden,village}.js; src/audio/samples.js; src/main.js (998 línies); tools/test-fase-{v,u,g}.js; public/audio/whispers-loop.mp3.

## Proves
test-fase-v 18/0, u 19/0, t 32/0, r 61/0, g 234/0 (I8 espera 13 mp3), validate-layout 59/59; línies base idèntiques (d2 8, d31 5, d4 24, e 4, j 1, puzzle 9, doors 5, church-interior 9).

## Pendent de comprovar a mà (no es pot veure ni sentir des d'aquí; `npm run build` no executat)
Aspecte i mida del bassal; si ja no parpellegen molsa/heura/campanar; volums dels sons i durada del boom als foscos; aspecte de la cambra (taula al mig, taulers, peces, tapa del diari); que la superposició i les tecles responguin bé; si encara hi ha un «troquet» a la porta (vegeu l'avís del xat).
