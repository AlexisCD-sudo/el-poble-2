# FASE N — LLANTERNA, PARETS BRILLANTS, CARTES I BOSC EXTERIOR

Estat: IMPLEMENTADA (03/12/2026) i REBASADA sobre el commit `9a83b17` (K L M), que ja té l'estètica pixel-art original per defecte. Pendent de la teva revisió visual al navegador i de `npm run build`. Sense commit ni push.

## Estat de partida (commit 9a83b17, comparat amb GitHub: `main.js` i `village.js` línia a línia; `artDirection.js` i `materialArt.js` llegint-los)
- `artDirection.js`: `MATERIALS_V2_ENABLED = false` (textures originals pixel-art, sense `refineTexture`, filtre Nearest).
- `village.js`: `tuneLight(…, false)` (llums de la Fase L desactivades) i `const v2 = MATERIALS_V2_ENABLED`.
- `main.js`: `LEGACY_WORLD` (ambient 1,5, lluna 1,2, boira 8–60), sense vinyeta, `tunedLights(…, false)`.
- La Fase N NO toca res d'això: `main.js` = commit + 3 línies; `village.js` = commit + papers i bosc. Cap interruptor d'art afecta la llanterna, els papers ni el bosc (provat a `test-fase-n.js` E2).
- Es conserven: portada, tipografies, cartes i documents, sons, portes, claus i puzles.

## 1. Llanterna del jugador
- Fitxer nou `src/player/flashlight.js`. UN sol `SpotLight` (con), sense ombres, sense parpelleig. Surt de l'alçada dels ulls, 0,22 m a la dreta, 0,2 m avall i 0,1 m endavant (com a la mà).
- Segueix la càmera exactament (horitzontal i vertical): s'actualitza cada fotograma just abans de `renderer.render`. Apunta al punt que el jugador té a 9 m al davant.
- Valors (objecte `FLASHLIGHT`): color 0xffdca8 (blanc càlid), intensitat 34 cd, abast 26 m, semiobertura 26°, penombra 0,8 (vora molt suau), caiguda física 1/d².
- Funciona igual a exterior, interiors, cripta i campanar (només depèn de la càmera). Cap llum existent no s'ha tocat; el poble continua amb 6 `PointLight`.
- Connexió a `main.js`: 3 canvis d'una línia (import, creació, `update`). `main.js` continua a 998 línies. Còpia prèvia a `backup/n/main.js.pre-n`.

## 2. Parets «brillants»
Diagnòstic: tots els materials són `MeshLambertMaterial`; no existeixen `roughness`/`metalness`/reflexos. La brillantor venia de la SATURACIÓ: una paret a ~1,5 m d'una llum interior (Fase L) rep 3–5× més llum de la que un color pot mostrar i es veu blanc pla. La llanterna a prop d'una paret ho agreujaria.
Amb la il·luminació original (legacy) els murs ja no es saturen (ambient + lluna sobre albedo 0,6 ≈ 0,3 < genoll 0,6: l'espatller no canvia res, `test-fase-n.js` E3); només actua als punts molt il·luminats (llanterna a prop d'una paret, llums interiors a prop).
Solució: fitxer nou `src/world/lightShoulder.js`, una corba suau al color final (genoll al 60 %: per sota NO canvia res; per sobre s'aproxima a 1 sense arribar-hi i conserva el to). S'injecta amb `onBeforeCompile` als materials Lambert. Si la versió de three no té el punt d'enganxament, no fa res (el joc es veu com abans). No es toca cap llum ni material, ni la direcció artística.

## 3. Cartes i documents del món
`materialArt.js` (`PAPER`, `paintSheet`) + `village.js`: 8 textures de paper procedurals (nota, carta, sobre, còpia, carta de l'alcalde, el seu sobre, pàgina de quadern amb espiral, registre) en lloc de color pla: groguenc envellit, taques, plecs, vores i cantonades irregulars (alfa), línies d'escriptura i petits gravats/símbols. Mides i posicions de la Fase I intactes. NO s'han tocat els textos, pistes, `narrativeDocs.js`, `documents.js` ni la vista de lectura (`noteView`, interfície). La versió plana anterior es conserva (Node/proves).

## 4. Bosc exterior
- Estil: usa els materials originals dels arbres (`pine` 16×16 i `bark` 32×32, filtre Nearest) i la boira original (8–60 m).
- Dades fixes `src/world/forestRingData.js` (888 arbres, generades amb `tools/genera-bosc.mjs`, llavor 20261202) + regles `src/world/forestRing.js` + constructor `buildForestRing` a `village.js`.
- Envolta tot el perímetre i omple els buits fora de cases, carrers i cementiri; l'antic bosc del sud (darrere de la reixa) NO es toca (`buildForest` idèntic, hash comprovat).
- Profunditat: 5 tipus (pins complets a prop, mitjans, cons simples lluny, arbres morts, mates) segons la distància a l'obstacle més proper. Mateixos materials i tints que el bosc existent.
- Seguretat: copa a ≥ 0,6 m de qualsevol col·lisió del joc; tots a l'exterior (accessible des de fora, mai des de l'inici ni des del cementiri); copa a ≥ 1 m de qualsevol cel·la transitable. Els arbres NO tenen col·lisió pròpia (no cal: són fora de l'espai jugable).
- Rendiment estimat: ~36.000 triangles en 30 malles (una per cel·la de 36 m, amb frustum culling). La boira (6–50 m) tapa la part llunyana.

## Fitxers
Nous: `src/player/flashlight.js`, `src/world/lightShoulder.js`, `src/world/forestRing.js`, `src/world/forestRingData.js` (generat), `tools/forest-lib.mjs`, `tools/genera-bosc.mjs`, `tools/analitza-bosc.mjs`, `tools/test-fase-n.js`, aquest document.
Modificats: `src/main.js` (3 línies), `src/world/village.js` (materials i textures de paper, `buildForestRing`, dispose, stats), `src/world/materialArt.js` (només s'hi afegeix `PAPER`/`paintSheet`; els pintors anteriors són idèntics).
NO modificats (hash comprovat): `layout.js`, `narrativeDocs.js`, `documents.js`, `puzzle.js`, `doors.js`, `houseDoors.js`, `audioSystem.js`, `ui/*`, `buildForest`.

## Proves fetes (sense navegador)
- `node tools/test-fase-n.js`: 30/30 (llanterna, espatller, papers, bosc contra les col·lisions reals, fitxers intactes).
- Regressió: M 33/33, K 22/22, L 16/16, E2, F, G, H, I a 0 errors. A la MEVA còpia vaig haver d'adaptar 4 assercions de `test-fase-k/l/m.js` que miraven el text antic (`worldPlan().refine`, `tuneLight(L.id, L)`) perquè el commit ja usa `MATERIALS_V2_ENABLED` i `false`; no les lliuro (les teves poden ja estar adaptades). Fallades prèvies idèntiques a la base: d2 8, d3 2, d31 5, d4 24, e 4, j 1, puzzle 9, doors 5, church-interior 9. `validate-layout`: tot correcte.
- `node --check` de tots els fitxers, resolució d'imports i espais finals: correctes (un fals positiu antic: un comentari de `village.js`).

## Limitacions (honestes)
- NO s'ha pogut executar `npm run build` ni veure el joc. Comprova el punt d'enganxament de l'espatller a la teva versió de three (0.187): `grep -n "opaque_fragment" node_modules/three/src/renderers/shaders/ShaderLib/meshlambert.glsl.js` ha de sortir 1 línia; si no, l'espatller no fa res (el joc es veu igual).
- NO s'ha pogut executar `npm run build` ni veure el joc. El feix, l'espatller (depèn dels noms de chunk de three) i la densitat del bosc només estan comprovats numèricament i amb imatges de les textures.
- La llanterna és una llum més a tots els materials Lambert: cal mesurar el rendiment a l'iMac. Si va just: baixar `distance` o treure el bosc llunyà (`RING.farMax`).
- Els sobres i papers antics de fallback pla segueixen existint al codi (no afecten el joc amb DOM).
- Hi ha alguns arbres a ~6 m de l'inici, fora del mur (no bloquegen res).

## Per ajustar
`FLASHLIGHT` (flashlight.js), `SHOULDER.knee` (lightShoulder.js), `PAPER` (materialArt.js), `RING` (forestRing.js); per regenerar el bosc: `node tools/genera-bosc.mjs`.
