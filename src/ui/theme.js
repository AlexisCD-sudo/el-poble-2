// =====================================================================
// EL POBLE — TEMA VISUAL DE LA INTERFÍCIE (Fase K: dues tipografies)
// =====================================================================
// · INTERIOR (menús, inventari, documents, mapa, avisos, indicacions): Pixelify Sans (pixel minimalista, amb dígits reals i accents catalans).
// · PORTADA (només el títol «EL POBLE»): Anton (gruixuda i condensada).
// Els fitxers són LOCALS a `public/fonts/` (cap servei extern; vegeu public/fonts/LLEGEIX-ME.txt). Si falten, el navegador fa servir la pila
// de reserva (monoespaiada / sans condensada): el joc funciona igual, però sense l'aspecte previst.
// `font-synthesis: none` impedeix negretes i cursives falses. La pila de reserva és INTENCIONADA (a la Fase D.6 no n'hi havia).
// Aquest mòdul no toca el DOM en importar-lo: només `installTheme()` hi afegeix les regles @font-face i la regla global.
// =====================================================================
import { FONT_FILES } from '../world/artDirection.js';

// Base de les rutes: amb Vite és `base` ('/el-poble-2/' a GitHub Pages); a Node (tests) no hi ha `import.meta.env`.
const BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || './';
const fontUrl = (f, ext) => `${BASE}fonts/${f.file}.${ext}`;

// Títol «El Poble» com a IMATGE pixelada (renderitzada amb la font a la seva mida nativa de 30 px) i el seu «fantasma» vermell.
// La pantalla inicial l'amplia sempre amb un factor ENTER (image-rendering: pixelated) perquè els píxels quedin nítids.
export const TITLE_IMAGE = {
  url: new URL('../assets/title/el-poble-title.png', import.meta.url).href,
  ghostUrl: new URL('../assets/title/el-poble-ghost.png', import.meta.url).href,
  width: 85, height: 25,
};

export const FONT_FAMILY = FONT_FILES.ui.family;            // 'Pixelify Sans'
export const TITLE_FAMILY = FONT_FILES.title.family;        // 'Anton'
export const FONT_PIXEL = `'${FONT_FAMILY}', 'Courier New', monospace`;                                  // interior
export const FONT_TITLE = `'${TITLE_FAMILY}', Impact, 'Haettenschweiler', 'Arial Narrow', sans-serif`;   // només la portada
export const PIXEL_GRID = 28;                      // mida base de la interfície (px)
export const TEXT_MIN = 22;                        // mida mínima admesa per a qualsevol text de la interfície (px)

// Fitxers de font (per als tests i per a la llicència): família, pes, estil i URL (woff2 amb reserva TTF).
export const FONT_FACES = [
  { family: FONT_FAMILY, weight: FONT_FILES.ui.weight, style: 'normal', url: fontUrl(FONT_FILES.ui, 'woff2'), urlTtf: fontUrl(FONT_FILES.ui, 'ttf') },
  { family: TITLE_FAMILY, weight: FONT_FILES.title.weight, style: 'normal', url: fontUrl(FONT_FILES.title, 'woff2'), urlTtf: fontUrl(FONT_FILES.title, 'ttf') },
];

// Paleta comuna (negre, gris clar, blanc trencat, vermell sec només com a accent).
export const COLORS = { bone: '#e4e1d8', boneDim: '#9b9a94', ink: '#1d1b17', blood: '#7a2a22', night: '#050507', panel: '#0a0a0c', line: '#2a2a2e' };

// `font-display: block`: mentre la font carrega no es dibuixa cap text (així no es veu ni un instant una altra tipografia).
export function fontFaceCSS() {
  return FONT_FACES.map((f) => `@font-face { font-family: '${f.family}'; font-weight: ${f.weight}; font-style: ${f.style}; font-display: block; src: url('${f.url}') format('woff2'), url('${f.urlTtf}') format('truetype'); }`).join('\n')
    + `\nhtml, body, button, input, select, textarea { font-family: ${FONT_PIXEL}; font-synthesis: none; }`;
}

// Afegeix les regles al document (una sola vegada) i en demana la càrrega. Retorna una promesa que no falla mai.
export function installTheme(doc = document) {
  if (!doc.getElementById('fv-fonts')) {
    const style = doc.createElement('style'); style.id = 'fv-fonts'; style.textContent = fontFaceCSS(); doc.head.appendChild(style);
  }
  if (!doc.fonts || typeof doc.fonts.load !== 'function') return Promise.resolve();
  return Promise.all([
    doc.fonts.load(`400 ${PIXEL_GRID}px "${FONT_FAMILY}"`), doc.fonts.load(`700 ${PIXEL_GRID}px "${FONT_FAMILY}"`),
    doc.fonts.load(`400 100px "${TITLE_FAMILY}"`),
  ]).then(() => undefined, () => undefined);
}

// Número com a text (Fase K: la font nova té dígits reals; la funció es conserva perquè el zero continua escrivint-se «cap» en frases com «Cap clau»).
export const numeral = (n, zero = 'cap') => (n === 0 ? zero : String(n));

// Fletxa «→» DIBUIXADA amb elements (la font no té aquest caràcter): una línia i un cap de triangle, del color del text.
export function createArrow(doc = document, { width = 34, height = 14, opacity = 0.7 } = {}) {
  const a = doc.createElement('span'); a.setAttribute('aria-hidden', 'true'); a.className = 'fv-arrow';
  a.style.cssText = `display:inline-block;position:relative;flex:none;width:${width}px;height:${height}px;opacity:${opacity};`;
  const line = doc.createElement('span'); line.style.cssText = `position:absolute;left:0;top:${Math.round(height / 2) - 1}px;width:${width - 6}px;height:2px;background:currentColor;`;
  const head = doc.createElement('span'); head.style.cssText = `position:absolute;right:0;top:0;width:0;height:0;border-left:${Math.round(height * 0.7)}px solid currentColor;border-top:${height / 2}px solid transparent;border-bottom:${height / 2}px solid transparent;`;
  a.appendChild(line); a.appendChild(head); return a;
}
