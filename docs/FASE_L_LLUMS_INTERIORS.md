# FASE L — AJUST DE LA IL·LUMINACIÓ DELS INTERIORS

Estat: IMPLEMENTADA (30/11/2026). Pendent de la teva revisió visual al navegador. Sense commit ni push.

## Diagnòstic
Amb la Fase K els interiors van quedar fosc per dues raons: (1) l'ambient global va baixar (hemisfèrica 1,5→1,1 amb terra 0x303040→0x151822, lluna 1,2→0,9), i les parets i
sostres, que només reben ambient, van perdre ~la meitat de llum; (2) les llums puntuals de les cases (intensitat 1,5 i abast 2,9 m) eren pràcticament decoratives: no
arribaven ni a les cantonades, i la de l'església (abast 9 m, al fons de la nau) deixava fosc més de la meitat. Un model numèric de Three.js (`tools/analitza-llums.js`) ho confirma.
Cap llum feia ombra; les llums NO s'han duplicat ni s'ha tocat l'ambient global.

## Què s'ha canviat (només valors de llums EXISTENTS, centralitzats a `src/world/artDirection.js` → `LIGHT_TUNING`)
Factors (i = intensitat, d = abast) i desplaçaments (m) sobre les dades originals (que no es toquen):
| Llum | Abans (intensitat / abast / posició) | Després |
|---|---|---|
| L-HA (casa A) | 1,5 / 2,9 / (−9,5; 1,1; −5,3) | 27 / 6,7 / (−9,5; 1,4; −6,1) |
| L-HB (casa B) | 1,5 / 2,9 / (10,2; 1,2; −2,4) | 24 / 6,7 / (9,7; 1,5; −3,3) |
| L-HC0 (casa C baixa) | 1,6 / 2,9 / (4,1; 1,6; 12,0) | 25,6 / 6,7 / (4,1; 1,9; 12,0) |
| L-HC1 (casa C pis) | 1,4 / 2,7 / (4,1; 3,7; 13,6) | 36,4 / 6,2 / (4,1; 3,9; 13,6) |
| Església (ciris) | 10 / 9 / (0; 1,5; −18,5) | 160 / 14,4 / (0; 3,0; −17,0) |
| Mausoleu | 1,5 / 8,5 | 21 / 8,5 (posicions iguals) |
| Cripta | 22 / 13 | 30,8 / 13 |
| Campanar | pla de `belfryLightPlan` | intensitat ×6, abast ×1,3 |
Fitxers modificats: `src/world/artDirection.js` (LIGHT_TUNING, tuneLight, tunedLights), `src/world/village.js` (creació de les llums: 4 punts), `src/main.js` (còpia a
`backup/l/main.js.pre-l`; línies 12, 68, 600, 625, 627, 659: només substitueixen un valor per un valor ajustat; cap lògica nova; 998 línies). Nous: `tools/analitza-llums.js`,
`tools/test-fase-l.js`. `?art=legacy` torna als valors anteriors a la Fase K (factors 1 i desplaçaments 0).
La llum de la cripta i del mausoleu mantenen el seu parpelleig i la lògica d'encesa (només canvia el valor base).

## Resultats del model (lluminositat de pantalla D 0–1, albedo fosc 0,10)
Model: albedo 0.1; D = lluminositat de pantalla (0–1). «fosc%» = % de punts amb D < 0.2.

A. ABANS DE LA FASE K (valors legacy, llums originals)
Interior                       TERRA p10  med  p90  fosc%     PARETS p10  med  p90  fosc%
Casa A                         0.22  0.22  0.25    0%         0.11  0.13  0.16  100%
Casa B                         0.22  0.22  0.25    0%         0.10  0.13  0.20   91%
Casa C (planta baixa)          0.22  0.22  0.24    0%         0.10  0.13  0.16  100%
Casa C (pis superior)          0.22  0.22  0.25    0%         0.11  0.13  0.16   97%
Església (nau)                 0.22  0.23  0.29    0%         0.10  0.16  0.23   75%
Mausoleu (sala)                0.22  0.23  0.23    0%         0.12  0.14  0.17  100%
Mausoleu (cambra)              0.23  0.23  0.23    0%         0.12  0.14  0.17  100%
Cripta: Antecambra             0.25  0.38  0.61    0%         0.19  0.41  0.70   12%
Cripta: Gran sala              0.17  0.24  0.42   28%         0.05  0.24  0.34   30%
Cripta: Sala del guardià       0.23  0.35  0.48    5%         0.25  0.36  0.61    6%
Cripta: escala                 0.15  0.30  0.83   26%         0.19  0.28  0.41   14%
Campanar (peus a y=0)          0.23  0.24  0.25    0%         0.15  0.17  0.20   88%
Campanar (peus a y=3.5)        0.23  0.23  0.24    0%         0.14  0.16  0.20   96%
Campanar (peus a y=7)          0.23  0.23  0.24    0%         0.13  0.15  0.19  100%

B. FASE K (estat que et semblava massa fosc: ambient nou, llums originals)
Interior                       TERRA p10  med  p90  fosc%     PARETS p10  med  p90  fosc%
Casa A                         0.17  0.17  0.20   90%         0.07  0.09  0.12  100%
Casa B                         0.17  0.17  0.20   92%         0.07  0.09  0.17   97%
Casa C (planta baixa)          0.17  0.17  0.19  100%         0.07  0.09  0.12  100%
Casa C (pis superior)          0.17  0.17  0.21   88%         0.07  0.09  0.12  100%
Església (nau)                 0.17  0.18  0.26   70%         0.07  0.13  0.21   88%
Mausoleu (sala)                0.17  0.18  0.18  100%         0.09  0.10  0.13  100%
Mausoleu (cambra)              0.17  0.18  0.18  100%         0.09  0.11  0.13  100%
Cripta: Antecambra             0.25  0.38  0.61    0%         0.19  0.41  0.70   12%
Cripta: Gran sala              0.17  0.24  0.42   28%         0.05  0.24  0.34   30%
Cripta: Sala del guardià       0.23  0.35  0.48    5%         0.25  0.36  0.61    6%
Cripta: escala                 0.15  0.30  0.83   26%         0.19  0.28  0.41   14%
Campanar (peus a y=0)          0.18  0.19  0.20   86%         0.13  0.15  0.17  100%
Campanar (peus a y=3.5)        0.18  0.19  0.19  100%         0.12  0.14  0.17  100%
Campanar (peus a y=7)          0.18  0.18  0.19  100%         0.11  0.13  0.16  100%

C. FASE L (ambient de la Fase K + llums ajustades de LIGHT_TUNING)
Interior                       TERRA p10  med  p90  fosc%     PARETS p10  med  p90  fosc%
Casa A                         0.24  0.30  0.46    0%         0.23  0.28  0.38    0%
Casa B                         0.21  0.29  0.43    3%         0.18  0.27  0.38   11%
Casa C (planta baixa)          0.25  0.32  0.41    0%         0.23  0.30  0.37    0%
Casa C (pis superior)          0.19  0.29  0.58   16%         0.22  0.33  0.57    5%
Església (nau)                 0.23  0.38  0.54    0%         0.21  0.35  0.47    8%
Mausoleu (sala)                0.24  0.27  0.29    0%         0.20  0.25  0.30   13%
Mausoleu (cambra)              0.25  0.28  0.31    0%         0.20  0.27  0.34    9%
Cripta: Antecambra             0.29  0.44  0.71    0%         0.22  0.48  0.81    8%
Cripta: Gran sala              0.19  0.28  0.49   13%         0.05  0.29  0.39   23%
Cripta: Sala del guardià       0.26  0.40  0.56    1%         0.29  0.42  0.71    3%
Cripta: escala                 0.17  0.35  0.96   20%         0.22  0.32  0.48    8%
Campanar (peus a y=0)          0.26  0.29  0.32    0%         0.26  0.30  0.35    0%
Campanar (peus a y=3.5)        0.23  0.26  0.29    0%         0.23  0.26  0.32    4%
Campanar (peus a y=7)          0.22  0.24  0.28    0%         0.20  0.23  0.30   13%

E. Elements interactius (D de les 3 cares més il·luminades; abans = Fase K → després = Fase L)
  Clau del guardià (KEY-A)                 0.13 → 0.26   (Casa A)
  Clau dels oblidats (KEY-B)               0.14 → 0.29   (Casa B)
  Altar                                    0.29 → 0.40   (Església (nau))
  Porta del campanar (BEL-DOOR)            0.13 → 0.21   (Església (nau))
  Porta d'entrada                          0.13 → 0.19   (Església (nau))
  Tauler de lloses                         0.13 → 0.22   (Mausoleu (sala))
  Pedestal de la clau                      0.15 → 0.31   (Mausoleu (cambra))
  Clau del cementiri (KEY-C)               0.40 → 0.46   (Cripta: Sala del guardià)
  Sarcòfag                                 0.40 → 0.47   (Cripta: Sala del guardià)
  Cordes de les campanes (planta baixa)    0.19 → 0.37   (Campanar (peus a y=0))

D. Llum que s'escapa al terra exterior (D màxim a ≤ 3 m de la façana; ambient del carrer entre parèntesis)
  abans    Cases A 0.17 (0.17)  |  Cases B 0.17 (0.17)  |  Casa C 0.17 (0.17)  |  Església 0.20 (0.17)
  després  Cases A 0.23 (0.17)  |  Cases B 0.24 (0.17)  |  Casa C 0.28 (0.17)  |  Església 0.32 (0.17)

## Limitacions
- És un MODEL, no una captura: l'albedo real de cada material i les ombres (no n'hi ha) poden canviar la percepció. Validar al navegador i, si cal, retocar `LIGHT_TUNING`.
- Les llums no estan oclosades per les parets: una llum d'interior il·lumina una mica el terra del carrer pròxim a la façana (+0,06 a +0,15 de luminositat). És una taca càlida, no un focus.
- `npm run build` no s'ha pogut executar aquí (no hi ha Vite); s'han comprovat sintaxi i que els 203 imports resolen.
- Cada llum puntual costa a tots els materials Lambert: no se n'ha afegit cap.
