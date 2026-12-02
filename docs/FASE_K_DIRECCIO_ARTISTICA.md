# FASE K — NOVA DIRECCIÓ ARTÍSTICA (PS2) I REDISSENY DE LA INTERFÍCIE

Estat: IMPLEMENTADA (30/11/2026), pendent de la teva revisió visual al navegador. Sense commit ni push.

## Decisions de l'usuari
- Pestanya «Controls»: a tot arreu (portada i menú de pausa).
- Títol de la portada: Anton.
- Implementació: l'usuari vol fer-ho tot de cop (vegeu «Pla»).
- Referència: Lost in Vivo (PS2 survival horror, low-poly moderat). Sense càmera VHS/REC.

## Problema detectat (Fase I)
Pixel Monastery Script renderitza els dígits aràbics com a numerals romans (substitució `liga`) i el zero queda com un punt. Dates dels documents: «04/02/1916» → IV/II/MCMXVI. La font interior nova ha de tenir dígits reals, zero inclòs.

## Estat gràfic actual
- Tot `MeshLambertMaterial` (flatShading + colors de vèrtex) via `lam()`; textures procedurals amb NearestFilter.
- Hemisfèrica 1.5 + direccional lluna 1.2 (sense ombres) + PointLights; Fog(0x142038, 8, 60); fov 70, near 0.1, far 100.
- Renderer: antialias false, pixelRatio 1, sense tone mapping, sense ombres, sense postprocessament.

## Renderitzador: què sí i què no
- Resolució: mantenir (cap filtre borrós/pixelat).
- Textures: mag Linear + mipmaps, 128–256 px; Nearest només a text.
- AA: opció de qualitat (cost no mesurat).
- Ombres: AO i ombres cuinades als colors de vèrtex + decals; no ombres dinàmiques generals.
- Tone mapping: no. Contrast/saturació via paleta i llums.
- DOF: no. Postprocessament: com a màxim vinyeta CSS ≤ 0.25.
- Boira: ajustar color i distància.

## Fitxers
- Món: `src/world/village.js` (lam, paint*, TILE, texBox, Builder, llums); `layout.js` NO es toca; dades noves a `src/world/artDirection.js`.
- `src/main.js`: renderer/boira/llums (valors), blocs CSS `doorHint`, `messageBox`, `inventoryBox`, gestor de l'overlay (~670–725), `doSave`/`doLoad`.
- Portada: `src/ui/titleScreen.js` (+ PNG de títol, que quedarien en desús).
- Pausa: `src/ui/pauseMenu.js`, `menuModel.js` (no es toca), `mapView.js`, `noteView.js`, `theme.js`.
- Text al món: `src/world/worldText.js` (bitmap propi).

## Fonts (llicències i cobertura A VERIFICAR abans d'instal·lar)
- Portada: Anton (OFL) — decidit. Desgast subtil amb màscara de soroll.
- Interior: Pixelify Sans (OFL) candidata principal; alternativa Departure Mono. Silkscreen descartada.
- Requisits: à è é í ò ó ú ç ñ, dígits reals (zero inclòs), woff2 allotjat al repositori, actualitzar LLICENCIES.md.

## Valors gràfics aproximats (a afinar visualment)
- Hemisfèrica ~0.5 (cel 0x2a3a5c, terra 0x0b0d12); lluna ~0.5 (0x6f86b8); punts càlids 0xffb468 sense llums noves.
- Boira 0x0e1626, ~6 → ~45. Jitter de geometria ≤ 3–5 cm sense tocar colliders.

## Disseny d'interfície
- Pausa: fons #0a0a0c, llista d'apartats a l'esquerra (activa: marcador i gris clar; inactiva: gris mitjà), marges generosos, text ≥ 24 px. Apartats: Inventari, Documents, Mapa, Controls (NOU, additiu), So, Guardar, Carregar, Tornar al joc.
- Documents: paper clar discret i tinta fosca, època 1910–1925, contingut intacte.
- Portada: negre, «EL POBLE» (Anton) centrat, Nova partida / Continuar / Controls. «Continuar» atenuat si no hi ha partida. Fade curt a negre.
- `main.js`: «Continuar» crida `doLoad()` + `requestLock()`; «Nova partida» com ara.

## Pla per fases (còpia de seguretat de main.js abans de tocar-lo)
0. Prototips aïllats (plaça, tipografia, portada).
1. Tipografia i interfície (portada, indicacions, avisos).
2. Menú de pausa i lectura.
3. Món 3D per zones, començant per la plaça.
4. Ajust de rendiment i polit.
Proves: `tools/test-fase-*.js` + `validate-layout.js` (fallades preexistents idèntiques), nou `test-fase-k.js`. L'usuari executa `npm run build`, `git diff --check` i comprovacions visuals/FPS a l'iMac.

## Pendent
- Què ha d'activar el campanar quan sonen les campanes (sense resposta).


## IMPLEMENTACIÓ (entrega única)
Fitxers NOUS: `src/world/artDirection.js` (tots els valors; interruptor `?art=legacy`), `src/world/textureRefine.js` (refinament de textures),
`public/fonts/LLEGEIX-ME.txt`, `tools/test-fase-k.js` (22 proves), aquest document.
Fitxers MODIFICATS: `src/main.js` (còpia a `backup/k/main.js.pre-k`), `src/world/village.js`, `src/ui/theme.js`, `src/ui/titleScreen.js`,
`src/ui/pauseMenu.js`, `src/ui/noteView.js`, `src/assets/fonts/LLICENCIES.md`.
Funcions de `main.js` tocades: creació de `scene.fog`, `HemisphereLight` i `DirectionalLight` (valors via `ART`), línia d'`installVignette`, `cryptFrame`
(factor `ART_SCALE` que s'esvaeix sota terra), creació de la portada (`createTitleScreen` amb `onNew`/`onContinue`/`hasSave`), l'antic clic genèric
de l'overlay (eliminat) i el CSS dels tres quadres de text (`doorHint`, `messageBox`, `inventoryBox`).
Món 3D: llum hemisfèrica 1,5→1,1 i lluna 1,2→0,9 (factor, també a la cripta), boira 8–60→6–50, vinyeta CSS 0,22, textures de pedra/teulada/fusta/empedrat/terra
ampliades ×2 amb taques, humitat, brutícia i gra (filtre de reducció suau + anisotropia 4). NO s'ha fet: irregularitats de geometria (risc de forats/z-fighting
sense poder veure-ho), ombres dinàmiques, AA, tone mapping, DOF.
Portada: negre, «EL POBLE» (Anton) amb desgast SVG subtil, Nova partida / Continuar (atenuat sense partida desada) / Controls; ratolí i teclat (fletxes/W S, Intro, Esc).
Pausa: fosca; Controls entre Mapa i So/Guardar; documents sobre paper clar sobri.
Cal posar `Anton-Regular.ttf` i `PixelifySans-Regular.ttf` a `public/fonts/` (vegeu LLEGEIX-ME.txt); sense ells es veu la font de reserva.
Proves: tots els resultats iguals a la base excepte proves d4 de tipografia antiga (obsoletes per disseny), `test-fase-j D3` i la guarda de línies de d31 (comparen main.js amb versions anteriors).
