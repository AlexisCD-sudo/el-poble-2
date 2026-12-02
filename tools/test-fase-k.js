// =====================================================================
// PROVES DE LA FASE K: direcció artística PS2 + portada + tipografies + menú de pausa
//   node tools/test-fase-k.js
// Prova dades, lògica pura (refinament de textures, selecció de la portada) i el codi font. NO prova l'aspecte en pantalla ni el rendiment:
// això es mira al navegador (npm run dev; ?art=legacy per comparar amb l'aspecte anterior).
// =====================================================================
import fs from 'node:fs';
import { LEGACY_WORLD, ART_WORLD, REFINE, FONT_FILES, artEnabled, worldPlan, lightScale } from '../src/world/artDirection.js';
import { refineTexture, upscaleWrap } from '../src/world/textureRefine.js';
import { FONT_PIXEL, FONT_TITLE, FONT_FACES, TEXT_MIN, PIXEL_GRID, fontFaceCSS, FONT_FAMILY, TITLE_FAMILY } from '../src/ui/theme.js';
import { MENU_ITEMS, CONTROLS, GAME_SUBTITLE, nextEnabled } from '../src/ui/titleScreen.js';
import { TABS } from '../src/ui/pauseMenu.js';

let passed = 0; let failed = 0;
function test(name, fn) { try { fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { failed++; console.log(`  ✗ ${name}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

console.log('A. Direcció artística i interruptor');
test('A1 els valors LEGACY són els d\'abans de la Fase K (1,5 / 1,2 / boira 8–60)', () => {
  expect(LEGACY_WORLD.hemi.intensity === 1.5 && LEGACY_WORLD.moon.intensity === 1.2 && LEGACY_WORLD.fog.near === 8 && LEGACY_WORLD.fog.far === 60, JSON.stringify(LEGACY_WORLD));
  expect(LEGACY_WORLD.hemi.sky === 0x9aafd0 && LEGACY_WORLD.hemi.ground === 0x303040 && LEGACY_WORLD.moon.color === 0xb5c9ff, 'colors');
});
test('A2 la direcció nova és més fosca i amb boira més propera, però no deixa el món negre', () => {
  expect(ART_WORLD.hemi.intensity < 1.5 && ART_WORLD.moon.intensity < 1.2, 'llums més baixes');
  expect(ART_WORLD.hemi.intensity >= 0.6 && ART_WORLD.moon.intensity >= 0.5, 'no massa baixes (cal poder orientar-se)');
  expect(ART_WORLD.fog.far > ART_WORLD.fog.near + 20 && ART_WORLD.fog.far <= 60, 'boira');
  expect(ART_WORLD.vignette > 0 && ART_WORLD.vignette <= 0.3, 'vinyeta lleu');
});
test('A3 interruptor: ?art=legacy desactiva la direcció nova; la resta d\'adreces, no', () => {
  expect(artEnabled({ search: '' }) === true && artEnabled({ search: '?foo=1' }) === true, 'normal');
  expect(artEnabled({ search: '?art=legacy' }) === false && artEnabled({ search: '?x=1&art=legacy' }) === false && artEnabled({ search: '?art=legacy&x=1' }) === false, 'legacy');
  expect(worldPlan(false) === LEGACY_WORLD && worldPlan(true) === ART_WORLD, 'pla');
  const l = lightScale(LEGACY_WORLD); expect(l.hemi === 1 && l.moon === 1, 'factor 1 amb legacy');
  const n = lightScale(ART_WORLD); expect(n.hemi < 1 && n.moon < 1 && n.hemi > 0.4, 'factor <1');
});
test('A4 només es refinen textures sense transparència (pedra, façana [Fase M.1], teulada, fusta, empedrat, terra)', () => {
  expect(Object.keys(REFINE).sort().join() === 'cobble,dirt,facade,roof,stone,stoneWorn,wood', Object.keys(REFINE).join());
  for (const k in REFINE) expect(REFINE[k].up >= 1 && REFINE[k].up <= 2, `${k}: ampliació`);
});

console.log('B. Refinament de textures (lògica pura)');
function sample(w, h, seed = 3) { let a = seed; const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { a = (a * 1103515245 + 12345) & 0x7fffffff; const v = 90 + (a % 60); d[i * 4] = v; d[i * 4 + 1] = v - 10; d[i * 4 + 2] = v - 20; d[i * 4 + 3] = 255; } return d; }
test('B1 l\'ampliació ×2 dona mida doble i conserva l\'alfa', () => {
  const s = sample(8, 8); s[3] = 0; const r = upscaleWrap(s, 8, 8, 2); expect(r.w === 16 && r.h === 16 && r.data.length === 16 * 16 * 4, 'mida');
  expect(r.data[3 + 4 * 16 * 0] <= 255, 'alfa'); let opaque = 0; for (let i = 3; i < r.data.length; i += 4) if (r.data[i] === 255) opaque++; expect(opaque >= 16 * 16 - 16, `majoria opaca: ${opaque}`);   // la interpolació suavitza l'alfa només al voltant del píxel transparent
});
test('B2 el refinament és determinista i no genera valors fora de rang', () => {
  const s = sample(16, 16); const a = refineTexture(s, 16, 16, REFINE.stone); const b = refineTexture(s, 16, 16, REFINE.stone);
  expect(a.data.every((v, i) => v === b.data[i]), 'determinista'); expect(a.w === 16 * REFINE.stone.up && a.h === 16 * REFINE.stone.up, 'mida'); expect(a.data.every((v) => v >= 0 && v <= 255), 'rang');   // Fase M: la pedra ja no s'amplia (up: 1); la mida és 16 × up
});
test('B3 no canvia l\'alfa ni el to mitjà més d\'un 30 % (no apaga ni il·lumina la textura)', () => {
  for (const k of Object.keys(REFINE)) {
    const s = sample(32, 32, 11); const r = refineTexture(s, 32, 32, REFINE[k]); let m0 = 0; let m1 = 0; let aOk = true;
    for (let i = 0; i < 32 * 32; i++) m0 += s[i * 4] + s[i * 4 + 1] + s[i * 4 + 2]; m0 /= 32 * 32 * 3;
    for (let i = 0; i < r.w * r.h; i++) { m1 += r.data[i * 4] + r.data[i * 4 + 1] + r.data[i * 4 + 2]; if (r.data[i * 4 + 3] !== 255) aOk = false; } m1 /= r.w * r.h * 3;
    expect(aOk, `${k}: alfa`); expect(m1 > m0 * 0.7 && m1 <= m0 * 1.05, `${k}: to mitjà ${m0.toFixed(1)} → ${m1.toFixed(1)}`);
  }
});
test('B4 sense costures: el salt entre l\'últim i el primer píxel no és més gran que el salt interior típic', () => {
  const w = 64; const s = sample(w, w, 5); const r = refineTexture(s, w, w, REFINE.cobble); const W = r.w;
  const lum = (x, y) => r.data[(y * W + x) * 4] + r.data[(y * W + x) * 4 + 1] + r.data[(y * W + x) * 4 + 2];
  let inner = 0; let seam = 0; for (let y = 0; y < W; y++) { for (let x = 0; x < W - 1; x++) inner += Math.abs(lum(x, y) - lum(x + 1, y)); seam += Math.abs(lum(W - 1, y) - lum(0, y)); }
  inner /= W * (W - 1); seam /= W; expect(seam < inner * 1.5 + 6, `costura ${seam.toFixed(1)} vs interior ${inner.toFixed(1)}`);
});

console.log('C. Tipografies');
test('C1 dues famílies: Pixelify Sans (interior) i Anton (portada), amb reserva i sense serveis externs', () => {
  expect(FONT_FAMILY === 'Pixelify Sans' && TITLE_FAMILY === 'Anton', 'famílies'); expect(/Pixelify Sans'.*monospace/.test(FONT_PIXEL) && /Anton'.*sans-serif/.test(FONT_TITLE), 'piles');
  const css = fontFaceCSS(); expect(/@font-face/.test(css) && /Anton/.test(css) && /Pixelify Sans/.test(css), 'font-face'); expect(!/https?:\/\//.test(css) && !/googleapis|gstatic/.test(css), 'cap servei extern');
  expect(FONT_FACES.length === 2 && FONT_FACES.every((f) => /fonts\/.+\.woff2$/.test(f.url) && /\.ttf$/.test(f.urlTtf)), 'fitxers');
  expect(/font-synthesis: none/.test(css), 'sense negreta falsa');
});
test('C2 les mides de la interfície no són petites (mínim 22 px) i la base és 28 px', () => { expect(TEXT_MIN >= 22 && PIXEL_GRID >= 28, `${TEXT_MIN}/${PIXEL_GRID}`); });
test('C3 cap text del joc fa servir Pixel Monastery Script a la interfície (només worldText.js en conserva els mapes de bits)', () => {
  for (const f of ['../src/main.js', '../src/ui/theme.js', '../src/ui/titleScreen.js', '../src/ui/pauseMenu.js', '../src/ui/noteView.js', '../src/ui/mapView.js']) expect(!/font-family:[^;]*Pixel Monastery/.test(strip(read(f))), f);
});
test('C4 hi ha instruccions per posar els fitxers de font i s\'ha actualitzat la llicència', () => {
  expect(fs.existsSync(new URL('../public/fonts/LLEGEIX-ME.txt', import.meta.url)), 'LLEGEIX-ME'); const t = read('../src/assets/fonts/LLICENCIES.md'); expect(/Fase K/.test(t) && /Anton/.test(t) && /Pixelify/.test(t) && /NO s'ha verificat/.test(t), 'llicències');
});

console.log('D. Portada');
test('D1 tres opcions (Nova partida, Continuar, Controls), sense subtítol', () => {
  expect(MENU_ITEMS.map((m) => m[1]).join() === 'Nova partida,Continuar,Controls', MENU_ITEMS.join()); expect(GAME_SUBTITLE === '', 'subtítol');
  const t = strip(read('../src/ui/titleScreen.js')); expect(!/el-poble-title|<img|createElement\('img'\)/.test(t), 'sense imatges'); expect(/FONT_TITLE/.test(t) && /EL POBLE/.test(t), 'títol amb Anton');
  expect(/background: #000/.test(t), 'fons negre');
});
test('D2 la selecció del teclat salta les opcions desactivades (Continuar sense partida)', () => {
  const items = [{ id: 'new' }, { id: 'continue', disabled: true }, { id: 'controls' }];
  expect(nextEnabled(items, 0, 1) === 2 && nextEnabled(items, 2, 1) === 0 && nextEnabled(items, 0, -1) === 2 && nextEnabled(items, 2, -1) === 0, 'salt');
  expect(nextEnabled([{ id: 'a', disabled: true }], 0, 1) === 0, 'tot desactivat');
});
test('D3 els controls inclouen moviment, ratolí, E, lloses i Esc', () => {
  const t = CONTROLS.map((c) => c.join(' ')).join(' '); expect(/W A S D/.test(t) && /Ratol/.test(t) && /\bE\b/.test(t) && /Esc/.test(t) && /Lloses/.test(t), t);
});
test('D4 main.js: cada opció demana el pointer lock des del seu propi clic/tecla; Continuar carrega via doLoad i només entra si ha anat bé', () => {
  const m = strip(read('../src/main.js'));
  expect(/createTitleScreen\(document\.body, \{/.test(m) && /onNew: \(\) => \{ audioEngine\.unlock\(\); requestLock\(\); \}/.test(m), 'onNew');
  expect(/onContinue: \(\) => \{ audioEngine\.unlock\(\); const r = doLoad\(\); if \(r\.ok\) requestLock\(\); return r; \}/.test(m), 'onContinue');
  expect(!/overlay\.addEventListener\('click'/.test(m), 'ja no hi ha clic genèric');
  const hs = m.match(/hasSave: \(\) => \{[^\n]*\}/)[0]; expect(!/\bstorage\b/.test(hs.replace(/window\.localStorage/g, '')), 'hasSave no usa `storage` (es declara més avall: TDZ)');
});

console.log('E. Menú de pausa');
test('E1 Controls és una pestanya del menú, i les anteriors hi continuen (cap funcionalitat eliminada)', () => {
  expect(TABS.map((t) => t[1]).join() === 'Inventari,Documents,Mapa,Controls,Guardar,Carregar', TABS.map((t) => t[1]).join());
  const p = read('../src/ui/pauseMenu.js');
  for (const f of ['renderInventory', 'renderDocuments', 'renderMap', 'renderControls', 'renderSave', 'renderLoad', 'renderSound']) expect(new RegExp(`function ${f}\\(`).test(p), f);
  expect(/actions\.save\(\)/.test(p) && /actions\.load\(\)/.test(p) && /actions\.resume\(\)/.test(p) && /'Tornar al joc'/.test(p), 'accions');
  expect(/\['so', 'So'\]/.test(p), 'pestanya So');
});
test('E2 estètica fosca: sense fusta/pergamí al menú i la selecció activa té marca clara', () => {
  const p = strip(read('../src/ui/pauseMenu.js')); expect(!/#d3c49e|#2a1f16|#c3b189|border: 7px/.test(p), 'restes del pergamí'); expect(/\.fv-btn\.fv-active \{[^\n]*border-left-color/.test(p), 'actiu');
  expect(/background: \$\{COLORS\.panel\}/.test(p), 'fons fosc');
});
test('E3 la pantalla de controls usa la MATEIXA llista que la portada', () => { expect(/import \{ CONTROLS \} from '\.\/titleScreen\.js'/.test(read('../src/ui/pauseMenu.js')), 'import'); });

console.log('F. Restriccions');
test('F1 main.js: llum i boira només canvien de valor (cap lògica nova de joc) i la cripta respecta el factor', () => {
  const m = strip(read('../src/main.js'));
  expect(/new THREE\.Fog\(SKY_HORIZON, ART\.fog\.near, ART\.fog\.far\)/.test(m) && /new THREE\.HemisphereLight\(ART\.hemi\.sky, ART\.hemi\.ground, ART\.hemi\.intensity\)/.test(m), 'valors');
  expect(/view\.hemi \* \(1 \+ \(ART_SCALE\.hemi - 1\) \* \(1 - view\.fogT\)\)/.test(m), 'factor a cryptFrame');
  expect((m.match(/new THREE\.PointLight/g) || []).length === 0, 'cap llum puntual nova a main.js');
});
test('F2 village.js: cap PointLight nou (n\'hi havia 6 abans de la Fase K) i el refinament només s\'aplica amb la direcció nova', () => {
  const v = strip(read('../src/world/village.js')); expect((v.match(/new THREE\.PointLight/g) || []).length === 6, `PointLights: ${(v.match(/new THREE\.PointLight/g) || []).length}`);
  expect(/MATERIALS_V2_ENABLED/.test(v) && /refineKey && MATERIALS_V2_ENABLED \? REFINE\[refineKey\]/.test(v), 'materials originals per defecte i refinament opcional');
});
test('F3 layout.js i els fitxers de dades de fases anteriors no s\'han tocat', () => {
  expect(!/artDirection|Fase K/.test(read('../src/world/layout.js')), 'layout.js');
  for (const f of ['belfryData', 'mausoleumData', 'narrativeDocs', 'lightPoints', 'chestLid']) expect(!/Fase K/.test(read(`../src/world/${f}.js`)), f);
});
console.log(`\n${failed ? 'ERRORS' : 'OK'} — ${passed} proves correctes, ${failed} errors`);
process.exit(failed ? 1 : 0);
