# FASE O — Tancar contenidors i geometria de detall

Estat: implementada, **pendent de revisió visual per part de l'usuari**. Sense commit ni push.

## 1. Mecànica: tancar calaixos i arca
- `src/player/puzzle.js`: `createContainer` té `close()`; `update(dt)` anima en les dues direccions; `isSettled()` vàlid obert/tancat.
- Nou objectiu `CLOSE-<contenidor>` (E - tancar el calaix / E - tancar l'arca), prioritat 0.2. Només apareix amb el contenidor obert. Si la clau encara hi és, l'objectiu de la clau té prioritat: **es pot tancar un cop agafada la clau**.
- Textos de reobrir: «Obres el calaix. Ara és buit.» / «Alces la tapa de l'arca. Només hi queda la manta podrida.»
- `src/audio/audioTriggers.js`: el mateix so (`drawerOpen`/`chestOpen`) en obrir i en tancar; cap so en el primer sondeig.
- `src/main.js` (998 línies): la clau és visible també mentre es tanca.
- Format de partida desat sense canvis (`{opened}`).

## 2. Geometria (`src/world/village.js`)
- Calaixos/còmoda: panell elevat, escut de ferro i anella (`drawerFrontDetail`), muntants frontals. ≈ +204 triangles.
- Arca: sòcol, muntants de cantonada, escut amb forat de clau, anelles als costats, tapa bombada en 3 graons dins 0.115 m (no toca la paret en obrir-se a 90°). ≈ +192 triangles.
- Teulades (`addRoof`): cantell de gablet, caps de biga sota el ràfec, carener en segments amb petits desplaçaments. ≈ 252 tri per teulada de 8 m, ≈ 432 per 14 m. **També afecta la teulada de la nau de l'església.**
- Portes de casa (`addHouseDoor`): llinda que sobresurt 0.1 m a cada costat, cornisa, llindar exterior pla, dos blocs als peus dels muntants.
- Sense nous col·liders ni llums.

## 3. Proves
- `tools/test-fase-o.js` (13 proves, totes OK). `test-puzzle.js` i `test-fase-n.js` adaptats (comportament nou legítim).
- Regressió: idèntica a la base (d2 8, d31 5, d4 24, e 4, j 1, puzzle 9, doors 5, church-interior 9 fallades prèvies; e2, f, g, h, i, k, l, m, n, o sense fallades; validate-layout 59/59).
- `test-fase-d3` es queda sense memòria (OOM) tant amb el `village.js` anterior com amb el nou: no és causat per aquesta fase, però no s'ha pogut comparar.

## 4. Limitacions
- `three` a la còpia de treball és un *stub*: no es poden mesurar triangles reals ni veure imatges; xifres estimades per càlcul.
- No s'ha pogut executar `npm run build`, ni escoltar sons.
- Revisar visualment: orientació d'anelles i escuts, tapa, teulades (inclosa l'església), portes.

## 5. Com ajustar
Constants a `drawerFrontDetail`, bloc `chest` de `furnitureBody`, `addRoof` (`nTail`, `nRidge`) i `addHouseDoor` dins `village.js`.
