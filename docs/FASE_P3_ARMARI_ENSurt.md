> **SUBSTITUÏT per la Fase P4 (`docs/FASE_P4_ARMARI_ESPELMA.md`)**: la bruixa i l'ensurt s'han tret per decisió de l'usuari. Es conserva aquí la causa de les portes que no s'obrien (matrius congelades) i la resta com a historial.

# FASE P3 — Correcció i millora de l'ensurt de l'armari

Estat: implementada i provada per lògica; **NO verificada visualment ni a `npm run build`** (vegeu «Què no s'ha pogut comprovar»). Sense commit ni push.

## Per què les portes no s'obrien (causa trobada)
`createVillage` congela les matrius de TOT el poble per rendiment: `root.traverse(o => o.matrixAutoUpdate = !!o.userData.dynamic)`. Només es mouen els objectes marcats `userData.dynamic = true`. Les portes de l'armari (Fase Q) giraven en dades (`rotation.y`) però no es marcaven dinàmiques, així que **la matriu no s'actualitzava i no es veien moure**. Ara les portes, la flama, el halo i la bruixa (escala) porten `dynamic = true`.
Altres comprovacions fetes (fitxer `tools/test-fase-p.js`, C8/C9): el cos vell de l'armari no té portes ni plafons que tapin les noves; `setOpen(progress)` és connectat a `wardrobe.progress` cada fotograma; coordenades de pivot (cara nord, z = 14,0; alçada del pis superior) i sentit de gir (cap al jugador, −z) comprovats per càlcul.
La bruixa abans era una capa HTML a pantalla (80 % de l'alçada): s'ha **eliminat**; ara és un pla 3D dins el volum de l'armari.

## Seqüència temporal (src/player/wardrobe.js)
| Fase | Estat | Durada | Què passa |
|---|---|---|---|
| 1 | idle | — | Cops a l'armari en bucle mentre ets a la casa C (sense canvis). Callen en obrir. |
| 2 | opening | 1,4 s | E: les dues portes giren progressivament (~100°). |
| 3 | candle | 4 s | Interior negre; espelma petita encesa al centre, sobre una balda, amb flama que parpelleja, halo i parets amb un to càlid molt fluix (cap llum dinàmica). |
| 4 | dark | 2 s | L'espelma s'apaga (flama, halo, balda i to càlid desapareixen): interior completament negre. |
| 5 | scare | 1,5 s | Apareix la bruixa dins l'armari (pla 0,72 m en una obertura de 0,80 m) + so d'ensurt. |
| 6 | slam | 0,15 s | La bruixa desapareix; les portes es tanquen de cop; sona el so de l'armari (`armari-1`). Queda tancat. |
| — | done | — | Un sol cop per sessió. |
Obertura 1,4 s vs tancament 0,15 s (prova C4b). Els temps són a `TIMING` (wardrobe.js).
Si falta un so o falla la visual, la seqüència continua (cada crida va protegida; prova C4c).

## Fitxers modificats en aquesta fase
- `src/player/wardrobe.js` — nova màquina d'estats (opening/candle/dark/scare/slam/done); ja no usa cap capa a pantalla.
- `src/world/village.js` — `buildWardrobeDoors` (portes dinàmiques, cavitat negra, balda + espelma + flama + halo, pla de la bruixa amb `public/img/bruixa.png` i reserva dibuixada), `wardrobeLayout()` exportada (mateixes fórmules per al dibuix i les proves), `WARDROBE_VISUAL`; import de `drawWitch`.
- `src/ui/witchFace.js` — s'ha tret `createScareOverlay`; queda `drawWitch` (reserva).
- `src/main.js` (998 línies) — `createWardrobe({ ..., ui: village.wardrobe })` (una línia).
- `tools/test-fase-p.js` — 20 proves (C4, C4b, C4c, C5, C8, C9 noves/reescrites).
- Cap altre fitxer: no s'ha tocat layout, desat, portada, UI, puzles, claus, portes ni sons generals.

## Proves executades
`node tools/test-fase-p.js`: 20/20. Regressió (d2, d31, d4, e, e2, f, g, h, i, j, k, l, m, n, o, puzzle, doors, church-interior, validate-layout 59/59): idèntica a la base prèvia.

## Què no s'ha pogut comprovar
- **`npm run build`: NO executat** (l'entorn no té Vite ni `three` real; només un stub de proves). Executa'l tu.
- **Res no s'ha vist en un navegador.** Cal revisar: que les portes giren i es veuen; que l'espelma i la balda queden ben encaixades i no massa brillants; que la bruixa queda dins l'obertura amb bona mida; que el tancament de cop es veu i sona bé.
- Ajustos fàcils: `WARDROBE_VISUAL` (angle d'obertura, mida i alçada de la bruixa, alçada de la balda, alçada de l'espelma) i `TIMING`.
- L'estat no es desa: en carregar una partida el susto es cancel·la i no es repeteix en aquella sessió.
