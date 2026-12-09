# Fase R2 — Correccions i millores de les clavegueres

Continuació de la Fase R. No s'ha pogut compilar (`npm run build`), ni veure ni sentir res: s'ha provat la lògica, les col·lisions i el codi font amb `node tools/test-fase-r.js` (40 proves).

## Bugs corregits
1. **Baixada tapada pel terra.** Causa: el sòcol de la torre (`buildTower`, village.js) era un bloc massís de 0,6 m sobre tota l'empremta. Ara és un anell de quatre caixes fora de l'interior.
2. **Caixes a l'entrada de la sala D.** Els nínxols d'ossera es dibuixaven també davant del corredor d'entrada. Ara un filtre (`doorway`) no en posa cap on toca un altre corredor.
3. **Parets que falten al peu de l'escala.** Ara hi ha terra i parets sota terra a tot el rectangle de la torre (amb el pas nord obert cap al túnel).

## Millores
- **Més laberint:** sala C (cisterna seca, sense sortida) amb ramal propi, un bucle entre la sala de la porta i la sala B, pilars a les sales B i D, i sarcòfags de B reposicionats perquè no tapin el bucle.
- **Minimapa** dibuixat a la carta del fosser (`src/ui/sewerMapNote.js`), sense tocar `noteView.js`: canvas pixelat + llegenda (entrada, rodes, reixa, porta).
- **Engranatges:** mides diferents (petita, mitjana, gran); a la porta gran hi ha engranatges de ferro FIXOS lligats als forats (una roda dentada a cada forat, quatre d'intermèdies i dues de grans) que giren quan s'obre. Cada forat buit mostra un anell daurat que batega per marcar on s'encaixa la roda.
- **Cartell del campanar:** «<-- campanes» (dalt) i «--> clavegueres» (baix), a la paret oest de la planta baixa, amb una font de píxels pròpia.
- **Reixa de les tres campanes** a l'entrada de la sala D (la tercera): només s'aixeca si han sonat les tres campanes del campanar (en qualsevol ordre). Tres campanes de bronze en relleu. Nota bruta a terra que ho explica. Es desa a `state.sewer.bells` (camp opcional: partides anteriors, reixa tancada).
- **Mapa de pausa minimalista:** etiquetes curtes (`label`), sense etiqueta al bosc ni als carrerons, «Cementiri» sí, sense «(reixa tancada)». La mida final al menú depèn del CSS de `pauseMenu.js` (protegit): només s'han ajustat els marges del mapa.

## Canvis voluntaris a proves antigues
- `test-fase-d31.js` H2: ja no exigeix el text «reixa» al mapa.
- Resta de la bateria idèntica a la línia base.

## Fase R3 (tercera ronda)
1. Mapa de pausa: el títol «El Poble» passa a baix a la dreta (a dalt a l'esquerra tapava la cripta). La llegenda és dins `pauseMenu.js` (protegit): no s'ha pogut fer més petita.
2. Llum flotant: la làmpada SL-W3 era al buit de la sortida del pou; ara és a la paret (330°). Les textures sobreposades eren z-fighting del terra afegit a R2 (ara 4 cm més avall).
3. Documents: els objectius de lectura tenen `nearFree` (1,1 m): de prop no cal mirar el punt exacte. Afecta `interactions.js`, `reader.js` i `sewer.js`.
4. La nota del rector passa de l'altar al banc PEW-W3 via `src/world/narrativeOverrides.js` (narrativeDocs.js protegit, intacte).
5. Passadissos llargs amb revolts fins a les sales A i B; bifurcació tancada S-SP1 amb punxes i un esquelet clavat (collider S-SPIKES).
6. Ensurts (`SEWER_SCARES`): ratpenats (3), una ombra a l'encreuament i una pujada de música greu (sons nous `bat` i `sting` a cryptSounds.js). Cada ensurt salta UNA vegada i es desa a `state.sewer.scares` (opcional).

## Fase R4 (errors vistos al joc)
1. Carta del rector: ara sobre el SEIENT del banc (y = 0,465), no al respatller (era a 0,95).
2. Llums flotants: eliminades SL-X1/X2/X3 (al mig dels corredors) i SL-1 mogut (era davant l'obertura del ramal C). Prova R4-2: totes les làmpades tenen paret just darrere.
3. Reflexos: (a) S-EIX i S-E0 se solapaven (dos terres al mateix lloc): S-EIX acaba ara a x = −6,1; (b) S-N1a/S-W1 i S-S2/S-S3 també se solapaven; (c) les parets nord del pou se solapaven amb S-W47/S-W48. Prova R4-1: cap solapament d'àrees ni de parets.
4. Mapa de la carta: dibuix a mà (pergamí, traç tremolós, ratlletes a fora de les parets, rodes amb dents, fletxa d'entrada, porta, tres campanes) i també es veu a Pausa → Documents (observador a `.fv-docview`, sense tocar pauseMenu.js).
5. Ratolí: sensibilitat 0,002 → 0,0013 i límit de ±70 px per esdeveniment.
6. Comandament (`src/input/gamepad.js`): estic esquerre = moure, dret = mirar, A/B = interaccionar, Start = pausa; mode tauler: estic = cursor, A = agafar/deixar, B = sortir, Y = reiniciar. Cal un clic de ratolí per capturar el ratolí la primera vegada (limitació del navegador).
