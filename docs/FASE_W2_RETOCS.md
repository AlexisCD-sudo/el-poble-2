# Fase W (retocs) — monjo, pentàgon directe, camí del bosc

## Canvis
1. **Monjo** (garden.js): túnica de tors cònic lleugerament inclinat, espatlles arrodonides, mànigues amples, caputxa recollida, plecs a l'esquena, cordó a la cintura, cap amb coll i tonsura. Mateixa posició, orientació i seient; cadira, llum i cinemàtica intactes.
2. **Pentàgon sense finestra**: la càmera s'acosta al tauler 3D (com la llosa del mausoleu) i un cursor virtual (rombe ambre) es projecta sobre el pla del tauler. Clic a un disc de bronze el tria (s'engrandeix i surt de la paret) i apareixen anells daurats als botons de destí legals; clic a un botó legal el mou (els discs llisquen). Teclat: 1–4, fletxes, Intro/Espai, R, E. Regles i solució (13 moviments) intactes. Les xifres continuen amb la seva petita superposició (no demanat).
3. **Pista a la paret est (dreta)**: pergamí clavat amb dibuix a tinta del mateix pentàgon i els números 1, 2, 3 als nodes de la solució (`drawInscription`, que retorna el que dibuixa perquè es pugui comprovar amb `CHAM2.graph.goal`).
4. **Camí del bosc**: terra d'una sola malla de quadrícula (sense solapaments) amb la textura de terra del cementiri (`mats.soil`), sendera/clariana de terra i herba fosca sota els avets; parets i sostre negres només dins del camí. Avets, foguera, flames, llum i final: sense canvis.

## Fitxers
garden.js, chamberUI.js, chamberPuzzle.js (setUI/view sel, hover, legal), tools/test-fase-v.js, aquest document.

## Proves
V 24/0, U 19/0, T 32/0; línies base idèntiques; main.js intacte (998); avets idèntics byte a byte.

## Limitacions
Res no s'ha vist ni executat en navegador ni `npm run build`. Pendent de validar a mà: aspecte del monjo, projecció del cursor (assumeix fov 70° i pantalla completa), coloració del terra i que el fons negre/sostre no es vegi des del jardí (les parets tenen boira). Mirant amunt al camí no es veurà el cel.
