# FASE P — Àudio en fitxer i armari

> Nota: la part «armari del susto» (bruixa, ensurt) va ser substituïda a la Fase P4 (`docs/FASE_P4_ARMARI_ESPELMA.md`): ara no hi ha bruixa.

Estat: implementada; **pendent de prova al navegador** (no es pot sentir ni veure res des de l'entorn de desenvolupament). Sense commit ni push.

## Sons (carpeta `public/audio/`)
| Fitxer | Origen | Quan sona |
|---|---|---|
| portada.mp3 | Portada.mp3 | Música de la pantalla inicial, fins que comença el joc (comença al primer clic/tecla: els navegadors no deixen sonar abans) |
| interior-cripta.mp3 | interior cripta | Bucle mentre el jugador és a la cripta (sota terra; no al mausoleu) |
| porta.mp3 | obrir porta | Obrir una porta de casa o de l'església |
| porta-cementiri.mp3 | obrir porta cementiri | Obrir la reixa del cementiri |
| porta-mausoleu.mp3 | porta musoleu després puzzle | Porta secreta del mausoleu en obrir-se després del puzle |
| calaix.mp3 / cofre.mp3 | calaix / cofre | Obrir i tancar calaix / arca (mateix so) |
| clau.mp3 | aconseguir clau | Recollir una clau |
| armari-1.mp3 / armari-2.mp3 | so armari / so armari 2 | Cops a l'armari (vegeu sota) |

Els sons sintetitzats antics queden com a **reserva**: si un fitxer no carrega, sona el de sempre. Tancar portes manté la síntesi (no hi ha fitxer).
Volum: `SAMPLE_GAIN` a `src/audio/samples.js` (la música va multiplicada ×3 perquè el canal de música és baix). Els controls «So» del menú de pausa continuen manant.

## Armari del pis de dalt (casa C, mobles C-U-WARD) — revisat (Fase Q)
1. **Cops en bucle:** en entrar a la casa C (qualsevol planta) piquen a l'armari sense parar: `armari-1` un cop i després `armari-2` un i un altre (pausa de 0,5–1,4 s). A dalt fort, a la planta baixa més apagat; fora de la casa callen. Callen quan s'obre l'armari.
2. **Obrir:** E davant l'armari (pis de dalt). Les dues portes giren lentament (1,4 s, ~100°) i l'interior es veu **totalment negre** (material sense llum) durant 3 s. **La pantalla no es posa negra: només l'armari.**
3. **Susto:** de cop apareix la teva imatge (`public/img/bruixa.png`, amb el fons gris tret) gran i amb tremolor, amb un so fort sintetitzat (~1,6 s), i desapareix amb un fade. Un sol cop per sessió; les portes queden obertes.
4. L'estat no es desa: en carregar una partida el susto es cancel·la i l'armari torna a quedar tancat.
Per canviar la cara: substitueix `public/img/bruixa.png` (millor PNG amb fons transparent).

## Altres correccions (Fase Q)
- **Portada:** només sona la música; l'ambient del poble no s'activa fins que comença el joc.
- **Arbre a l'escala de la cripta:** un pi del bosc (-0,9; -23,7) havia crescut dins el pou de l'escala. S'han tret els 4 arbres que queien al pou (884 arbres) i `tools/forest-lib.mjs` ara compta les parets del pou com a obstacle (les proves ho vigilen).

## Fitxers
Nous: `src/audio/samples.js`, `src/player/wardrobe.js`, `src/ui/witchFace.js`, `public/audio/*.mp3`, `public/img/bruixa.png`, `tools/test-fase-p.js`.
Modificats: `src/audio/audioSystem.js` (SAMPLE_FOR, música portada/cripta), `src/audio/cryptSounds.js` (hook `override`), `src/audio/sfxSounds.js` (`knock`, `jumpScare` de reserva), `src/main.js` (998 línies), `src/world/village.js` (armari amb portes), `src/world/forestRingData.js`, `tools/forest-lib.mjs`, `tools/test-fase-g.js`, `tools/test-fase-n.js`.

## Proves
`node tools/test-fase-p.js` (17 proves) amb AudioContext fals. Regressió igual que abans.
Limitacions: so, imatge i temps de càrrega s'han de comprovar al navegador; `npm run build` no executat.
