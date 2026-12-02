# FASE M — MILLORA DE MATERIALS I TEXTURES

Estat: IMPLEMENTADA (01/12/2026). Pendent de la teva revisió visual al navegador i de `npm run build`. Sense commit ni push.

## Objectiu
Acostar pedra, fusta, terres, metalls i teulades a l'estètica de survival horror de PS2: superfícies envellides, irregulars i atmosfèriques, sense aspecte Minecraft,
sense pixelació exagerada, sense brillantor ni soroll excessiu, i sense perdre la paleta del poble. Il·luminació, boira, càmera, geometries, mecàniques, fonts, portada
i interfícies NO s'han tocat.

## Estat de partida (inspecció)
- Tot és `MeshLambertMaterial` (`lam()`: flatShading + colors de vèrtex). El color de cada peça (tint) viatja als vèrtexs i es MULTIPLICA per la textura.
- Textures procedurals (`makeTexture`): pedra 64 px/4 m, teulada 64 px/4 m, fusta 32 px/2 m, terra 32 px/2 m (la Fase K les va ampliar ×2 amb taques i gra).
  Els pintors antics eren «clústers de 2–4 píxels» sobre un color pla: cap junt de morter ni filades a la pedra, teules totes iguals, 4 posts idèntiques a la fusta,
  cap textura per al ferro (162 usos de `plainD`, tints foscos `0x2a282e`).
- `layout.js` (dades protegides amb hashes) no es toca.

## Què s'ha fet
Tots els valors de materials són a UN sol lloc: `src/world/materialArt.js` (objecte `MAT`, funcions pures sense `three` ni DOM, deterministes). S'apliquen només amb la
direcció artística nova; amb `?art=legacy` es fan servir els pintors anteriors (que es conserven a `village.js`).

| Material | Abans | Ara |
|---|---|---|
| Pedra (`stone`, `stoneD`) | 64 px, clústers sobre pla | 128 px (32 px/m). Filades d'alçada variable, carreus d'ample variable, junts de morter visibles amb grans, to per carreu (8 tons de la paleta antiga ±7 %), vora superior clara / inferior fosca, carreus lleugerament bombats, porus, escrostonades, esquerdes fines, regalims d'humitat des del junt de dalt, alguns carreus humits o més foscos. |
| Teulada (`roof`) | 8×8 px, 5 tons | 128 px. Files amb amples de teula variables i desfasament, curvatura de teula (centre més clar), ombra sota la teula, teules desllustrades pel sol o sutjades, racons esvorancats, molsa i líquen escassos. |
| Fusta (`wood`) | 4 posts idèntiques, 32 px | 64 px. Posts d'ample variable en tres estats en cicle fix: nova (25 %), envellida i grisa (50 %), molt deteriorada, fosca i humida amb molsa i esquerdes (25 %). Vetes ondulades (periòdiques), nusos, juntes de topall, claus. |
| Terra (`dirt`, `earth`, `soil`) | 32 px | 64 px. Terrossos, còdols amb ombra, taques d'humitat, palla fina, brutícia. |
| Empedrat (`cobble`, `floor`) | pintor Voronoi (es conserva) | Mateix pintor + passada d'envelliment (`ageCobble`): taques d'humitat suau, molsa a les juntes humides, zones polides pel pas. Trenca la repetició de la rajola de 8 m. |
| Metall (NOU: `metal`) | `plainD` sense textura | 64 px sobre una base clara neutra (el color el dona el tint de cada peça). Regalims i taques d'òxid, picat, ratllades. S'hi redirigeixen automàticament les peces de `plainD` amb tint de ferro (fosc i poc saturat): portes, reixes, frontisses, panys, creus, canelobres de ferro. El bronze de les campanes i les peces daurades NO canvien. |

Refinament (`REFINE` a `artDirection.js`, només paràmetres de textura): pedra, teulada, fusta i terra passen d'`up: 2` a `up: 1` (ja es pinten a mida gran, no cal
ampliar-les i suavitzar-les) amb taques/humitat/gra més suaus. Pedra gastada (campanar) i empedrat continuen ×2.

## Fitxers
Nous: `src/world/materialArt.js`, `tools/preview-textures.js`, `tools/test-fase-m.js`, aquest document.
Modificats: `src/world/village.js` (import; `createTextures`; material `metal`; `TILE.metal`; `Builder.ironKey` a `add` i `box`), `src/world/artDirection.js` (només `REFINE`),
`src/world/textureRefine.js` (només `export` de `rng` i `noiseGrid`), `tools/test-fase-k.js` (B2: la mida del refinament és 16 × `up` en lloc d'un 2 fix, perquè la Fase M
canvia `up` de la pedra a propòsit).
NO modificats: `src/main.js` (còpia feta a `backup/m/main.js.pre-m`, però no ha calgut canviar-lo), `layout.js`, `src/ui/*`, fonts, llums, boira, càmera.

## Rendiment
- Memòria de textures (RGBA): pedra 64 KB + teulada 64 KB + fusta 16 KB + terra 16 KB = igual que els refinats de la Fase K (que ampliaven ×2: 128², 128², 64², 64²); s'hi afegeix el metall (16 KB).
- Cap llum nova, cap geometria nova, mateix nombre de textures + 1. L'únic cost possible: el metall és un material més per Builder; cada grup que tingui ferro afegeix una malla
  (una crida de dibuix més per grup). No s'ha pogut mesurar en un navegador.
- Textures de 128 i 64 px (potències de 2) amb mipmaps i anisotropia 4 (Fase K).

## Verificació feta (sense navegador)
`node tools/test-fase-m.js`: 26 proves (cobertura de píxels, determinisme, repetició sense costures per eix, paleta ±8 % de la mitjana antiga, varietat, absència de soroll exagerat,
òxid minoritari, integració al codi, condicions de la fase: llums/boira idèntiques a la Fase L, 6 PointLight com abans, cap fitxer d'interfície tocat, cap dependència ni imatge externa).
Les textures s'han renderitzat a PNG amb `tools/preview-textures.js` (+ Python/PIL) i s'han inspeccionat; així es van trobar i corregir: forats negres (coordenades negatives
al soroll), 2 files de teulada sense pintar, una costura vertical a la fusta, taques massa verdes a l'empedrat i palla massa viva a la terra.

## Limitacions (honestes)
- No s'ha pogut executar `npm run build` ni veure el joc: s'ha emulat amb `node --check`, resolució d'imports i les proves. L'aspecte real (contrast amb les llums, mida del
  morter a distància, brillantor del metall multiplicat pel tint fosc) s'ha de validar al navegador.
- El metall es multiplica pel tint fosc (`0x2a282e`): l'òxid només es veurà com un toc càlid molt tènue. Si en vols més, es puja `MAT.metal.rustAmount` o s'aclareix el tint.
- Les peces de ferro que no són `plainD`/tint fosc no canvien; algun element fosc no metàl·lic de `plainD` amb tint gris molt fosc rebria també la textura de metall (efecte gairebé invisible).
- Les geometries que no són caixes (cons, revolucions) usen UV 0–1: el metall s'hi estira per tota la peça (peces petites; sense problema visible esperat).
- La fusta nova mitjana queda ~7 % més fosca que abans (més les taques de refinament): és voluntari (aspecte envellit) però es pot aclarir als tons de `MAT.wood.tiers`.
- Els materials `plain` (pedra llisa, fusta fosca, vegetació) segueixen sense textura a propòsit (risc d'UV).

## Com ajustar-ho (sense tocar codi del joc)
Tots els paràmetres són a `src/world/materialArt.js` (`MAT`, `SIZES_V2`) i `REFINE` d'`artDirection.js`. Comparar amb l'estat anterior: afegir `?art=legacy` a l'adreça.
Previsualitzar textures: `node tools/preview-textures.js <carpeta> refine` (escriu PPM en mosaic 2×2 per veure les costures).

---

# FASE M.1 — PARETS LLISES (façanes de cases i església)

Estat: IMPLEMENTADA (02/12/2026), pendent de la teva revisió visual i de `npm run build`. Sense commit ni push.

## Motiu
Després de veure la Fase M, la pedra de les parets (carreus, filades i juntes de morter) tenia massa protagonisme i feia l'efecte de paret de blocs. Es vol una pedra antiga
arrebossada: gris natural, llisa, fina i discreta, amb irregularitats i humitat suaus.

## Diagnòstic (quin material feia servir cada cosa)
Totes les parets (façanes de la plaça, nau i campanar de l'església) i els interiors de les cases buides i de la nau usaven el MATEIX material `stone` que els sòcols, cantoneres,
cornises, murs del cementiri i la cripta. No hi ha cap material diferent per a parets interiors: el to de l'interior ve dels colors de vèrtex (`depthShade`), no d'un material.
Per això s'ha creat un material nou i s'ha aplicat només als cossos de paret (no hi ha substitució global).

## Què s'ha fet
- Material nou `facade` (`MAT.facade` i `paintFacade` a `materialArt.js`), 128 px / 4 m. Gris neutre (0x979695), sense carreus ni juntes: variacions suaus de to, gra fi, marques horitzontals
  molt tènues de l'eina, regalims verticals i taques d'humitat difoses (degradats amplis, sense vores dures), zones de desgast i uns pocs porus i estelles. Contrast de lluminositat < 50 % del de la pedra anterior.
- S'aplica a: `addPrism` (cases massisses), parets de cases buides (`buildHollowHouse`), parets laterals i hastials de la nau (`buildNave`), cos de paret del campanar (`buildTowerShell`)
  i el tros de campanar sobre la nau. Són 6 `extrudeWall`, 2 `naveWedge`, `addPrism` i 1 caixa.
- Es conserva `stone` (amb carreus) per a: sòcols amb molsa, cornises, cantoneres, marcs, pinacles, murs del cementiri, porta del cementiri, mausoleu, cripta i resta d'elements arquitectònics.
  Si també vols els sòcols llisos, és un canvi d'una clau.
- Els tints de cada edifici (`st.wall`) segueixen multiplicant la textura, així la paleta del poble es manté (cases una mica més càlides, església més freda).
- `REFINE.facade` gairebé nul (només filtre de mipmaps i anisotropia). Amb `?art=legacy` les parets tornen a la pedra anterior.

## Fitxers
Modificats: `src/world/materialArt.js` (només s'hi afegeix `MAT.facade`, `paintFacade`, `smooth`, `makeNoiseA`; la resta de pintors són idèntics), `src/world/village.js`
(material, `TILE.facade`, `createTextures`, 9 crides de paret), `src/world/artDirection.js` (només `REFINE.facade`), `tools/preview-textures.js`, `tools/test-fase-m.js` (+7 proves, 33 en total),
`tools/test-fase-k.js` (A4 inclou `facade` a la llista de textures refinades). NO modificats: `main.js`, llums, boira, geometries, fusta, teulades, terres, empedrat, metall, interfície, fonts.
Memòria: +64 KB (una textura de 128²).

## Verificació
`node tools/test-fase-m.js`: 33/33; H1 comprova que fusta, teulada, terra, metall i pedra de detall conserven exactament els mateixos píxels que a la Fase M. Resta de proves idèntiques a la base.
No s'ha pogut executar `npm run build` ni veure el joc.

## Limitacions
- L'aspecte real (contrast amb les llums, repetició cada 4 m a façanes llargues) s'ha de validar al navegador. Els paràmetres són a `MAT.facade` (`tone`, `fine`, `trowel`, `grain`, `pits`, colors).
- Els sòcols de pedra amb carreus es veuen com a franja a la base de 55–60 cm: arquitectura intencionada, però pots demanar-ne la versió llisa.
- Les cantoneres de l'església (carreus clars) continuen visibles.
