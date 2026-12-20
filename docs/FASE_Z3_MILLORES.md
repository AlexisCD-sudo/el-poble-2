# Fase Z3 — millores

## Què s'ha fet
1. **Camí del bosc obert** (`gardenData.js`, `garden.js`): els avets que envolten el camí i la clariana ara són cada ≈ 3,2 m (espai lliure ≈ 2,1 m) i entre dos avets hi ha un **arbust baix trepitjable** (sense col·lisió). El jugador pot sortir del camí per qualsevol lloc.
2. **Terra blau** (`gardenData.js` `GROUND_OUTER_HOLES`, `garden.js`): el terra verd exterior ara deixa el terra de base només sota el jardí, la cambra, el poble, l'església i el cementiri. Això inclou el racó de l'est de la cambra, que abans quedava blau.
3. **Col·leccionables** (`collectiblesData.js`, `collectibles.js`, `collectiblesVisual.js`, `cabinets.js`, `main.js`): cinc objectes 3D amb E per agafar-los: rellotge de pulsera (armari de la casa A), medalla d'or (armari de la casa B), ulleres (armari de roba de la casa C), cadena de plata (racó de la cisterna, clavegueres) i anell d'or (racó fosc de l'església, darrere l'altar). Tenen un petit brillantor. No afecten cap puzle. Es desen amb la partida.
4. **Pantalla final** (`chamberUI.js`, `main.js`): temps de joc, col·leccionables (n de 5) i documents (n de 10, comptant les notes de les clavegueres i la de la caixa).
5. **Textos nous** (`narrativeDocs.js`, `gardenData.js`): sis documents, diari del jardiner i frase final reescrits segons la premissa aprovada. `narrativeDocs.js` (protegit) s'ha modificat **només per això**, perquè l'usuari ho va demanar; el seu hash nou és 163aa724d5651bca. Les proves de textos i de hash s'han actualitzat.
   Els textos no donen l'ordre de les campanes (a les clavegueres es demana PETITA → GRAN → MITJANA; la meva proposta anterior ho deia malament i s'ha corregit).
6. **Desat** (`saveGame.js`): camp opcional `extras` (col·leccionables trobats i segons de partida); les partides antigues es carreguen igual.

## Proves
Tots els `tools/test-*.js` + validate-layout, 0 errors; nou `tools/test-fase-z3.js` (10 proves). Només lògica i geometria.
Captures de Chromium amb render per programari: models dels objectes, armaris amb objecte, medalla amb la indicació «E - agafar la medalla d'or», pantalla final a escriptori i a mòbil estret, vista de l'est de la cambra i del camí amb arbusts. Sense àudio, ni ratolí ni tàctil reals.
`npm run build` NO executat aquí. Fitxers protegits intactes (excepte narrativeDocs.js, vegeu dalt). Sense commit ni push.

## Límits
- No he vist tots els angles del bosc: el terra blau pot quedar en algun racó que no he mirat.
- Els textos de les clavegueres (carta i quadern del fosser, nota bruta) no s'han tocat.

## Correccions posteriors (captures de l'usuari)
- **Armaris que no s'obrien amb E:** error meu a `main.js`: en afegir els col·leccionables un comentari va deixar a fora la línia que registra els objectius dels armaris. Corregit, i el test `test-fase-z3.js` comprova que cap registre no quedi dins d'un comentari. Comprovat amb la tecla E real al navegador de proves (A-CAB s'obre).
- **Interaccions just al davant (armaris):** el punt d'interacció era a 0,55 m de la cara i quedava darrere del jugador quan era just al davant. Ara és a 0,1 m (`cabinets.js`); el test comprova que s'obre des de 0,4, 0,8 i 1,6 m, i no d'esquena. Les altres interaccions no s'han tocat.
- **Terra verd sobre les escales de la cripta:** el pou de l'escala (x −1,7…1,7; z −27,5…−21) no era dins el forat del terra verd; ara sí (`gardenData.js`). El forat també arriba sota els murs de la cambra (nord i est), per eliminar la franja blava.
- **Cel estrellat en pujar de la cripta:** el poble s'amagava per sota y = −1,6 encara que fossis dins el pou de l'escala; ara es dibuixa sempre mentre ets al pou (`crypt.js`).
Proves: tots els `tools/test-*.js` i validate-layout sense errors (només lògica/geometria). `npm run build` no executat.


## Correccions 2 (20/12/2026)

Fitxers modificats: `src/world/gardenData.js` (forats del terra exterior), `src/player/crypt.js` (visió del poble des de l'antecambra), `src/world/sewerData.js` (carta del fosser més curta), `src/ui/menuModel.js` i `src/ui/pauseMenu.js` (objectes a l'inventari; protegits, autoritzats per tu), `src/main.js` (tecla P, pausa per pèrdua de focus), `tools/test-fase-*.js` (hashos i proves noves a `test-fase-z3.js`).

1. **Cel estrellat a la cripta**: des de l'antecambra i el pas es veia el cel per l'escala. Ara des d'aquestes zones es dibuixa l'interior de l'església.
2. **Franja blava**: els forats del terra del bosc s'han refet seguint el contorn de jardí, poble, església, pou i cambra del pentàgon. Comprovat amb el terra base pintat de magenta en 9 punts de vista: cap píxel visible.
3. **Carta del fosser**: reduïda a uns 250 caràcters; manté el poble tancat, les tres peces de la roda i el camí dibuixat.
4. **Menú de pausa**: l'Inventari té dues seccions, «Claus» i «Objectes» (els no trobats surten com «Objecte desconegut»). El menú s'obre amb P o ESC i es tanca amb P, ESC o el botó «Tornar al joc». Si el navegador allibera el ratolí perquè la finestra perd el focus (volum, brillantor…), el joc s'atura sense obrir el menú i un clic o P el reprèn.

Hashos nous: pauseMenu.js `3fb05d1df09f7596`, menuModel.js `b02419f628512c5b`.

Proves: tots els `tools/test-*.js` i `validate-layout.js` passen (test-fase-z3: 14). Captures amb Chromium sense GPU. `npm run build` NO s'ha executat. No s'ha provat l'àudio, ni el ratolí ni el tàctil reals, ni la pèrdua de focus real (volum/brillantor).

Limitacions: ESC amb el ratolí capturat el gestiona el navegador; per tancar el menú el navegador a vegades refusa recuperar el ratolí amb ESC, i aleshores va P o el botó. La llista de controls de la portada (`titleScreen.js`, protegit) encara diu només «Esc».

## Correccions 3 — textos editats per l'usuari (20/12/2026)

Només s'han canviat textos (cap ubicació ni mecànica): `narrativeDocs.js` (nou hash `b34da576f00cfbf2`), `sewerData.js`, `gardenData.js` (note, bucket, diary, END_TEXT.lines) i `collectiblesData.js` (missatges de trobada). Tests actualitzats: `test-fase-i/n/r/t/x/z3`. Tots els tests passen. `npm run build` no executat.

Correccions menors fetes en aplicar-los: punt final a «ho faríem diferent.» (alcalde) i «els ha de buscar tots» (carta del fosser, concordança amb «engranatges»). L'etiqueta «Al marge, a llapis:» del registre es manté; la frase «Totes, en nit de lluna plena» s'ha eliminat.

## Correccions 4 — comandament al menú de pausa (20/12/2026)

Causa: amb el ratolí lliure (menú de pausa) el comandament només sabia «tornar al joc»; no hi havia cap navegació. A més, Start podia no obrir el menú si el navegador creia que la finestra havia perdut el focus (la nova pausa suau).

Canvis: `src/input/gamepad.js` (navegació: creu o estic esquerre = moure el focus, A = triar, LB/RB = pestanya anterior/següent, estic dret = desplaçar el text, B o Start = tornar al joc) i `src/main.js` (`menuNav`; Start compta com a pausa voluntària, igual que la tecla P). Prova nova: Z3.4 a `test-fase-z3.js`. Comprovat en Chromium amb un comandament simulat. No provat amb un comandament físic. `npm run build` no executat.

Ajust posterior (navegació 2D): esquerra/dreta recorren les pestanyes (i les obren), avall entra al contingut (llista de documents, botons de guardar/carregar, nivells de so), amunt torna a la pestanya oberta. La navegació tria el botó més proper en la direcció demanada.
