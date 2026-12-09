# FASE R — Clavegueres i catacombes

Estat: implementada i provada amb `node tools/test-fase-r.js` (31 proves). **No s'ha pogut executar `npm run build`, ni veure ni sentir res**: l'entorn només té un `three` de proves. Cal mirar-ho al joc.

## Què és
Sota el campanar hi ha un sistema de clavegueres amb sales de catacombes. S'hi baixa per **la mateixa escala de cargol** que puja a les campanes (cal tenir oberta la porta del campanar, KEY-BELLS). Hi ha foscor amb una llum cada ~6,5 m, tres sales amb una roda dentada cadascuna, una porta gran amb tres forats, una carta i un quadern.

## Com s'hi baixa
El «replà» mort del peu de l'escala (φ −50°→−10°) passa a ser el començament d'una **segona rampa que baixa en sentit contrari**: 25 graons de 0,2 m = 5 m, 440°, acaba al nord (φ 270°). Amb la rampa que puja formen una doble hèlix: sempre ≥ 4 m de distància vertical (cap cop de cap). Al terra de la planta baixa del campanar s'hi obre un forat (φ −181,6°→−10°) i a l'herba també (interior del campanar).

## Planta (terra y −5, sostre y −2,2, túnels de 1,8 m)
- Sortida del pou cap al nord (x −5,3) → **eix** est-oest a z −18 (llums a x −9, −15,5, −22, −28,5, −35).
- **Sala A** (ossera, x −22…−13,2; z −30,4…−23,2): roda petita.
- **Sala B** (cripta dels sagristans, x −31…−23; z −15,3…−8,5): roda mitjana.
- **Sala D** (cambra dels fossers, x −37…−28; z −31…−23,2): roda gran.
- **Sala de la porta** (x −47…−38,5): porta gran a x −47 amb tres forats (gota, flama, lluna) i el quadern.
- **Sala buida** (x −57…−47,4): rere la porta. Només s'obre a una sala buida, com has demanat.
- La carta és a l'eix, a x −9,5 (vora l'entrada).

## Puzle
Les tres rodes s'encaixen als forats **en un ordre**: lluna → gota → flama (SOLUTION a `sewerData.js`). Un ordre erroni no castiga: les rodes tornen a les mans. Textos (sense xifra «0»): la carta explica que la roda és partida en tres, una per sala; el quadern diu «primer, allò que només es mostra de nit; després, allò que neteja; i al final, allò que tot ho consumeix». Els forats duen el senyal gravat (lluna creixent, gota, flama).

## Fitxers
Nous: `src/world/sewerData.js` (dades i parets generades), `src/player/sewer.js` (col·lisions, terra, puzle, documents, desat), `tools/test-fase-r.js`.
Modificats: `src/world/village.js` (`buildSewer`, forat al terra del campanar, `village.sewer`), `src/main.js` (línies fusionades, 998), `src/game/saveGame.js` (camp opcional `sewer`, zona soterrada vàlida), `tools/test-fase-f.js` i `test-fase-i.js` (una expressió de text cadascuna).
Intactes: layout.js, belfryData.js, belfry.js, narrativeDocs.js, documents.js, puzzle.js, portes, UI.

## Conseqüències d'arquitectura (explicades abans de fer-ho)
1. Col·lisions: els col·lidors sense nivell valen a tots els nivells, així que a `createSewer` es treu el mur del replà (`BEL-LAND-*`) i es parteixen `BEL-TN` i set cercles de l'anell en còpies de nivells 0 i 1 (a sota, nivell −1, hi ha la sortida). Es posa un tac de nivell −1 a la porta est de la torre.
2. Terra: la superfície de les clavegueres va **abans** que la del campanar a `createFloors`.
3. Desat: camp opcional `sewer` dins de `state` ({collected, placed, open}); partides anteriors carreguen igual. Les rodes no van a l'inventari del menú (és una graella de claus): es porten dins de `sewer`.
4. Llum: cap llum nova; la PointLight de la cripta també va als punts SEWER_LIGHTS. Làmpades emissives + halos.
5. `main.js`: s'ha mantingut en 998 línies fusionant instruccions.

## Límits coneguts
- Les rodes no surten a l'inventari de la pausa (només missatge «n de tres»).
- A les clavegueres sona la música/ambient de la cripta (nivell < 0). Sense sons propis (goteig, etc.).
- No hi ha mapa de les clavegueres.
- Mai no s'ha vist: ajustos de colors, mides de les làmpades o de la porta poden fer falta.
