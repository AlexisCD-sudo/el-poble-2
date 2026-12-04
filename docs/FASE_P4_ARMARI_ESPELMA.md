# FASE P4 — Armari amb espelma (sense bruixa ni ensurt)

Estat: implementada i provada per lògica; **no verificada visualment ni amb `npm run build`** (l'entorn no té Vite ni `three` real). Sense commit ni push.

## Què fa ara
1. **Cops** a l'armari en bucle mentre ets a la casa C (sense canvis).
2. **E** davant l'armari (pis de dalt): les dues portes giren lentament (1,4 s), geometria 3D real.
3. **Espelma sola** a terra de l'armari, al centre: flama que parpelleja, halo petit i una taca de llum càlida molt fluixa al terra. Les parets i el fons de l'armari **no s'il·luminen**: queden negres. Dura ~5 s.
4. **S'apaga**; 1,2 s de foscor total.
5. **Les portes es tanquen de cop** (0,15 s) amb un cop fort («puum!»): cop sintetitzat greu (`slam`) + el so de l'armari (`armari-1`). Queda tancat. Un sol cop per sessió.
Res de bruixa, imatge ni so d'ensurt.

## Fitxers
Modificats: `src/player/wardrobe.js` (seqüència idle→opening→candle→dark→slam→done), `src/world/village.js` (`buildWardrobeDoors`, `wardrobeLayout`, `WARDROBE_VISUAL`), `src/audio/sfxSounds.js` (`slam`; tret `jumpScare`), `tools/test-fase-p.js` (20 proves). `src/main.js` ja no menciona la bruixa (998 línies).
**Fitxers a ESBORRAR del projecte** (ja no es fan servir): `src/ui/witchFace.js` i `public/img/bruixa.png` (el ZIP no pot esborrar fitxers).
Les portes funcionen perquè porten `userData.dynamic = true` (el poble té les matrius congelades; vegeu `docs/FASE_P3_ARMARI_ENSurt.md`).

## Ajustos fàcils
`TIMING` (wardrobe.js): `openSeconds`, `candleSeconds`, `darkSeconds`, `slamSeconds`. `WARDROBE_VISUAL` (village.js): angle d'obertura, alçada de l'espelma, distància a la porta. Intensitat del cop: `slam` a sfxSounds.js. Llum de l'espelma: opacitats a `setCandle` (village.js).

## Proves
`node tools/test-fase-p.js`: 20/20 (seqüència completa i ordre, obertura lenta vs tancament sobtat, sense bruixa/ensurt, espelma dins l'armari a terra i al centre, recurs que falla no bloqueja, pausa/abort). Regressió idèntica a la base.

## Què no s'ha pogut comprovar
Build, aspecte visual (portes, espelma, llum) i volum del cop: ho has de veure/sentir tu.
