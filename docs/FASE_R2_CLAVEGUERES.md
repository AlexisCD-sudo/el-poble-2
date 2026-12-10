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

---

## Fase S — Cinquena ronda (mapa, armaris, z-fighting, llum, gotera)

Només s'ha tocat el que demanava la ronda; cap canvi d'estil, il·luminació general, història, puzles ni jugabilitat.

1. **Mapa de la carta del fosser** (`src/ui/sewerMapNote.js`): ara només dibuixa les parets de les sales i els passadissos (pergamí, traç a mà, ratlletes); sense icones (rodes, entrada, reixa, porta), sense rosa dels vents i sense llegenda. En lectura, el paper del lector (`noteView.js`, protegit) té alçada màxima i tallava el mapa: ara `fit()` redueix l'alçada del canvas (de 170 px fins a un mínim de 56 px) fins que `scrollHeight <= clientHeight`. A Pausa → Documents el mapa surt més gran (màx. 560 px d'ample).
2. **Armaris obribles** (`src/player/cabinets.js`, `village.js`): els 4 armaris baixos de les cases (A-CAB, B-CAB, C-CAB1, C-CAB2) tenen el cos buit (costats, fons, terra, sostre i prestatges) i dues portes que giren sobre frontisses (`buildCabinetDoors`, `cabinetFrame`). E obre i tanca; missatge «Obres l'armari. Està buit.»; reutilitza el so `drawerOpen`. L'estat no es desa (en carregar, tancats). L'armari gran de dalt (C-U-WARD) manté la seva seqüència pròpia.
3. **Z-fighting («brillos rars»)**: (a) els blocs de pedra de les façanes dels murs (poble i cementiri) es generaven a l'atzar i podien solapar-se al mateix pla amb tons diferents: ara el segon bloc que se solapa s'omet (els altres queden exactament igual, mateixa llavor); (b) la molsa i l'heura de les parets del cementiri eren plans al mateix pla (0,05): l'heura va a 0,062 i no se solapen plaques del mateix tipus; (c) llit del pis de dalt: les pestanyes de la manta eren dins la manta amb la mateixa alçada superior → ara són fora (0,015–0,035 m), i la nina seu sobre el coixí (y 0,68) en lloc d'estar mig enfonsada.
4. **Llums de les clavegueres** (`sewerData.js`): SL-B eliminada (era just darrere del sarcòfag B1); SL-A i SL-D s'han apartat dels sarcòfags A1 i D1 perquè cap llum no quedi alineat darrere d'un moble. Prova S-5.
5. **Gotera** (`src/audio/drips.js`, so `drip` a `cryptSounds.js`): una gota amb eco suau cada 11–26 s (primera 4–9 s després d'entrar), només amb els peus per sota de y = −4,2 (clavegueres), només en temps de joc (en pausa no sona).

Proves: `node tools/test-fase-r.js` → 58 correctes (R + S-1…S-7).

## Fase S2 — Solapaments visibles (banc de l'església i armari)

- **Banc B3 (davant la façana de l'església)** i altres objectes de fora enganxats a una paret (bancs B1, caixes CR1/CR2/CR3): la façana té un sòcol de 7 cm (0,6 m d'alt), els murs tenen blocs de 4 cm i el banc hi entrava. `src/world/clearance.js` (`wallClearanceShift`) calcula, a partir de les empremtes de `layout.js` (protegit), quant s'ha d'allunyar cada objecte (9 cm) i `buildProps` (village.js) en desplaça NOMÉS el dibuix; el col·lisionador queda igual.
- **Portes dels armaris** (`buildCabinetDoors`): oberta a 100°, la porta de l'armari A-CAB (cantonada de la casa petita de l'oest, enganxat a la paret sud) entrava ~13 cm a la paret. Ara obren 85° (`CABINET_VISUAL.openAngle = 1,48`), la frontissa és a 7 cm del costat i la porta sobresurt 3 cm darrere la frontissa perquè tanqui bé. Prova S2-2: l'escombrat de cada porta (inclòs el tirador) queda dins l'armari i dins la sala i no toca cap altre moble.
- **Revisió general**: prova S2-3 comprova que cap paret/edifici se solapa amb un altre (l'única excepció és el campanar adossat a la nau, anterior). Els mobles de dins toquen les parets interiors per les vores (0 cm) sense relleus que els travessin.
- Fet servir `node tools/test-fase-r.js` → 61 correctes.
