// PROVES DE LA FASE P (àudio en fitxer + armari del susto):  node tools/test-fase-p.js
// Nota: no es pot sentir res ni veure res des d'aquí; es prova la lògica amb un AudioContext fals i una capa visual falsa.
import fs from 'node:fs';
import { createSamples, SAMPLE_FILES } from '../src/audio/samples.js';
import { createWardrobe, WARDROBE, TIMING, KNOCK_LEN } from '../src/player/wardrobe.js';
import { FOREST_RING } from '../src/world/forestRingData.js';
import { treeParams } from '../src/world/forestRing.js';
import { createAudioSystem, SAMPLE_FOR, SOUND_MAP } from '../src/audio/audioSystem.js';
import { pickTarget } from '../src/player/interactions.js';
import { FURNITURE } from '../src/world/layout.js';
import { wardrobeLayout, WARDROBE_VISUAL } from '../src/world/village.js';
let passed = 0; let failed = 0;
function test(n, f) { try { f(); passed++; console.log(`  ✓ ${n}`); } catch (e) { failed++; console.log(`  ✗ ${n}\n      ${e.message}`); } }
async function atest(n, f) { try { await f(); passed++; console.log(`  ✓ ${n}`); } catch (e) { failed++; console.log(`  ✗ ${n}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');

// --- AudioContext i motor falsos ---
function fakeEngine() {
  const log = []; const mkGain = () => ({ gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect() {} });
  const ctx = { currentTime: 0, decodeAudioData: (ab, ok) => { ok({ dur: ab.byteLength }); return Promise.resolve({ dur: ab.byteLength }); }, createGain: mkGain,
    createBufferSource: () => { const s = { buffer: null, loop: false, connect() {}, start() { log.push(['start', s.buffer && s.buffer.dur, s.loop]); }, stop() { log.push(['stop']); } }; return s; } };
  const buses = { sfx: {}, music: {}, reverb: {} }; const cbs = [];
  return { log, ctx, buses, onReady: (f) => { cbs.push(f); }, ready: () => cbs.forEach((f) => f()), getStep: () => 3, unlock: () => ctx, setRoom() {} };
}
const okFetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(10) });
const tick = () => new Promise((r) => setTimeout(r, 5));

console.log('A. Fitxers i càrrega');
test('A1 els 10 .mp3 existeixen a public/audio i SAMPLE_FILES els referencia', () => {
  for (const f of Object.values(SAMPLE_FILES)) expect(fs.existsSync(new URL(`../public/audio/${f}`, import.meta.url)), `falta public/audio/${f}`);
  expect(Object.keys(SAMPLE_FILES).length === 10, 'deu sons');
});
await atest('A2 abans de carregar play() retorna false; després de carregar sona; el bucle comença sol quan és llest', async () => {
  const e = fakeEngine(); const s = createSamples(e, { baseUrl: '/', fetchFn: okFetch });
  expect(s.play('calaix') === false, 'no carregat → false'); s.loop('criptaInterior', { fade: 3 }); expect(s.looping('criptaInterior'), 'demanat');
  e.ready(); await tick(); await tick();
  expect(s.has('calaix') && s.loaded === 10, `carregats ${s.loaded}`); expect(s.play('calaix') === true, 'sona');
  expect(e.log.some((l) => l[0] === 'start' && l[2] === true), 'bucle arrencat sol'); s.stop('criptaInterior', 1); expect(!s.looping('criptaInterior') && e.log.some((l) => l[0] === 'stop'), 'aturat');
});
await atest('A3 un fitxer que falla no trenca res (play false → reserva sintetitzada)', async () => {
  const e = fakeEngine(); const s = createSamples(e, { baseUrl: '/', fetchFn: async () => ({ ok: false }) }); e.ready(); await tick(); await tick();
  expect(s.failed === 10 && s.play('cofre') === false, 'tots fallen, sense excepcions');
});

console.log('B. Mapa de sons');
test('B1 SAMPLE_FOR apunta a fitxers existents i SOUND_MAP (síntesi) segueix intacte com a reserva', () => {
  for (const [k, v] of Object.entries(SAMPLE_FOR)) { expect(SAMPLE_FILES[v], `${k} → ${v}`); expect(SOUND_MAP[k], `${k} conserva la síntesi`); }
  expect(SAMPLE_FOR.drawerOpen === 'calaix' && SAMPLE_FOR.chestOpen === 'cofre' && SAMPLE_FOR.pickup === 'clau' && SAMPLE_FOR.gateOpen === 'portaCementiri' && SAMPLE_FOR.churchDoorOpen === 'porta' && SAMPLE_FOR.houseDoorOpen === 'porta', 'assignacions');
});
test('B2 el director fa servir el fitxer si és carregat i la síntesi si no; música de cripta i portada', () => {
  const calls = []; const samples = { play: (id) => { calls.push(['play', id]); return samples.ok; }, loop: (id) => calls.push(['loop', id]), stop: (id) => calls.push(['stop', id]), ok: true };
  const events = [{ name: 'drawerOpen' }]; const game = { houseDoors: {}, containers: {}, churchDoor: { isOpen: () => false }, inventory: { list: () => [] }, secretDoor: { state: 'closed', isInserted: () => false } };
  const eng = { ctx: { currentTime: 0 }, buses: { sfx: {}, music: {}, ambient: {}, reverb: {} }, getStep: () => 3, setRoom() {}, unlock() {}, suspend() {}, resume() {}, onReady() {}, now: () => 0 };
  const sys = createAudioSystem({ engine: eng, game, classifier: { classify: () => ({ zone: 'outdoor', surface: 'dirt' }) }, cryptSounds: { play: () => calls.push(['crypt']) }, samples });
  sys.watcher.poll = () => events.splice(0);
  sys.update(0.05, { x: 0, z: 0, feetY: 0, level: 0 }); expect(calls.some((c) => c[0] === 'play' && c[1] === 'calaix'), 'calaix.mp3');
  events.push({ name: 'drawerOpen' }); samples.ok = false; calls.length = 0; sys.update(0.05, { x: 0, z: 0, feetY: 0, level: 0 }); expect(calls[0][1] === 'calaix' && sys.log.some((l) => l.kind === 'sfx' && l.name === 'drawerOpen'), 'sense fitxer → síntesi');
  calls.length = 0; sys.update(0.05, { x: 0, z: 0, feetY: -3, level: -1 }); expect(calls.some((c) => c[0] === 'loop' && c[1] === 'criptaInterior'), 'música de cripta');
  sys.update(0.05, { x: 0, z: 0, feetY: 0, level: 0 }); expect(calls.some((c) => c[0] === 'stop' && c[1] === 'criptaInterior'), 'para en sortir');
  sys.onResume(); expect(calls.some((c) => c[0] === 'stop' && c[1] === 'portada'), 'la portada s\'acaba en començar el joc');
});

console.log('C. Armari del pis de dalt');
const fakeUi = () => { const l = []; return { l, scare: () => l.push('scare'), fadeOut: () => l.push('fade'), hide: () => l.push('hide') }; };
const upstairs = { x: 4.0, z: 12.5, level: 1 }; const downstairs = { x: 4.0, z: 12.5, level: 0 };
test('C1 la posició de l\'armari coincideix amb el moble C-U-WARD del layout (pis 1)', () => {
  const f = FURNITURE.find((q) => q.id === 'C-U-WARD'); expect(f && f.level === 1, 'existeix al nivell 1');
  const r = f.collision; expect(WARDROBE.x > r.xMin && WARDROBE.x < r.xMax && Math.abs(WARDROBE.z - r.zMin) < 0.3 && WARDROBE.z < r.zMin, 'davant la cara nord');
});
test('C2 els cops comencen en entrar a la casa i NO paren: armari1 una vegada i després armari2 en bucle; fora de la casa callen', () => {
  const plays = []; const w = createWardrobe({ samples: { play: (id, o) => { plays.push([id, o.vol]); return true; } }, ui: fakeUi(), rnd: () => 0.5 });
  for (let i = 0; i < 200; i++) w.update(0.1, { x: 0, z: 0, level: 0 }); expect(plays.length === 0, 'fora de la casa, res');
  for (let i = 0; i < 8; i++) w.update(0.1, downstairs); expect(plays.length === 1 && plays[0][0] === 'armari1', 'a la planta baixa comença aviat');
  expect(plays[0][1] < 1, 'apagat a baix');
  for (let i = 0; i < 600; i++) w.update(0.1, upstairs);   // 60 s a dalt
  const n2 = plays.filter((q) => q[0] === 'armari2').length; expect(n2 >= 15, `bucle continu: ${n2} cops en 60 s`); expect(plays.slice(1).every((q) => q[0] === 'armari2'), 'després només armari2'); expect(plays.at(-1)[1] === 1, 'fort a dalt');
  const gap = KNOCK_LEN.armari2 + TIMING.gapMin; expect(gap > 2.2, 'no se solapen');
});
test('C3 sense fitxer, els cops cauen a la síntesi (knock)', () => {
  const s = []; const w = createWardrobe({ samples: { play: () => false }, sfx: { play: (n) => { s.push(n); return true; } }, ui: fakeUi() }); for (let i = 0; i < 40; i++) w.update(0.1, upstairs); expect(s[0] === 'knock', 'knock');
});
test('C4 seqüència: portes (1,4 s) → espelma sola → s\'apaga → foscor → portes de cop + cop fort → tancat; sense bruixa ni ensurt; només un cop', () => {
  const ev = []; const view = { setCandle: (k) => ev.push(['candle', k > 0]) }; const plays = []; const sfxl = [];
  const w = createWardrobe({ samples: { play: (id) => { plays.push(id); return true; } }, sfx: { play: (n) => { sfxl.push(n); return true; } }, ui: view });
  const run = (sec) => { for (let i = 0; i < Math.round(sec * 20); i++) w.update(0.05, upstairs); };   // 20 passos/s
  expect(w.progress === 0 && w.open() && w.state === 'opening' && w.open() === false, 'obre una sola vegada');
  run(0.7); expect(w.progress > 0.45 && w.progress < 0.55, `portes a mig obrir ${w.progress}`); expect(ev.length === 0, 'espelma encara no');
  run(0.75); expect(w.state === 'candle' && w.progress === 1 && ev.some((q) => q[1] === true), 'portes obertes i espelma encesa');
  run(4.7); expect(w.state === 'candle' && ev.every((q) => q[1]), 'espelma encesa uns segons'); expect(sfxl.length === 0 && plays.length === 0, 'cap so mentre és encesa');
  run(0.3); expect(w.state === 'dark' && ev.at(-1)[1] === false && w.progress === 1, 'espelma apagada, portes encara obertes'); expect(sfxl.length === 0, 'encara cap cop');
  let n = 0; while (w.state === 'dark' && n++ < 100) w.update(0.05, upstairs);
  expect(w.state === 'slam' && sfxl.includes('slam') && plays.at(-1) === 'armari1', 'el cop fort sona quan es tanca'); expect(w.progress === 1, 'portes encara obertes en començar el cop');
  expect(!sfxl.includes('jumpScare') && !ev.some((q) => q[0] === 'witch'), 'cap ensurt ni bruixa');
  w.update(0.05, upstairs); expect(w.progress > 0 && w.progress < 0.8, `tancant de cop ${w.progress}`); run(0.2); expect(w.state === 'done' && w.progress === 0, 'tancat'); expect(w.target.enabled() === false && w.open() === false, 'només un cop');
});
test('C4b obertura progressiva però tancament sobtat (durades molt diferents)', () => {
  expect(TIMING.openSeconds >= 1 && TIMING.slamSeconds <= 0.25 && TIMING.openSeconds / TIMING.slamSeconds >= 6, `${TIMING.openSeconds} s obrir, ${TIMING.slamSeconds} s tancar`);
  expect(TIMING.candleSeconds >= 3 && TIMING.candleSeconds <= 8, 'espelma uns segons');
});
test('C4c un recurs que falla no bloqueja la seqüència (sons que llancen errors, ui que llança errors, res injectat)', () => {
  const boom = () => { throw new Error('x'); }; const w = createWardrobe({ samples: { play: boom }, sfx: { play: boom }, ui: { setCandle: boom } }); w.open();
  for (let i = 0; i < 20 * 14; i++) w.update(0.05, upstairs); expect(w.state === 'done' && w.progress === 0, `acabada: ${w.state}`);
  const w2 = createWardrobe({}); w2.open(); for (let i = 0; i < 20 * 14; i++) w2.update(0.05, upstairs); expect(w2.state === 'done', 'sense res injectat');
});
test('C5 la pausa (dt 0) congela la seqüència; abort() apaga l\'espelma, tanca l\'armari i no es repeteix', () => {
  const ev = []; const w = createWardrobe({ ui: { setCandle: (k) => ev.push(k) } }); w.open(); for (let i = 0; i < 100; i++) w.update(0, upstairs); expect(w.state === 'opening' && w.progress === 0, 'congelat');
  for (let i = 0; i < 40; i++) w.update(0.1, upstairs); expect(w.state === 'candle', 'espelma'); w.abort(); expect(w.state === 'done' && w.progress === 0 && ev.at(-1) === 0, 'abort'); expect(w.open() === false, 'no es repeteix');
});
test('C6 l\'objectiu s\'activa amb E davant l\'armari al pis 1, i no a baix, lluny o d\'esquena', () => {
  const w = createWardrobe({ ui: fakeUi() }); const view = { level: 1, feetY: 2.75, occluders: [] };
  expect(pickTarget([w.target], 4.86, 13.0, 0, 1, view) === w.target, 'davant, mirant al sud (+z)');
  expect(pickTarget([w.target], 4.86, 13.0, 0, -1, view) === null, 'd\'esquena');
  expect(pickTarget([w.target], 4.86, 11.0, 0, 1, view) === null, 'lluny');
  expect(pickTarget([w.target], 4.86, 13.0, 0, 1, { level: 0, feetY: 0, occluders: [] }) === null, 'planta baixa');
});
test('C8 geometria: portes giratòries DINÀMIQUES (matrius no congelades), interior negre sense llum, espelma sola; res de bruixa', () => {
  const V = read('../src/world/village.js'); const b = V.slice(V.indexOf('function buildWardrobeDoors'), V.indexOf('// Espelma de paret'));
  expect(/leaf\.userData\.dynamic = true/.test(b), 'les portes són dinàmiques: sense això el món congelat no les mou (causa de l\'error de portes que no s\'obrien)');
  expect(/flame\.userData\.dynamic = true/.test(b) && /halo\.userData\.dynamic = true/.test(b) && /pool\.userData\.dynamic = true/.test(b), 'flama, halo i taca de llum (escala/opacitat) també');
  expect(/o\.matrixAutoUpdate = !!o\.userData\.dynamic/.test(V), 'el mecanisme de congelació existeix i respecta userData.dynamic');
  expect(/side: THREE\.BackSide/.test(b) && /color: 0x000000/.test(b), 'cavitat negra'); expect(!/PointLight|SpotLight/.test(b), 'sense llums dinàmiques');
  expect(!/shelf|witch|Witch|bruixa/i.test(b) && !/witchFace|bruixa/.test(V), 'sense balda, bruixa ni imatge'); expect(!/\.cavity.*setRGB|cavMat/.test(b), 'el fons de l\'armari no s\'il·lumina: sempre negre');
  expect(/leaf\.rotation\.y = sign \* a/.test(b) && /wardrobe: wardrobeDoors \|\| \{ setOpen\(\) \{\}, setCandle\(\) \{\} \}/.test(V), 'handle complet i amb reserva');
  expect(/if \(item\.id === WARDROBE_ID\)/.test(V), 'només aquest armari');
  const shell = V.slice(V.indexOf('if (item.id === WARDROBE_ID) {'), V.indexOf("b.box('wood', { xMin, xMax, yMin: 0.08, yMax: h - 0.08, zMin, zMax }, WOOD_D);"));
  expect(!/plafó|zMax: zMax \+ 0\.0[2-6]/.test(shell.replace(/zMax: zMax \+ 0\.04 \}, WOOD_L/, '')), 'el cos vell no té portes ni plafons que tapin les noves');
});
test('C9 posicions: espelma sola DINS l\'armari, a terra, al centre; frontisses i gir correctes', () => {
  const f = FURNITURE.find((q) => q.id === 'C-U-WARD'); const fp = f.visual.footprint; const h = f.visual.height; const y = 2.75; const L = wardrobeLayout(fp, h, y); const C = L.candle;
  expect(C.x > L.inner.xMin + 0.1 && C.x < L.inner.xMax - 0.1 && Math.abs(C.x - (fp.xMin + fp.xMax) / 2) < 1e-9, 'al centre en amplada');
  expect(C.z > L.inner.zMin + 0.1 && C.z < L.inner.zMax - 0.1, 'dins en profunditat, ni davant de les portes ni enganxada al fons');
  expect(Math.abs(C.base - L.inner.yMin) < 1e-9 && C.flameY < L.inner.yMax, 'recolzada al terra de l\'armari, no flotant'); expect(C.flameY - C.base < 0.3, 'espelma petita');
  expect(L.hingeY === y + 0.14 && L.zFront === fp.zMin, 'pivots a la cara nord, a l\'alçada del pis superior');
  const swing = (sign, x) => { const a = sign * WARDROBE_VISUAL.openAngle; return -x * Math.sin(a); };   // z' d'un punt a distància x de la frontissa (three: z′ = −x·sinθ)
  expect(swing(1, L.leafW) < -0.3 && swing(-1, -L.leafW) < -0.3, 'les dues portes giren cap a −z (cap al jugador), no cap a dins de l\'armari');
  expect(Math.abs(L.leafW * 2 + 0.01 - L.innerW) < 1e-9, 'les dues portes tapen l\'obertura');
});
test('C10 el so «puum»: el cop fort és a SFX (síntesi) i el motor el coneix; el jumpScare ja no existeix', () => {
  const S = read('../src/audio/sfxSounds.js'); expect(/slam\(d, t, v, r\)/.test(S) && /knock\(d, t, v, r\)/.test(S) && !/jumpScare/.test(S), 'slam sí, jumpScare no');
});

console.log('B2. Portada i bosc');
test('B3 a la portada no sona l\'ambient del poble (només la música) i en començar el joc sí', () => {
  const zones = []; const amb = { setZone: (z) => zones.push(z), update() {} };
  const samples = { play: () => false, loop() {}, stop() {} };
  const eng = { ctx: { currentTime: 0 }, buses: { sfx: {}, music: {}, ambient: {}, reverb: {} }, getStep: () => 3, setRoom() {}, unlock() {}, suspend() {}, resume() {}, onReady() {}, now: () => 0 };
  const sys = createAudioSystem({ engine: eng, game: { houseDoors: {}, containers: {}, churchDoor: { isOpen: () => false }, inventory: { list: () => [] }, secretDoor: { state: 'closed', isInserted: () => false } }, classifier: { classify: () => ({ zone: 'outdoor', surface: 'dirt' }) }, cryptSounds: { play() {} }, samples });
  const real = sys.ambience; const origSet = real.setZone; real.setZone = (z, f) => { zones.push(z); return origSet.call(real, z, f); };
  sys.update(0.05, { x: 0, z: 0, feetY: 0, level: 0 }); expect(zones.length === 0, 'portada: l\'ambient no s\'activa');
  sys.onResume(); sys.update(0.05, { x: 0, z: 0, feetY: 0, level: 0 }); expect(zones.length === 1, 'joc: ambient activat');
});
test('B4 cap arbre del bosc dins el pou de l\'escala de la cripta (x −1,3→1,3, z −27,1→−21)', () => {
  for (const [x, z, k, v] of FOREST_RING.trees) { const cr = treeParams(k, v).crownR; const dx = Math.max(-1.3 - x, 0, x - 1.3); const dz = Math.max(-27.1 - z, 0, z + 21); expect(Math.hypot(dx, dz) >= cr + 0.6 - 1e-6, `arbre ${x},${z} massa a prop del pou`); }
  expect(FOREST_RING.count === FOREST_RING.trees.length, 'comptador');
});

console.log('D. Integració i seguretat');
const M = read('../src/main.js');
test('D1 main.js ≤ 998 línies, crea samples/wardrobe, afegeix l\'objectiu i actualitza cada fotograma', () => {
  expect(M.split('\n').length - 1 <= 998, 'línies'); expect(/createWardrobe\(\{ samples, sfx: audio\.sfx, ui: village\.wardrobe \}\)/.test(M) && /gameplay\.targets\.push\(wardrobe\.target\)/.test(M) && /wardrobe\.update\(gdt/.test(M) && /village\.wardrobe\.setOpen\(wardrobe\.progress\)/.test(M) && /wardrobe\.abort\(\)/.test(M) && /samples, game: gameplay/.test(M), 'connexions');
});
test('D2 el desat no canvia (puzzle.js/saveGame no coneixen l\'armari) i no hi ha llums noves', () => {
  expect(!/wardrobe/i.test(read('../src/player/puzzle.js')), 'puzzle.js intacte respecte l\'armari'); expect(!/PointLight|SpotLight/.test(read('../src/player/wardrobe.js')), 'sense llums');
});
console.log(failed ? `\n✘ ${passed} correctes, ${failed} fallides` : `\nOK — ${passed} proves correctes, 0 errors`); process.exit(failed ? 1 : 0);
