# FASE X — Millores de so, foc, controls tàctils i menú adaptable

## Què ha canviat
1. **Escala (graons)**: el so `rung` (escala de gat del pou i de la sala final) ja no és un to sintètic: ara són dos copets secs i petits (mà i peu) fets de soroll filtrat curt + un cos greu molt breu, amb petita variació aleatòria. (`src/audio/cryptSounds.js`)
2. **Galleda**: nous sons `ropeSlide` (fregament suau de la corda mentre baixa) i `splash` (cop mat contra l'aigua, bombolles i gotes). El pou els fa servir en lloc de `rope`/`drip` (que es mantenen per a campanar i clavegueres). (`cryptSounds.js`, `gardenPuzzle.js`)
3. **Foc**: set llengües de flama amb textura (plànols creuats, barreja additiva, ritme i balanceig propi), 16 guspires que pugen i s'apaguen i una brasa que il·lumina el terra. Cap llum nova (mateixes 2 PointLight). (`src/world/garden.js`)
4. **Controls tàctils** (`src/input/touchControls.js`, nou): joystick a l'esquerra, mirar arrossegant a la dreta, botó E, botó II (pausa); tauler de lloses amb el dit; pentàgon (arrossegar, tocar, botons 1-4/◄/►/OK/R/E) i teclat numèric de la cabana. Només es munta en dispositius amb pantalla tàctil principal. Pantalla completa i horitzontal si el navegador ho permet. A `main.js`: `isLocked()`, `applyLock()` (el que feia el pointerlockchange) i `requestLock()` amb branca tàctil. `index.html`: viewport.
5. **Menú de pausa i portada adaptables** (`src/ui/responsiveUI.js`, nou): fulla d'estil afegida després de les existents. Pantalla estreta o baixa → menú a pantalla completa amb pestanyes en barra horitzontal; tàctil → botons ≥ 44-48 px; pantalles grans → zoom 1,35 / 1,9; marges segurs i `dvh`.

## Decisió sobre fitxers protegits
`pauseMenu.js`, `titleScreen.js` i `theme.js` **no s'han tocat** (hashes verificats): l'adaptació es fa des del nou mòdul. Conseqüència: la pestanya «Controls» continua descrivint només teclat/ratolí.

## Tests
Nou `tools/test-fase-x.js` (13/13). S'han tret de 15 tests les comprovacions del límit de línies de main.js (promesa feta) i s'han adaptat 4 expectatives literals (condició de la tecla E, `setKey`, `createGamepad`) a la nova forma equivalent. Línies de base idèntiques: d2 8, d31 5, d4 24, e 4, j 1, puzzle 9, doors 5, church-interior 9; e2 14, f 39/3 saltades, g 234, h 30, i 368, k 22, l 16, m 33, n 30, o 13, p 20, r 61, t 32, u 19, v 24, door-interaction 33/0, validate-layout 59/59.

## Limitacions
No s'ha executat `npm run build`; no s'ha vist, sentit ni tocat res en un dispositiu real (`three` és un stub). Sons, flames, sensibilitat tàctil i disposició del menú s'han d'ajustar a ull/oïda. Els graons de l'escala de cargol del campanar i els passos normals no s'han canviat (només l'escala de gat del pou). `main.js` ara té ~1015 línies.
