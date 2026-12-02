# Fonts del joc (El Poble)

Des de la Fase D.6 el joc fa servir UNA SOLA tipografia: **Pixel Monastery Script**. Es carrega des del fitxer LOCAL `PixelMonasteryScript.woff`: el joc no necessita cap servei extern ni connexió a internet per mostrar-la.
Les fonts Gloock i Crimson Pro (SIL OFL 1.1) estan retirades del projecte: ja no s'utilitzen ni se'n distribueixen els fitxers.

## Pixel Monastery Script — NO és OFL
- Autor: Maroš Beťko (Betko), 2018. Tipus: Masaryk University Type Foundry — https://typefoundry.fi.muni.cz/pixel-monastery
- El fitxer només declara «Copyright (c) 2018 by Maroš Betko. All rights reserved.» i la pàgina de descàrrega no n'indica cap llicència d'ús.
- Decisió del projecte: ús en un joc de prova gratuït (itch.io, sense ingressos), AMB CRÈDIT visible a l'autor. Recomanat: demanar-li permís per escrit abans de publicar.
- Fitxers: `PixelMonasteryScript.woff` (conversió TTF→WOFF sense canviar-ne el disseny), `src/assets/title/el-poble-title.png` / `el-poble-ghost.png` (títol «El Poble») i `src/world/worldText.js` (mapes de bits del cartell i de les làpides, rasteritzats amb la font).
- Si l'autor no ho permet, s'ha de retirar la font, les imatges i `worldText.js` i triar una altra tipografia.

## Fase K — noves tipografies (ACTUALITZACIÓ)
- **Interfície interior:** Pixelify Sans (Google Fonts). **Portada (títol):** Anton (Google Fonts). Es carreguen des de `public/fonts/` (locals; vegeu `public/fonts/LLEGEIX-ME.txt`).
- Segons el que es recorda d'ambdues fonts, tenen llicència SIL Open Font License 1.1, **però NO s'ha verificat en línia en preparar aquest canvi**: cal comprovar-ho a la pàgina de cada font i copiar-ne l'`OFL.txt` en aquest directori abans de publicar.
- Pixel Monastery Script ja NO es fa servir en cap text de la interfície. Només continua present a `src/world/worldText.js` (cartells i làpides del món 3D, mapes de bits ja rasteritzats) i al fitxer `PixelMonasteryScript.woff` (ara sense ús; es pot retirar). El crèdit a l'autor es manté mentre `worldText.js` existeixi.
