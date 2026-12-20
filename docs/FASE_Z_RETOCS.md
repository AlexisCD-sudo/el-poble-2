# FASE Z — Retocs finals: baixar per la tapa, bosc ample i arbres de la caseta

Data: 2026-12-19. **No s'ha fet cap commit ni push. `npm run build` NO s'ha executat** (cal que el facis tu). Tots els `tools/test-*.js` (30) i `validate-layout.js` passen amb 0 fallades (Three r187 real). Els fitxers protegits no s'han tocat (hashes intactes).

## 1. Tornar a baixar per la tapa
- Al jardí, amb la tapa oberta (després d'haver pujat), apareix «E - baixar per la tapa» a prop del forat. Cinemàtica curta: negre, apareixes al peu de l'escala de la sala final (nivell −1), es clareja. Allà l'escala torna a servir per pujar (la pujada és la de sempre). Es pot repetir tantes vegades com vulguis.
- `finale.js`: nova fase `descend` (`startDescend`), `abort()` la deixa en `ready`; `finaleDirector.js`: `manholeTarget` i pla de seguretat (si falla, el jugador queda al peu de l'escala); `main.js`: registra l'objectiu; `gardenData.js`: text i temps. Si es desa a mig camí, es carrega com sempre (a la sala = `ready`, al jardí = `done`).

## 2. Bosc ample amb renglera d'arbres al límit
- El tancat és ara un polígon irregular (≈ 55 × 75 m; abans 30 × 52 m) i el camí hi queda al mig, amb 20–40 m fins al mur per l'oest i el nord (a l'est, l'església i el cementiri limiten l'espai: ≈ 12 m).
- Interior: ≈ 200 arbres escampats a l'atzar (separats ≥ 3,1 m, amb col·lisió de tronc petita GAR-FT-i) → es passeja entre ells. Límit: ≈ 190 arbres alts junts i irregulars (GAR-ENC-i), que no deixen passar. Terra verd de bosc a tot el tancat.
- El niu de l'ou és ara a (−47, −70): a ≈ 30 m del camí, a l'extrem oest-nord-oest.

## 3. Arbres a la caseta
Eren dos arbres de la renglera (els dos pròxims a la cambra) amb la copa dins l'espai interior. Ara tenen la copa reduïda i ja no hi entren (comprovat en captura: la cambra es veu neta).

## 4. Proves
`tools/test-fase-y.js` (10 proves): baixada per la tapa, renglera contínua, BFS tancat (≥ 30.000 cel·les recorribles, s'arriba a la foguera i a l'ou, no s'escapa), terra que cobreix el polígon, arbres interiors, ou.

## 5. Límits
No s'ha vist l'animació de baixada en pantalla (només lògica/posicions) ni s'ha provat amb ratolí/teclat/mòbil reals. Les captures de Chromium confirmen el bosc, el niu i la cambra, però el bosc és molt fosc.
