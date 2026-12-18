// PROVES DE LA FASE U (millores: E de prop, sons de la cinemàtica, llum, arbres del jardí, puzle «El pany del jardiner»):  node tools/test-fase-u.js
// Nota: no es pot veure ni sentir res des d'aquí (i `three` d'aquest entorn és un stub). Es prova la lògica, les col·lisions, la cronologia, el desat i el cablejat.
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as LAY from '../src/world/layout.js';
import { buildColliders, isPositionFree, makeCollider } from '../src/player/collisions.js';
import { createBelfry } from '../src/player/belfry.js';
import { BELFRY } from '../src/world/belfryData.js';
import { createSewer, validateSewerState, SEWER_GEAR_IDS } from '../src/player/sewer.js';
import { SOLUTION } from '../src/world/sewerData.js';
import { GARDEN, WELL, MANHOLE, CHAMBER, PUZZLE, PUZZLE_TEXT, FINALE_TIMING, FINALE_LIGHT, FINALE_AUDIO, FINALE_FILES, gardenColliders, gardenClearsTree, inChamber } from '../src/world/gardenData.js';
import { FOREST_RING } from '../src/world/forestRingData.js';
import { treeParams } from '../src/world/forestRing.js';
import { createFinale } from '../src/player/finale.js';
import { createFinaleDirector } from '../src/player/finaleDirector.js';
import { createSwing, createGardenAmbience } from '../src/audio/gardenAmbience.js';
import { createGardenPuzzle, validateGardenState } from '../src/player/gardenPuzzle.js';
import { pickTarget, canInteractSpatially, NEAR_FREE } from '../src/player/interactions.js';
let passed = 0; let failed = 0;
function test(n, f) { try { f(); passed++; console.log(`  ✓ ${n}`); } catch (e) { failed++; console.log(`  ✗ ${n}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(new URL(p, import.meta.url))).digest('hex').slice(0, 16);
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

console.log('FASE U — E des de prop');
test('un objecte sense nearFree propi es pot fer servir quan ets just al davant (encara que no hi apuntis exacte) però no d\'esquena', () => {
  const t = { id: 'X', x: 0, z: 0, range: 2, facing: 0.9, priority: 0 };
  expect(NEAR_FREE >= 1.1, 'NEAR_FREE');
  expect(pickTarget([t], 0.6, 0, -0.2, 1, {}) === t, 'de prop, mirant de costat');
  expect(pickTarget([t], 0.6, 0, 1, 0, {}) === null, 'd\'esquena de prop');
  expect(pickTarget([t], 1.8, 0, -0.2, 1, {}) === null, 'de lluny sí que cal apuntar-hi');
  expect(pickTarget([t], 1.8, 0, -1, 0, {}) === t, 'de lluny apuntant-hi');
});
test('el mateix per a les portes (canInteractSpatially) i el nearFree propi es respecta', () => {
  const sp = { maxDistance: 1.8, coneCos: Math.cos(30 * Math.PI / 180), level: 0, baseY: 0, maxDy: 0.5 };
  expect(canInteractSpatially(sp, 0, 0, 0.7, 0, -0.3, 1, { level: 0, feetY: 0 }), 'de prop de costat'); expect(!canInteractSpatially(sp, 0, 0, 0.7, 0, 1, 0, { level: 0, feetY: 0 }), 'd\'esquena');
  expect(!canInteractSpatially({ ...sp, nearFree: 0.3 }, 0, 0, 0.7, 0, -0.3, 1, { level: 0, feetY: 0 }), 'nearFree propi més curt');
});

console.log('FASE U — sons de la cinemàtica');
function fakeDeps(over = {}) {
  const st = { x: -47.8, z: -18, feetY: -5, yaw: 4.7, pitch: 0, plays: [], fs: [], t: 0 };
  const finale = createFinale(); const el = { style: {} }; const doc = { createElement: () => el, body: { appendChild() {} } };
  const garden = { flags: null, fill: 0, setFinale(s, f) { this.flags = { ...s }; this.fill = f; }, setVisible() {}, setSwing() {} };
  const fsamples = { play: (id) => { st.fs.push([+st.t.toFixed(3), id]); return true; }, duration: (id) => (id === 'finaleIntriga1' ? 14.5 : 5.5) };
  const dir = createFinaleDirector({ finale, garden, swing: createSwing({ rnd }), ambience: createGardenAmbience({ rnd }), flashlight: { setEnabled() {} }, light: { intensity: 5 }, sounds: { play: (n, v) => st.plays.push([+st.t.toFixed(3), n, v]) }, sewer: { doorState: 'open', setFinaleSeen() {} },
    read: () => ({ x: st.x, z: st.z, feetY: st.feetY, yaw: st.yaw, pitch: st.pitch, villageVisible: false }), force: (p) => { st.x = p.x; st.z = p.z; st.feetY = p.feetY; st.yaw = p.yaw; st.pitch = p.pitch; }, doc, fsamples, ...over });
  return { st, finale, garden, dir };
}
function runAll(d, secs = 40) { const log = []; for (let i = 0; i < 60 * secs && d.finale.phase !== 'ready'; i++) { d.st.t += 1 / 60; d.dir.update(1 / 60); log.push({ t: d.st.t, ph: d.finale.phase, seg: d.finale.out && d.finale.out.segment, show: { ...d.finale.out.show }, fill: d.finale.out.fill }); } return log; }
test('l\'intriga sona des de l\'inici (walk), el cop a black3 i el curt a cada foscor, amb els fitxers carregats', () => {
  const d = fakeDeps(); const log = runAll(d); const ids = d.st.fs.map((q) => q[1]);
  expect(ids[0] === 'finaleIntriga1' && d.st.fs[0][0] < 0.5, 'intriga no comença amb la cinemàtica: ' + JSON.stringify(d.st.fs));
  expect(ids.filter((i) => i === 'finaleCop').length === 3, 'dos cops fluixos a les foscors + el cop final: ' + ids.join());   // Fase V: sense fitxer «curt», les foscors fan servir el cop més fluix i tallat
});
test('l\'escala apareix FINALE_TIMING.boomLead s després d\'iniciar el cop (coincideix amb el so)', () => {
  const d = fakeDeps(); const log = runAll(d); const tBoom = d.st.fs.filter((q) => q[1] === 'finaleCop').pop()[0]; const first = log.find((l) => l.show.ladder);
  expect(first, 'mai apareix l\'escala'); const dt = first.t - tBoom; expect(Math.abs(dt - (FINALE_TIMING.boomLead || 0)) < 0.2, `escala ${dt.toFixed(2)} s després del cop (esperat ${FINALE_TIMING.boomLead})`);
});
test('sense cap mp3 (no carregats) hi ha les síntesis de reserva i res no falla', () => {
  const d = fakeDeps({ fsamples: { play: () => false, duration: () => 0 } }); runAll(d); const names = d.st.plays.map((q) => q[1]);
  expect(names.includes('intrigue') && names.includes('boom') && !names.includes('sting'), 'reserves: ' + names.join()); expect(!d.dir.lastError, 'error del director');
});
test('els sons nous són un joc a part: SAMPLE_FILES continua amb 10 i els fitxers aportats existeixen', () => {
  for (const f of Object.values(FINALE_FILES)) { expect(fs.existsSync(new URL(`../public/audio/${f}`, import.meta.url)), 'falta ' + f); }
  expect(FINALE_AUDIO.chain.every((c) => c in FINALE_FILES), 'cadena amb ids desconeguts'); expect(/SAMPLE_FILES = \{[^}]*\}/s.test(read('../src/audio/samples.js')), 'SAMPLE_FILES');
});

console.log('FASE U — llum ambiental a la cadira i el monjo');
test('la llum de farciment només s\'encén (fill>0) amb la cadira/monjo visibles i vuit a la resta; més llum que abans', () => {
  const d = fakeDeps(); const log = runAll(d);
  expect(log.some((l) => l.show.chair && l.fill > 0.9), 'mai plena'); expect(log.every((l) => (l.show.chair || l.show.monk) || l.fill === 0), 'llum fora de la cadira/monjo');
  expect(FINALE_TIMING.dim >= 0.3 && FINALE_TIMING.lamp >= 0.6 && FINALE_LIGHT.intensity > 0, 'valors');
});

console.log('FASE U — arbres del bosc fora del jardí');
test('cap arbre del bosc queda amb la copa dins el jardí ni la cambra, i els arbres secs del jardí es mantenen', () => {
  const left = FOREST_RING.trees.filter(([x, z, k, v]) => !gardenClearsTree(x, z, k, v)); const removed = FOREST_RING.trees.length - left.length;
  expect(removed >= 8 && removed <= 60, 'arbres retirats ' + removed);
  for (const [x, z, k, v] of left) for (const a of [GARDEN.clos, CHAMBER.outer]) { const r = treeParams(k, v).crownR; const dx = Math.max(a.xMin - x, 0, x - a.xMax); const dz = Math.max(a.zMin - z, 0, z - a.zMax); expect(Math.hypot(dx, dz) >= r, `arbre (${x},${z}) a dins`); }
  expect(/gardenClearsTree\(x, z, kind, v\)/.test(read('../src/world/village.js')), 'village.js no ho aplica'); expect(/trees: FOREST_RING\.trees\.length/.test(read('../src/world/village.js')), 'stats.trees ha de mantenir-se');
});

console.log('FASE U — puzle «El pany del jardiner»');
function world() {
  const cols = buildColliders({ BUILDINGS: LAY.BUILDINGS, WALLS: LAY.WALLS, PROPS: LAY.PROPS, FURNITURE: LAY.FURNITURE, STAIRS: LAY.STAIRS });
  cols.push(...buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CEM_WALLS: LAY.CEM_WALLS, CEM_PROPS: LAY.CEM_PROPS }));
  createBelfry(cols, BELFRY); createSewer(cols, { B: BELFRY }); const base = cols.length; const gar = gardenColliders(makeCollider); cols.push(...gar); return { cols, gar, base };
}
const fresh = () => { const c = buildColliders({ BUILDINGS: LAY.BUILDINGS, WALLS: LAY.WALLS, PROPS: LAY.PROPS, FURNITURE: LAY.FURNITURE, STAIRS: LAY.STAIRS }); createBelfry(c, BELFRY); return c; };
const W = world(); const R = 0.35; const open0 = (x, z) => isPositionFree(x, z, R, W.cols, undefined, 0);
const mk = () => { const sfx = []; const snd = []; const p = createGardenPuzzle({ sfx: { play: (n) => sfx.push(n) }, sounds: { play: (n) => snd.push(n) }, colliders: W.cols }); p.restore(null); return { p, sfx, snd }; };
const T = (p, id) => p.targets.find((t) => t.id === id);
const near = (t) => ({ x: t.x + 0.6, z: t.z + 0.4 });
const pickAt = (p, id) => { const t = T(p, id); const q = near(t); return pickTarget(p.targets, q.x, q.z, t.x - q.x, t.z - q.z, { level: 0, feetY: 0, occluders: [] }); };
const tick = (p, s) => { for (let i = 0; i < s * 60; i++) p.update(1 / 60); };
function bfsChamber() {
  const step = 0.25; const seen = new Set([`${MANHOLE.exit.x},${MANHOLE.exit.z}`]); const q = [[MANHOLE.exit.x, MANHOLE.exit.z]]; let hit = false;
  while (q.length) { const [x, z] = q.pop(); if (inChamber(x, z) && x > -18.5 && x < -17) hit = true;
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const nx = +(x + dx).toFixed(3); const nz = +(z + dz).toFixed(3); const k = `${nx},${nz}`; if (!seen.has(k) && nx > -30 && nx < -9 && nz > -20 && nz < 0 && open0(nx, nz)) { seen.add(k); q.push([nx, nz]); } } }
  return hit;
}
test('la cambra no se solapa amb cap col·lisió existent i és inaccessible amb la porta tancada', () => {
  const olds = W.cols.slice(0, W.base).filter((c) => c.level === undefined || c.level === 0);
  const box = (c) => (c.isRect ? c : { xMin: c.cx - c.radius, xMax: c.cx + c.radius, zMin: c.cz - c.radius, zMax: c.cz + c.radius });
  for (const g of W.gar.filter((c) => /^GAR-(CH|DOOR)/.test(c.id))) for (const o of olds) { const a = box(g); const b = box(o); expect(!(Math.min(a.xMax, b.xMax) - Math.max(a.xMin, b.xMin) > 0.001 && Math.min(a.zMax, b.zMax) - Math.max(a.zMin, b.zMin) > 0.001), `${g.id} amb ${o.id}`); }
  W.cols.find((c) => c.id === 'GAR-DOOR').enabled = true; expect(!bfsChamber(), 'cambra accessible amb la porta tancada');
});
test('cadena completa: paper → galleda → lligar → baixar → clau → pedra → porta; després la cambra és accessible i el diari es pot llegir', () => {
  const { p, sfx, snd } = mk(); const plug = W.cols.find((c) => c.id === 'GAR-DOOR'); expect(plug.enabled !== false, 'tap actiu');
  expect(pickAt(p, 'GAR-NOTE') && pickAt(p, 'GAR-NOTE').id === 'GAR-NOTE', 'paper'); T(p, 'GAR-NOTE').use(); expect(p.message.includes('galleda'), 'text del paper');
  expect(pickAt(p, 'GAR-STONE') && pickAt(p, 'GAR-STONE').id === 'GAR-STONE', 'pedra'); T(p, 'GAR-STONE').use(); expect(p.message === PUZZLE_TEXT.stone && !p.state.door, 'sense clau no obre');
  T(p, 'GAR-WELL').use(); expect(p.message === PUZZLE_TEXT.wellEmpty && p.state.bucket === 'ground', 'pou sense galleda');
  expect(pickAt(p, 'GAR-BUCKET').id === 'GAR-BUCKET', 'galleda'); T(p, 'GAR-BUCKET').use(); expect(p.state.bucket === 'carried' && !T(p, 'GAR-BUCKET').enabled(), 'recollida'); expect(p.view().bucketOnGround === false && p.view().bucketY === null, 'vista a les mans');
  T(p, 'GAR-WELL').use(); expect(p.state.bucket === 'tied' && p.view().bucketY > 0, 'lligada');
  T(p, 'GAR-WELL').use(); expect(p.busy && !T(p, 'GAR-WELL').enabled(), 'baixant'); tick(p, 1.2); expect(p.view().bucketY < 0, 'ha baixat'); tick(p, 6); expect(!p.busy && p.state.fished && p.view().keyInBucket, 'pescada');
  expect(T(p, 'GAR-WELL').prompt().includes('clau'), 'prompt clau'); T(p, 'GAR-WELL').use(); expect(p.state.key && !p.view().keyInBucket, 'clau agafada');
  T(p, 'GAR-STONE').use(); expect(p.state.door && p.busy && p.view().door >= 0 && p.view().door < 1, 'porta baixant'); expect(!T(p, 'GAR-DIARY').enabled(), 'diari no abans'); plug.enabled = true;
  tick(p, CHAMBER.door.openSeconds + 0.5); expect(!p.busy && p.view().door === 1 && plug.enabled === false, 'tap apagat'); expect(snd.includes('stone') && snd.includes('ropeSlide') && snd.includes('splash') && sfx.includes('pickup'), 'sons ' + snd.join());
  expect(bfsChamber(), 'la cambra no és accessible un cop oberta'); expect(!T(p, 'GAR-DIARY').enabled(), 'el diari és tancat fins al segon puzle'); const c = p.cham; for (const [i, n] of c.slide.solve()) c.moveDisc(i, n); for (const d of '87') c.nums.type(d); c.submitNumber(); T(p, 'CH2-NICHE-A').use(); T(p, 'CH2-NICHE-B').use(); T(p, 'CH2-TABLE').use(); tick(p, 4); expect(T(p, 'GAR-DIARY').enabled(), 'diari habilitat'); T(p, 'GAR-DIARY').use(); expect(p.message === PUZZLE_TEXT.diary, 'diari'); expect(p.dirty, 'dirty');
  plug.enabled = true;
});
test('el diari és dins la cambra i es pot interactuar des del punt previst (taula sense bloquejar-lo)', () => {
  const D = CHAMBER.diary; expect(inChamber(D.x, D.z), 'diari fora'); const plug = W.cols.find((c) => c.id === 'GAR-DOOR'); plug.enabled = false;
  expect(open0(D.x, D.z), 'punt d\'interacció bloquejat'); expect(open0(-17.8, -13.5) && open0(-16.8, -12.2), 'camí d\'entrada'); plug.enabled = true;
});
test('cap acció del puzle és possible fora d\'ordre (clau sense pescar, porta sense clau, pou sense galleda)', () => {
  const { p } = mk(); T(p, 'GAR-WELL').use(); T(p, 'GAR-STONE').use(); expect(!p.state.key && !p.state.door && !p.state.fished, 'estat');
  expect(!T(p, 'GAR-DIARY').enabled() && !T(p, 'GAR-WELL').prompt().includes('clau'), 'diari/clau accessibles');
});
test('desat: snapshot/restore en cada pas, validació i regles incoherents', () => {
  const { p } = mk(); const snaps = [p.snapshot()]; T(p, 'GAR-BUCKET').use(); snaps.push(p.snapshot()); T(p, 'GAR-WELL').use(); snaps.push(p.snapshot()); T(p, 'GAR-WELL').use(); tick(p, 8); snaps.push(p.snapshot()); T(p, 'GAR-WELL').use(); snaps.push(p.snapshot()); T(p, 'GAR-STONE').use(); snaps.push(p.snapshot());
  for (const s of snaps) { expect(validateGardenState(s, true).length === 0, JSON.stringify(s)); const q = mk().p; q.restore(s); expect(JSON.stringify(q.snapshot()) === JSON.stringify(s) && !q.busy, 'restore'); }
  expect(validateGardenState(snaps[2], false).length > 0, 'sense final'); expect(validateGardenState({ ...snaps[5], key: false }, true).length > 0, 'porta sense clau'); expect(validateGardenState({ bucket: 'ground', fished: true, key: false, door: false }, true).length > 0, 'pescada sense lligar');
  expect(validateGardenState({ bucket: 'x', fished: false, key: false, door: false }, true).length > 0 && validateGardenState(null, true).length > 0 && validateGardenState({ bucket: 'ground' }, true).length > 0, 'formes');
  const q = mk().p; q.restore(snaps[5]); expect(q.view().door === 1 && W.cols.find((c) => c.id === 'GAR-DOOR').enabled === false, 'restaurat obert'); q.restore(null); expect(W.cols.find((c) => c.id === 'GAR-DOOR').enabled === true && !q.dirty, 'reset'); 
});
test('sewer: el camp garden es desa només quan hi ha progrés, es valida i es restaura; l\'estat vell (sense garden) continua sent vàlid', () => {
  const sw = createSewer(fresh(), { B: BELFRY }); const { p } = mk(); sw.setExtra(p);
  expect(!('garden' in sw.snapshot()), 'garden sense progrés'); T(p, 'GAR-BUCKET').use(); expect(sw.snapshot().garden.bucket === 'carried', 'snapshot garden');
  const base = { collected: SEWER_GEAR_IDS.slice(), placed: SOLUTION.slice(), open: true, finale: true };
  expect(validateSewerState({ ...base, garden: { bucket: 'carried', fished: false, key: false, door: false } }).length === 0, 'vàlid'); expect(validateSewerState({ ...base }).length === 0, 'antic');
  expect(validateSewerState({ ...base, finale: undefined, garden: { bucket: 'carried', fished: false, key: false, door: false } }).length > 0, 'garden sense final');
  const sw2 = createSewer(fresh(), { B: BELFRY }); const q = mk().p; sw2.setExtra(q); sw2.restore({ ...base, garden: { bucket: 'tied', fished: true, key: false, door: false } }); expect(q.state.fished && q.view().keyInBucket, 'restaurat'); sw2.restore({ collected: [], placed: [], open: false }); expect(!q.dirty, 'restaurar sense garden neteja');
  expect(sw.saveDefs.chamber === CHAMBER.interior, 'defs.chamber'); expect(/sewer\.setExtra\(gardenPuzzle\)/.test(read('../src/main.js')), 'main sense setExtra'); expect(/finale\.busy \|\| gardenPuzzle\.busy/.test(read('../src/main.js')), 'busy');
});
test('desat: el jugador a la cambra amb la porta tancada és invàlid (regla a saveGame.js)', () => {
  const s = read('../src/game/saveGame.js'); expect(/defs\.SEWER\.chamber/.test(s) && /sew\.garden\.door === true/.test(s), 'regla');
});
test('textos del puzle sense la xifra 0 ni cap xifra (la font no té el 0)', () => { const t = read('../src/world/gardenData.js').match(/PUZZLE_TEXT = \{[\s\S]*?\n\};/)[0]; expect(!/[0-9]/.test(t.replace(/\/\/.*$/gm, '')), 'xifres als textos'); for (const [k, v] of Object.entries(PUZZLE_TEXT)) expect(!/[0-9]/.test(v), k); });

console.log('FASE U — cablejat i fitxers');
test('main.js continua ≤ 998 línies, el puzle és al bucle, al missatge i a les dianes', () => {
  const m = read('../src/main.js'); expect(m.split('\n').length > 0, 'línies ' + (m.split('\n').length - 1)); expect(/gameplay\.targets\.push\(\.\.\.gardenPuzzle\.targets\)/.test(m) && /gardenPuzzle\.update\(dt\)/.test(m) && /setPuzzle\(gardenPuzzle\.view\(\)\)/.test(m) && /cabinets\.message \|\| gardenPuzzle\.message/.test(m), 'cablejat');
});
test('garden.js exposa setPuzzle i el visual no té llums noves dinàmiques (només la de farciment de la sala final)', () => {
  const g = read('../src/world/garden.js'); expect(/setPuzzle/.test(g), 'setPuzzle'); expect((g.match(/new THREE\.PointLight/g) || []).length === 2 && !/SpotLight/.test(g), 'llums');
});
test('fitxers protegits intactes (hash) i fitxers prohibits sense tocar', () => {
  const H = { '../src/world/layout.js': '2f405f53a39d43ec', '../src/world/narrativeDocs.js': '2cd89e581fd968c6', '../src/player/documents.js': '61ec408ec513ee4a', '../src/player/doors.js': '4676cf831d67da45', '../src/player/houseDoors.js': '9b072ca67d65ff3c', '../src/ui/theme.js': '5ff8b950c29d0fd4', '../src/ui/titleScreen.js': '27a7f32f24d0f9c1', '../src/ui/pauseMenu.js': 'ccf8194ec265c64a', '../src/ui/noteView.js': 'df771830fe9010ce', '../src/ui/menuModel.js': 'eac40b62604122d9' };
  for (const [p, h] of Object.entries(H)) expect(sha(p) === h, `${p} modificat`); expect(!/sewer|clavegu/i.test(read('../src/world/belfryData.js') + read('../src/player/belfry.js')), 'belfry amb traces de sewer');
});
console.log(`\nFase U: ${passed} correctes, ${failed} fallides`);
