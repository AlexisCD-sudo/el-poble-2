# FASE J — Millores visuals i funcionals del campanar

Aprovat per l'usuari: aprimar la columna i treure'n el tros de dalt, reutilitzar la llum existent, biga més baixa (i, per «la resta ok», eix de campanes a x = −5,6 amb mides −25 %).

## Canvis
- `belfryData.js`: `stair.newel {radius 0,14; stubH 0,40}` (`rIn` no es toca: el carril passa de 0,30 a 0,46 m); campanes radi/alçada ×0,75 i posicions x −5,6, z −11,75 / −10,80 / −9,85 (identitat, freqüències i solució intactes); `beamY` 9,60 i `beamX` −5,60; `lightLow` i `belfryLightPlan()` (funció pura).
- `village.js`: material i textura `stoneWorn` (Lambert, sense brillantor), graons amb UV de món i desplaçament aleatori, graons fins a la columna prima, paret circular de pedra gastada amb junts de morter, columna texturada, biga baixa amb puntals.
- `main.js` (còpia a `backup/j`): només `belfryFrame` + import; la llum existent `BelfryLight` s'encén també a la boca de la porta (porta oberta), segueix el jugador en alçada (peus + 1,9 m, entre 2,2 i 8,6) i a baix és més forta (3,0) i càlida.
- `tools/test-fase-j.js`: 20 proves.

## Decisions i límits
- La columna NO s'ha tret del tot a dalt: queda un tros baix de 0,40 m (abans 0,74 m + capitell). El centre del terra toca el forat de l'escala per tots els costats; sense columna, el sistema de terres deixaria caure el jugador o el faria flotar. Es pot fer amb una barana, com a pas a part.
- Valors de llum (3,0; 6,5 m; 1,9 m) i colors: estimats, per afinar al joc.
- No verificat visualment: textures, junts, aspecte de la biga, brillantor.
