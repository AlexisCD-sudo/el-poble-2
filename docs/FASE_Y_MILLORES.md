# FASE Y — Tapa de claveguera, tancat del bosc, ou d'estruç, interfície i itch.io

Data: 2026-12-18. Estat: implementat i provat amb tests de lògica/geometria + captures reals de Chromium. **No s'ha fet cap commit ni push. `npm run build` NO s'ha pogut executar aquí** (instal·lacions de xarxa desactivades): l'has d'executar tu.

## 1. Joc
### 1.1 Sortida de les clavegueres: tapa de claveguera (el pou no es toca)
- `gardenData.js`: nou `MANHOLE` (x −13,2, z −4,5; anell r 0,75; sortida del jugador a z −5,95 mirant a l'oest), `MANHOLE_HOLE` i col·lisió `GAR-MANHOLE`. `WELL`, el puzle de la galleda/clau i la porta secreta **no han canviat** (s'ha tret només el camp `exit` del pou, que ja no s'usa).
- Racó sud-est del jardí: ≈ 9,6 m del gronxador, ≈ 2 m de l'arbre GAR-T2, dins el clos (no cal ampliar el jardí).
- `garden.js`: anell de ferro rasant, pas amb escala de ferro, fons, tapa tancada i tapa oberta (a terra, al costat); el terra del jardí i la vegetació respecten el forat. `setFinale(...)` mostra la tapa oberta un cop feta la pujada (també en carregar partida).
- `finale.js` / `finaleDirector.js`: la pujada acaba a la tapa (`MANHOLE`); el pla de seguretat si falla l'animació torna a posar el jugador a la sortida de la tapa. `main.js`: `MANHOLE_HOLE` afegit al forat del terra.
### 1.2 Tancat del bosc
- `FOREST_ENCLOSURE` (x −36…−6, z −70…−17,6): mur continu d'avets alts amb col·lisió (`GAR-ENC-i`, separació 1,4 m < 2 × radi). El costat sud es tanca contra la paret nord de la cambra. L'est queda a 2 m de l'església.
- Terra de bosc verd (`Forest-floor`) cobreix tot el tancat; el terra ja no s'estén sota l'església. Els avets secundaris només es generen dins el tancat. Cap canvi a la llum, al camí, a les torxes ni a la foguera.
### 1.3 Ou d'estruç (easter egg)
- Niu amb l'ou a (−31,5, −63,5), a ≈ 19 m del camí i de la clariana. E → «Ou d'estruç. Si has arribat fins aquí, és que en saps un ou!». No té estat ni es desa (no afecta les partides).

## 2. Interfície
- **Pantalla gran:** abans 1 píxel per píxel CSS (a 4K ≈ 8,3 M de píxels). Ara resolució interna limitada a 1920×1080 i el canvas s'estira (`src/render/viewport.js`). Verificat en Chromium: finestra 3840×2160 → canvas 1920×1080 estirat a 3840×2160, sense barres de desplaçament. Finestres petites: res no canvia.
- **Menú de pausa:** quadre petit i net, igual a totes les mides: barra de pestanyes a dalt, títol a l'esquerra, «Tornar al joc» a la dreta, contingut a sota, «Esc» com a peu discret; lletres 13–21 px (abans 22–32), icones més petites; a pantalles estretes/baixes ocupa tota la pantalla. Fet **només amb `responsiveUI.js`**: `pauseMenu.js`, `titleScreen.js`, `theme.js` i `noteView.js` **no s'han tocat** (hashes intactes).
- **Textos al mòbil:** indicació E, missatges, inventari, notes i documents (`.fv-hud`) es redueixen al 70 % en pantalles petites/tàctils (i creixen un 25 % en pantalles molt grans). Portada més petita al mòbil.
- Es va veure en una prova real que «Tornar al joc» quedava tallat amb 780 px d'ample; s'ha corregit (900 px).
- Decisió explícita: el mínim de 22 px (Fase K) i el zoom ×1,35/×1,9 de la Fase X ja no s'apliquen a `responsiveUI.js` perquè ho has demanat; `test-fase-x.js` s'ha actualitzat per exigir ≥ 13 px.

## 3. itch.io
Carpeta `itch/`: portada 630×500, banner 1920×540, fons embed 1920×1080, 6 captures 1920×1080 i `ITCHIO_TEXTOS.md` (descripció, tagline, tags, controls, crèdits). Imatges: renders reals (Chromium + WebGL de programari, mateix codi) amb el títol «EL POBLE» afegit a portada/banner. La captura 06 és el menú de pausa reescalat des de 1280×720. Cal confirmar els crèdits/llicències abans de publicar (vegeu el fitxer).

## 4. Fitxers modificats
`src/main.js`, `src/world/gardenData.js`, `src/world/garden.js`, `src/player/finale.js`, `src/player/finaleDirector.js`, `src/player/gardenPuzzle.js`, `src/ui/responsiveUI.js`; nou `src/render/viewport.js`. Tests: `tools/test-fase-r.js`, `-t.js`, `-u.js`, `-x.js` (adaptats al nou comportament), nou `tools/test-fase-y.js` (9 proves: mur continu, BFS tancat, terra, ou, tapa, resolució, CSS). 

## 5. Resultats
Tots els `tools/test-*.js` (30) i `validate-layout.js` (59/59 mutacions) → 0 fallades, amb Three r187 real.

## 6. Límits (honestos)
- No he pogut fer `npm run build` ni provar amb ratolí/teclat reals ni amb un mòbil real (el tàctil s'ha emulat a Chromium). L'àudio no s'ha pogut escoltar.
- La seqüència animada de la pujada a la tapa (negre → tapa oberta → sortida) està provada per lògica/posicions, **no s'ha vist en pantalla**.
- Vist en captura: des de dins, el mur d'avets del tancat es veu com una paret fosca de troncs i copes contínua (és el que volies); valora tu si en vols més varietat.
- Els ~126 arbres decoratius de l'anell antic dins el tancat continuen sense col·lisió (com abans).
