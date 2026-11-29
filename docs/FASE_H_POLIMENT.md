# FASE H — Poliment visual i detalls del món

Estat: items 1, 2, 3 i 5 (arca) implementats; item 4 (parets interiors del mausoleu) corregit en la causa més probable; item 6 revisat només en l'abast dels canvis.

## Canvis
- `src/world/chestLid.js` (nou): geometria de la tapa de l'arca de la casa est. Causa de l'error: la frontissa era a la paret est (x 11,6) i la tapa, girant 95°, quedava DINS del mur. Ara la frontissa és 13 cm cap endins (`setback`), obre 90° i hi ha un llistó posterior.
- `src/world/lightPoints.js` (nou): 4 braseres a la cripta (`CRYPT_BRAZIERS`) i un cadell de torxa a la cara de la nau de la paret oest, vora la porta del campanar (`BELFRY_SCONCE`). Cap PointLight nova: la llum és un halo additiu (sprite), igual que les espelmes.
- `src/world/mausoleumData.js`: `BELL_RELIEF` (relleu de les tres campanes a la paret nord de la cambra, mateix ordre i proporcions que la façana i el campanar; no afegeix informació nova).
- `src/world/village.js`: `brazier()`, `belfrySconce()`, relleu, arca.
- `tools/test-fase-h.js`: 26 proves (A arca, B relleu, C llums).
- `main.js` i `layout.js`: sense canvis.

## Per revisar al joc
Arca (tapa visible en obrir), cripta (braseres i halo, sense deixar-la clara), cadell del campanar, relleu de la cambra.

## Item 4 — parets interiors del mausoleu
Causa trobada (z-fighting): el folre fosc de 2 cm de la façana sud i de la llinda tenia la cara interior a z = −29,60, exactament la mateixa que la cara interior de la paret de pedra clara (mateixa orientació). Dues cares coplanars de color diferent es disputen cada píxel i en moure's apareix un brillantor/parpelleig. Ara el folre és a z −29,62…−29,60. També els solcs d'entrada/sortida del tauler sobre la paret oest eren coplanars amb el folre (x = 12,92) i s'han desplaçat. Cal verificar-ho al joc.
