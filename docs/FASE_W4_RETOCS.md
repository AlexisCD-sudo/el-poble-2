# Fase W (retocs 3) — text del pentàgon i il·luminació del bosc

1. **Text sobreposat al pentàgon**: l'«E - examinar el tauler…» de la diana es dibuixava sota la pista de la interfície. Ara, mentre la interfície és oberta, cap diana de la cambra (ni el diari) mostra el seu prompt (`setUIOpen`), i la pista fixa passa a dalt de la pantalla (top 9 %).
2. **Bosc massa fosc**:
   - Terra amb base lluminosa (`emissive` suau amb la mateixa textura de terra): ja no queda negre sense llanterna.
   - 6 torxes de fusta al costat de la sendera (alternant costats, amb col·lisió petita) amb flama animada i una taca de llum additiva a terra. No s'ha afegit cap llum dinàmica (continua havent-hi només la de la foguera i la de la sala final), per no carregar l'iMac.
   - No s'ha tocat la llanterna del jugador (és a main.js/il·luminació global).

Fitxers: chamberPuzzle.js, gardenPuzzle.js, chamberUI.js, gardenData.js, garden.js, tools/test-fase-v.js.
Proves: V 24/0, U 19/0, T 32/0, R 61/0; línies base idèntiques; main.js 998.
Limitacions: res provat a pantalla; la intensitat de les taques de llum i del terra cal ajustar-la a ull.
