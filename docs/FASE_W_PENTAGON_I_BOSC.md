# Fase W — Pentàgon lliscant, nínxols, porta secreta i camí del bosc

## Què canvia
1. **Galleda del pou**: ara és opaca (doble cara), amb interior fosc, fons, dos cèrcols de ferro i vora.
2. **Tauler est = pentàgon lliscant** (inspirat en enchambered, puzle 8): 5 botons, 8 carrils (2 tancats per plaques de ferro → 6 oberts). Quatre discs de bronze amb un número gravat (1..4) ocupen quatre botons; un disc llisca al botó buit veí per un carril obert. Cal deixar el disc 1, el 2 i el 3 on diu la **inscripció** de la mateixa paret (el 4 és lliure). Solució mínima: 13 moviments.
3. **Interacció**: E davant el tauler obre una superposició amb cursor virtual (ratolí: clic al disc i clic al botó buit; teclat: 1..4 tria disc, fletxes esquerra/dreta destí, Intro mou, R reinicia, E surt). La superposició inclou una còpia de la inscripció. El tauler 3D de la paret reflecteix l'estat (no és un raig directe sobre la paret).
4. **Nínxols**: en resoldre un tauler s'obre la tapa d'un nínxol (est: pentàgon de bronze; nord: disc de ferro) i la peça es veu a dins; s'agafa amb E. Després, a la taula.
5. **Segona porta secreta** al mur nord de la cambra: s'obre sola quan acaba la tapa de la taula.
6. **Camí del bosc** (sendera de terra, avets als dos costats com a col·lisions, clariana) i **foguera** (flames animades + una PointLight que fa pampallugues; intensitat 0 fins que la porta és oberta). E a la foguera mostra el final provisional («Fi de la primera part — Continuarà...»). El final no es desa.
7. Desat: `garden.cham` accepta 0..3; el jugador al camí del bosc exigeix `cham.a===2 && cham.b===2`.

## Fitxers
gardenData.js, chamberPuzzle.js, chamberUI.js, garden.js, gardenPuzzle.js, sewer.js (zona `path`), saveGame.js, tools/test-fase-u.js i test-fase-v.js (actualitzats).

## Proves
Fase U 19/0, Fase V 22/0; la resta de línies base idèntiques (d4 = 24, etc.); main.js = 998 línies; fitxers protegits intactes.

## Limitacions honestes
No s'ha executat `npm run build`; no s'ha vist ni sentit res en un navegador. Els visuals nous (discs, inscripció, nínxols, camí, foc) i el ratolí virtual estan sense provar a mà.
