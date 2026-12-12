# FASE U — Millores de la cinemàtica, interacció i puzle del jardí

## Què canvia
1. **E des de prop**: `NEAR_FREE = 1,1 m` (interactions.js) és ara el valor per defecte de TOTS els objectes interactuables. Dins d'1,1 m només cal no donar l'esquena a l'objecte; de més lluny cal mirar-lo com sempre.
2. **Sons de la cinemàtica de la cadira** (`FINALE_AUDIO`, gardenData.js): l'intriga (`finale-intriga-1.mp3`) comença amb la cinemàtica (segment `walk`); el cop (`finale-cop.mp3`) comença a `black3` i l'escala apareix `FINALE_TIMING.boomLead` s després (ajustable); un so curt a cada foscor (`finale-curt.mp3`, encara no aportat → síntesi de reserva `sting`). Joc de sons a part (`FINALE_FILES`): `SAMPLE_FILES` segueix amb 10.
3. **Més llum ambiental** a cadira i monjo: `FINALE_TIMING.dim 0,3`, `lamp 0,6` i una llum puntual `FINALE_LIGHT` (només activa en aquestes fases). Bug corregit: `out.fill` ara torna a 0 en acabar.
4. **Arbres del bosc fora del jardí i la cambra** (`gardenClearsTree`, aplicat a `buildForestRing`). Els arbres secs del jardí es queden.
5. **Puzle «El pany del jardiner»** + **cambra amagada** (veure sota).

## El puzle (tot amb E)
1. Paper a la caixa podrida (pista) → 2. galleda de fusta a terra → 3. lligar-la a la corda del pou i baixar-la (plof, torna amb una clau de ferro) → 4. pedra solta del mur nord, sota el rasclet: amb la clau, un tros de mur BAIXA cap a terra → 5. cambra del jardiner: taula amb el diari (pista narrativa: no tornis a obrir la porta de les rodes).
Estat desat: `sewer.garden = { bucket: 'ground'|'carried'|'tied', fished, key, door }` (només amb progrés; validat a `validateSewerState`; sense `garden` = partida antiga vàlida). Jugador dins la cambra amb la porta tancada = partida invàlida (saveGame.js). Les animacions bloquegen el desat mentre duren.

## Fitxers
src/player/gardenPuzzle.js (nou), src/world/{gardenData,garden,village}.js, src/player/{interactions,finale,finaleDirector,sewer}.js, src/game/saveGame.js, src/audio/{samples,cryptSounds}.js, src/main.js (998 línies), tools/test-fase-{u,t,g}.js, public/audio/finale-{intriga-1,cop}.mp3.

## Proves
test-fase-u 19/0, t 32/0, r 61/0, g 234/0 (I8 ara espera 12 mp3), p 20, validate-layout 59/59; la resta de línies base idèntiques.

## Pendent de comprovar a mà (no es pot veure ni sentir des d'aquí)
Aspecte de la cambra, porta que baixa, galleda/corda; volum i sincronia dels sons; llum de cadira/monjo (`FINALE_LIGHT`, `dim`, `lamp`); `npm run build`. Falta `finale-curt.mp3`.
