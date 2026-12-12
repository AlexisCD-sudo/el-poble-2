# FASE T — EL POU I EL JARDÍ POSTERIOR

Estat: implementada i provada **a Node** (lògica, col·lisions, cronologia, desat). NO s'ha pogut executar `npm run build`, ni veure els gràfics, ni sentir els sons (l'entorn de treball té un `three` fals de proves).

## Què fa
1. En obrir la porta gran i creuar-la (x < −47,7 a la sala buida) comença una seqüència sense control: el jugador camina sol fins a (−50,6; −18) mirant a l'oest, s'atura del tot, i: foscor absoluta 2 s (llums i llanterna apagats) → llum molt tènue + llanterna: cadira buida 2 s → negre 1 s → monjo d'esquena assegut 3,2 s → negre 2 s (tot desapareix i apareix l'escala de ferro a la paret oest) → la llum torna en 1 s i s'allibera el control. Res no apareix ni desapareix a la vista: els canvis es fan només amb la màscara 100 % negra.
2. L'escala (E - pujar per l'escala) fa una pujada guionitzada: tram a la sala, fosa a negre, tram dins el pas del pou (visible al jardí) i, abans de treure el cap, un segon tall a negre i el jugador apareix al costat del pou. Control tancat tot el temps; salts de posició només amb màscara 100 % negra.
3. Jardí posterior de la casa HA (x −26…−12, z −12…−3,4): terra irregular amb herba, mates altes seques, matolls, males herbes, 2 arbres morts, gronxador (es mou de tant en tant, amb pauses de 18–46 s, i grinyola sincronitzat), pou de pedra amb bastiment, galleda, caixa, rasclet, pedres. Tancat amb 4 parets noves (cap entrada pel poble).
4. So: ràfegues de vent suaus, una branca, un cop llunyà (mai dos sons junts, 7–11 s mínim entre sons), grinyol del gronxador segons la distància, clics de l'escala. Sense música.

## Fitxers
Nous: `src/world/gardenData.js`, `src/world/garden.js`, `src/player/finale.js`, `src/player/finaleDirector.js`, `src/audio/gardenAmbience.js`, `tools/test-fase-t.js`.
Retocs: `src/main.js` (998 línies; només línies fusionades), `src/world/village.js` (import + crida a `buildGarden`, `garden` al retorn), `src/audio/cryptSounds.js` (5 sons nous + volum opcional), `src/player/sewer.js` (camp opcional `finale`, `setBusy`), `src/game/saveGame.js` (regla: no es pot ser al jardí sense seqüència feta), `tools/test-fase-r.js` (el forat del pou a G2).

## Desat
`state.sewer.finale: true` (opcional; partides anteriors = seqüència sense veure). Es desa quan acaba la seqüència. No es pot desar durant la seqüència ni la pujada. En carregar: a la sala amb l'escala o al jardí segons la posició.

## Seguretat de la seqüència
Temporitzada amb el temps de joc (pausa = congelada), determinista, amb control forçat cada fotograma; si qualsevol part falla, `abort()` allibera el control i retira la màscara.

## Per verificar a mà (no es pot fer des d'aquí)
`npm run build`; aspecte del jardí, del pou, del monjo i de la cadira; ritme i volum dels sons; que el pou es vegi bé des de dalt (forat al terra + disc inferior) i durant la pujada.
