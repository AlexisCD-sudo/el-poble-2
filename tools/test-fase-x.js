// PROVES DE LA FASE X (sons de l'escala i la galleda, foc, controls tàctils, interfície adaptable):  node tools/test-fase-x.js
// Nota: no es pot veure, sentir ni tocar res des d'aquí (i `three` d'aquest entorn és un stub). Es prova la lògica, el cablejat i el que no s'ha de tocar.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createCryptSounds } from '../src/audio/cryptSounds.js';
import { SAMPLE_FILES } from '../src/audio/samples.js';
import { joyDirs, createTouchCore, buttonsFor, isTouchDevice, TOUCH } from '../src/input/touchControls.js';
import { RESPONSIVE_CSS, BREAKPOINTS, UI_MIN_PX } from '../src/ui/responsiveUI.js';
let passed = 0; let failed = 0;
function test(n, f) { try { f(); passed++; console.log(`  ✓ ${n}`); } catch (e) { failed++; console.log(`  ✗ ${n}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(new URL(p, import.meta.url))).digest('hex').slice(0, 16);

console.log('FASE X');
test('sons nous: rung (copets), ropeSlide i splash existeixen i sonen sense errors; SAMPLE_FILES continua amb 10', () => {
  const s = createCryptSounds(null); for (const n of ['rung', 'ropeSlide', 'splash', 'rope', 'drip']) expect(s.names().includes(n), n);
  for (const n of ['rung', 'ropeSlide', 'splash']) s.play(n, 1); expect(Object.keys(SAMPLE_FILES).length === 10 || SAMPLE_FILES.length === 10, 'SAMPLE_FILES');
});
test('el rung ja no té cap to net (tot soroll filtrat + cos greu curt): sense triangle ni to > 400 Hz', () => {
  const c = read('../src/audio/cryptSounds.js'); const m = /rung\(t\) \{[\s\S]*?\n    \},/.exec(c); expect(m, 'rung'); expect(!/triangle/.test(m[0]) && !/tone\((f|\d{4})/.test(m[0]), 'to tonal');
});
test('el pou fa servir ropeSlide i splash (i ja no rope/drip sintètics)', () => {
  const g = read('../src/player/gardenPuzzle.js'); expect(/snd\('ropeSlide', 1\)/.test(g) && /snd\('splash', 1\)/.test(g) && !/snd\('drip'/.test(g), 'gardenPuzzle');
});
test('joystick: zona morta, vuit direccions i límits', () => {
  expect(JSON.stringify(joyDirs(0, 0)) === JSON.stringify({ forward: false, back: false, left: false, right: false }), 'centre');
  expect(joyDirs(0, -50).forward && !joyDirs(0, -50).left, 'endavant'); expect(joyDirs(50, 50).back && joyDirs(50, 50).right, 'diagonal'); expect(joyDirs(-999, 0).left, 'límit');
});
test('nucli tàctil: joc → tecles WASD, mirar, alliberament en canviar de mode', () => {
  const ev = []; let lk = 0; const h = { key: (c, d) => ev.push(c + (d ? '+' : '-')), look: (dx, dy) => { lk += Math.abs(dx) + Math.abs(dy); }, pointerDown() {}, pointerMove() {}, pointerUp() {}, tap() {}, now: () => 0 };
  const t = createTouchCore(h); t.start(1, 100, 300, 800); expect(t.joystick === null, 'en mode off no fa res'); t.setMode('play');
  t.start(1, 100, 300, 800); t.move(1, 100, 240); expect(t.held.forward, 'endavant'); t.move(1, 160, 240); expect(t.held.right, 'dreta');
  t.start(2, 600, 200, 800); t.move(2, 640, 210); expect(lk > 0, 'mirar'); t.setMode('off'); expect(!t.held.forward && !t.held.right && ev.includes('KeyW-') && ev.includes('KeyD-'), 'allibera tecles: ' + ev.join());
});
test('nucli tàctil: tocar al pentàgon = clic; arrossegar no; tauler de lloses: down/move/up', () => {
  let taps = 0; const sl = []; let T = 0; const h = { key() {}, look() {}, pointerDown: (x, y) => sl.push('d'), pointerMove: () => sl.push('m'), pointerUp: () => sl.push('u'), tap: () => { taps++; }, now: () => T };
  const t = createTouchCore(h); t.setMode('pent'); t.start(1, 300, 300, 800); T = 100; t.end(1); expect(taps === 1, 'tap');
  t.start(2, 300, 300, 800); t.move(2, 360, 340); T = 200; t.end(2); expect(taps === 1, 'arrossegar no és tap');
  t.setMode('slab'); t.start(3, 10, 10, 800); t.move(3, 20, 20); t.end(3); expect(sl.join('') === 'dmu', sl.join(''));
  t.start(4, 10, 10, 800); t.setMode('play'); expect(sl.join('') === 'dmudu', 'cancel·la l\'arrossegament: ' + sl.join());
});
test('botons per mode: joc = E; pentàgon = 1-4, fletxes, OK, R, E; teclat numèric = 0-9, esborrar, OK, E; cap en pausa', () => {
  const codes = (m) => buttonsFor(m).map((b) => b.code);
  expect(codes('play').join() === 'KeyE' && codes('off').length === 0, 'play/off');
  expect(['Digit1', 'Digit4', 'ArrowLeft', 'ArrowRight', 'Enter', 'KeyR', 'KeyE'].every((c) => codes('pent').includes(c)), 'pent');
  expect(['Digit0', 'Digit9', 'Backspace', 'Enter', 'KeyE'].every((c) => codes('num').includes(c)), 'num');
});
test('detecció tàctil: només si el dispositiu té punter gruixut i cap de fi', () => {
  const win = (c, f) => ({ matchMedia: (q) => ({ matches: q.includes('coarse') ? c : f }) });
  expect(isTouchDevice(win(true, false)) && !isTouchDevice(win(true, true)) && !isTouchDevice(win(false, true)) && !isTouchDevice(null), 'detecció');
});
test('interfície adaptable (Fase Y: menú minimalista i més petit, textos més petits al mòbil): media queries, pantalla completa en mòbil i cap mida de lletra < UI_MIN_PX', () => {
  const css = RESPONSIVE_CSS; expect(/max-width: 760px/.test(css) && /max-height: 520px/.test(css) && /\.fv-hud \{ zoom: 0\.7; \}/.test(css) && !/zoom: 1\.35/.test(css) && /pointer: coarse/.test(css) && /100dvh/.test(css) && /safe-area/.test(css), 'css');
  for (const m of css.matchAll(/font-size:\s*(\d+)px/g)) expect(Number(m[1]) >= UI_MIN_PX && UI_MIN_PX >= 13, 'font petita ' + m[0]); expect(BREAKPOINTS.narrow === 760, 'bp');   // Fase Y: l'usuari demana un menú i uns textos de mòbil més petits (el mínim de 22 px de la Fase K ja no s'aplica a aquesta fulla)
});
test('index.html té viewport per a mòbil; touchControls i responsiveUI sense lletra que no sigui la del joc (touchControls ≥ 22 px)', () => {
  expect(/name="viewport"/.test(read('../index.html')), 'viewport'); const t = read('../src/input/touchControls.js'); expect(/FONT_PIXEL/.test(t) && !/serif|monospace|bold|italic/.test(t.replace(/FONT_PIXEL/g, '')), 'font');
  for (const m of t.matchAll(/font-size:\s*(\d+)px/g)) expect(Number(m[1]) >= 22, 'font petita');
});
test('main.js: els controls tàctils només es munten en mode tàctil; teclat/ratolí/comandament segueixen igual', () => {
  const m = read('../src/main.js');
  expect(/const touchUI = touchMode \? createTouchControls\(/.test(m) && /touchUI\.update\(\)/.test(m) && /installResponsiveUI\(document\)/.test(m), 'cablejat');
  expect(/document\.addEventListener\('mousemove'[\s\S]{0,200}document\.pointerLockElement !== renderer\.domElement\) return/.test(m), 'ratolí intacte');
  expect(/function requestLock\(\) \{\s*if \(touchMode\)[\s\S]{0,700}renderer\.domElement\.requestPointerLock\(\)/.test(m), 'requestLock');
});
test('fitxers protegits sense canvis (hash)', () => {
  const H = { 'src/world/layout.js': '2f405f53a39d43ec', 'src/world/narrativeDocs.js': 'b34da576f00cfbf2', 'src/player/documents.js': '61ec408ec513ee4a', 'src/player/doors.js': '4676cf831d67da45', 'src/player/houseDoors.js': '9b072ca67d65ff3c', 'src/ui/theme.js': '5ff8b950c29d0fd4', 'src/ui/titleScreen.js': '27a7f32f24d0f9c1', 'src/ui/pauseMenu.js': '3fb05d1df09f7596', 'src/ui/noteView.js': 'df771830fe9010ce', 'src/ui/menuModel.js': 'b02419f628512c5b' };
  for (const [f, h] of Object.entries(H)) expect(sha('../' + f) === h, f);
});
test('foc: llengües amb textura de flama, guspires i brasa; PointLight i nombre de llums iguals (cap llum nova)', () => {
  const g = read('../src/world/garden.js'); expect(/flameTex/.test(g) && /Campfire-ember/.test(g) && /Campfire-glow/.test(g) && /Campfire-tongue/.test(g), 'foc');
  expect((g.match(/new THREE\.PointLight\(/g) || []).length === 2, 'PointLights');
});
console.log(`\nFase X: ${passed} correctes, ${failed} fallides`); process.exit(failed ? 1 : 0);
