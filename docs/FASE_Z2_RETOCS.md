# Fase Z2 — retocs

## Canvis
- `gardenData.js`: arbres interiors del bosc amb separació mínima 4,0 m; la paret d'arbres del camí té obertures laterals (~3,7 m) per poder passar al bosc; `GROUND_OUTER_HOLE` substituït per `GROUND_OUTER_HOLES` (només el poble i el jardí; tot el de fora, verd del bosc).
- `garden.js`: nou terra exterior `Forest-outer-ground` (mateix color i textura que el bosc) per tapar el terra blau de base.
- `tools/test-fase-y.js`: test de camí lliure (≥97 % de cel·les accessibles dins el bosc).

## Proves
Tots els `tools/test-*.js` i validate-layout: 0 errors (només lògica/geometria).
Captures de Chromium amb render per programari: bosc molt fosc, no he pogut confirmar visualment el color del terra exterior. Cal mirar-ho al joc real.
`npm run build` NO executat: l'has d'executar tu.
Fitxers protegits intactes. No s'ha fet commit ni push.

## Pendent
- Històries: només proposta (docs/PROPOSTA_HISTORIA.md), no implementada.

## Correcció (il·luminació del bosc)
El primer terra exterior tapava el terra de la clariana i el deixava negre. Ara té material propi, més baix i empès cap enrere (`garden.js`), i el bosc torna a tenir la mateixa il·luminació que a la Fase Z (comprovat amb captures de Chromium comparant les dues versions: lluminositat mitjana igual a la clariana).
