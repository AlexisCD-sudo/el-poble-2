# FASE G — Ambientació sonora completa

Estat: implementada i provada **només amb lògica pura i un AudioContext simulat**. Falta confirmar-ho escoltant al navegador (vegeu «Què cal verificar»).

## Auditoria prèvia
- Un sol mòdul d'àudio: `src/audio/cryptSounds.js`, **17 sons** sintetitzats (cripta: disc, solved, mechanism, lid, key; mausoleu: slab, door, glow, stone, note; campanar: towerDoor, rope, bellSmall, bellLarge, bellMedium, wrong, resonance). Sense fitxers d'àudio.
- No hi havia ambients, música, passos, control de volum ni suspensió en pausa.
- Cap so no s'ha eliminat, substituït ni duplicat. `cryptSounds.js` només accepta ara un motor compartit (`createCryptSounds(engine)`); sense motor es comporta igual que abans.

## Arquitectura (`src/audio/`)
| Fitxer | Funció |
|---|---|
| `audioEngine.js` | Un sol AudioContext (creat en el primer clic), canals efectes/ambient/música, compressor, reverberació de sala barata, pausa (suspend/resume), volums en 6 graus desats a `localStorage` (clau `fv-audio-v1`, a part de la partida). |
| `synth.js` | Primitives: tons i soroll filtrat d'un sol ús amb una sola font de soroll compartida. |
| `audioZones.js` | Lògica pura: posició → zona (exterior, casa, església, cementiri, subterrani, campanar) i superfície (llambordes, fusta, terra, grava, pedra, cripta). Usa `mapData.zones`. |
| `ambience.js` | Capes contínues (vent agut, vent greu, retomb, bordó) amb fosa de ~1,6 s entre zones + sons ocasionals amb silencis llargs (cruixits, gotes, tocs llunyans, ràfegues, ressonàncies). |
| `footsteps.js` | Lògica pura: una trepitjada cada 1,5 m recorreguts reals; res si quiet, en pausa, teleportació, caiguda o mode tauler. |
| `sfxSounds.js` | Sons nous: porta de l'església (tancar), portes de les cases, calaix, arca, recollir clau, inserir clau, reixa; passos per superfície. |
| `audioTriggers.js` | Lògica pura: observa l'estat existent (portes, contenidors, inventari, porta secreta, reixa) i diu quin so toca. No modifica cap mecànica. `rebase()` evita sons fantasma en carregar. |
| `music.js` | Cues d'acord fosc molt baixes (`puzzle`, `discovery`, `bells`), només en moments especials, màxim una alhora, temps de silenci de 40 s entre cues. |
| `audioSystem.js` | Director: uneix tot l'anterior i reutilitza els sons existents (`SOUND_MAP`). |

## Decisions
- Porta de l'església (obrir) reutilitza `door`; porta secreta reutilitza `mechanism`.
- La música entra: en començar el puzle del tauler; en descobrir cambres (porta secreta del mausoleu, porta secreta de l'església, cripta resolta); 4 s després de resoldre les campanes.
- Menú de pausa: pestanya «So» (només si el joc té àudio), 3 files (Efectes, Ambient, Música) amb quadrats de 0 a 5 (la font no té zero).
- Volums per defecte: efectes 4, ambient 4, música 3.

## Què cal verificar escoltant (no s'ha pogut fer aquí)
1. Que hi ha so després del primer clic i que no hi ha errors de consola.
2. Equilibri: ambient i música per sota dels efectes; la música mai tapa el vent.
3. Transicions suaus en travessar la porta de l'església, d'una casa, del mausoleu i del campanar.
4. Passos: cadència raonable, silenci quan estàs quiet o contra una paret, material diferent a plaça/casa/església/cripta.
5. Rendiment a l'iMac antic (poques fonts simultànies; si cal, baixar l'ambient).
6. Pausa: el so se silencia i es reprèn en tornar.
7. Els sons de les campanes de la Fase F sonen igual que abans.

## Ajust G.1 — vent de l'exterior
- `ambience.js`: nivell de calma de l'exterior reduït (vent agut 0,32 → 0,11; greu 0,30 → 0,12) i ràfegues suaus i irregulars (`OUTDOOR_WIND`): pujada 1,8–3,6 s, màxim 0,6–2,2 s, baixada 3–6 s, alçada ×1,5–2,3, calma de 28–75 s entre ràfegues (una al minut, de mitjana) i un 20 % de probabilitat d'una segona ràfega petita poc després. La primera ràfega triga 7–16 s en arribar a l'exterior.
- L'exterior ja no té el so ocasional `gust` (el fa `OUTDOOR_WIND`). Casa, església, cementiri, cripta i campanar queden idèntics (una prova ho comprova).
- No s'han tocat `main.js`, `layout.js`, `audioEngine.js`, passos, interaccions, música ni controls de volum.
