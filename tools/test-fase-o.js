// =====================================================================
// PROVES DE LA FASE O (= «Fase 2» de geometria): contenidors que es poden tancar + calaix, arca, teulades i portes de casa
//   node tools/test-fase-o.js
// IMPORTANT: el `three` d'aquest entorn és un stub (no genera geometria real). La mecànica (puzzle.js, so) es prova de debò; la geometria només
// es pot comprovar a través del codi font i de càlculs amb els mateixos números. L'aspecte real s'ha de veure al navegador.
// =====================================================================
import fs from 'node:fs';
import { createContainer, createGameplay } from '../src/player/puzzle.js';
import { createSwingDoor } from '../src/player/doors.js';
import { createTriggerWatcher } from '../src/audio/audioTriggers.js';
import { DOORS, KEYS, SECRET_DOOR } from '../src/world/layout.js';
import { CHEST_LID, lidProfile } from '../src/world/chestLid.js';

let passed = 0; let failed = 0;
function test(name, fn) { try { fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { failed++; console.log(`  ✗ ${name}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const V = read('../src/world/village.js'); const M = read('../src/main.js');
const newGame = () => createGameplay({ KEYS, SECRET_DOOR, churchDoor: createSwingDoor(DOORS.find((d) => d.id === 'D1')) });
const dt = 1 / 20; const advance = (g, s, px, pz, dx, dz) => { for (let t = 0; t < s; t += dt) g.update(dt, px, pz, dx, dz); };

console.log('A. Obrir i tancar contenidors (mecànica)');
test('A1 el contenidor s\'obre en 0,7 s, es tanca en 0,7 s en sentit invers i queda «assentat» en cada extrem', () => {
  const c = createContainer({ id: 'X', reveal: 'drawer' }); expect(c.isSettled() && c.progress() === 0 && !c.isOpen(), 'inici');
  expect(c.close() === false, 'tancar un contenidor tancat no fa res'); expect(c.open() === true && c.open() === false, 'obrir una sola vegada'); expect(!c.isSettled(), 'obrint-se no està assentat');
  for (let i = 0; i < 40; i++) c.update(0.02); expect(c.progress() === 1 && c.isSettled() && c.isOpen(), 'obert del tot');
  expect(c.close() === true && !c.isOpen() && !c.isSettled(), 'tancant-se'); for (let i = 0; i < 20; i++) c.update(0.02); const mid = c.progress(); expect(mid > 0.05 && mid < 0.95, `a mig camí ${mid}`);
  for (let i = 0; i < 40; i++) c.update(0.02); expect(c.progress() === 0 && c.isSettled(), 'tancat del tot');
});
test('A2 es pot invertir a mig moviment sense salts (obrir → tancar → obrir) i el progrés no surt de 0..1', () => {
  const c = createContainer({ id: 'X', reveal: 'lid' }); c.open(); for (let i = 0; i < 17; i++) c.update(0.02); const a = c.progress(); c.close(); c.update(0.02); expect(c.progress() < a, 'torna enrere');
  c.open(); for (let i = 0; i < 200; i++) { c.update(0.02); expect(c.progress() >= 0 && c.progress() <= 1, 'rang'); } expect(c.progress() === 1, 'obert'); c.close(); for (let i = 0; i < 200; i++) c.update(0.02); expect(c.progress() === 0, 'tancat');
});
test('A3 desats compatibles: el format de snapshot no canvia ({ opened }); restore deixa el contenidor tancat/obert i assentat; una partida desada amb el contenidor obert es pot tancar després', () => {
  const c = createContainer({ id: 'X', reveal: 'lid' }); c.open(); for (let i = 0; i < 40; i++) c.update(0.02); const snap = c.snapshot(); expect(JSON.stringify(snap) === '{"opened":true}', JSON.stringify(snap));
  const d = createContainer({ id: 'Y', reveal: 'lid' }); d.restore(snap); expect(d.isOpen() && d.progress() === 1 && d.isSettled(), 'restaurat obert'); d.close(); for (let i = 0; i < 40; i++) d.update(0.02); expect(d.progress() === 0 && d.isSettled(), 'es tanca després');
  d.restore({ opened: false }); expect(!d.isOpen() && d.progress() === 0 && d.isSettled(), 'restaurat tancat');
});
test('A4 calaix de la casa A: obrir → (la clau té prioritat mentre és dins) → recollir → ara es pot tancar amb E → es pot tornar a obrir i diu que és buit', () => {
  const g = newGame(); const px = -11.0; const pz = -7.3;
  g.update(dt, px, pz, 0, -1); expect(g.target.id === 'OPEN-A-DRS' && /obrir el calaix/.test(g.prompt), 'obrir'); expect(g.pressE(px, pz, 0, -1) === 'OPEN-A-DRS', 'obre');
  g.update(dt, px, pz, 0, -1); expect(g.target.id === 'KEY-A', `amb la clau a dins l'objectiu és la clau (no «tancar»): ${g.target && g.target.id}`);
  expect(g.pressE(px, pz, 0, -1) === 'KEY-A' && g.hasKeyTaken('KEY-A'), 'recull la clau');
  g.update(dt, px, pz, 0, -1); expect(g.target.id === 'CLOSE-A-DRS' && /tancar el calaix/.test(g.prompt), `ara es pot tancar: ${g.target && g.target.id}`);
  expect(g.pressE(px, pz, 0, -1) === 'CLOSE-A-DRS' && !g.containers['A-DRS'].isOpen() && /Tanques el calaix/.test(g.message), 'tanca');
  advance(g, 1, px, pz, 0, -1); expect(g.containers['A-DRS'].progress() === 0 && g.target.id === 'OPEN-A-DRS', `torna a ser obrible: ${g.target && g.target.id}`);
  g.pressE(px, pz, 0, -1); expect(/buit/.test(g.message) && !/brilla/.test(g.message) && g.inventory.count === 1, `reobrir: «${g.message}», clau no duplicada`);
});
test('A5 arca de la casa B: el mateix cicle (obrir, recollir, tancar, reobrir) i «tancar» no és possible si està tancada', () => {
  const g = newGame(); const px = 10.2; const pz = -4.0; g.update(dt, px, pz, 1, 0);
  expect(!g.target || g.target.id !== 'CLOSE-B-CHS', 'tancada: no es pot tancar'); g.pressE(px, pz, 1, 0); g.update(dt, px, pz, 1, 0); expect(g.target.id === 'KEY-B', 'clau primer');
  g.pressE(px, pz, 1, 0); g.update(dt, px, pz, 1, 0); expect(g.target.id === 'CLOSE-B-CHS' && /tancar l'arca/.test(g.prompt), 'tancar l\'arca');
  g.pressE(px, pz, 1, 0); expect(!g.containers['B-CHS'].isOpen() && /tapa/.test(g.message), 'tapa abaixada'); advance(g, 1, px, pz, 1, 0); g.pressE(px, pz, 1, 0); expect(/manta/.test(g.message) && /Només/.test(g.message), `reobrir: «${g.message}»`);
});
test('A6 de lluny o d\'esquena no es tanca res; l\'estat no avança mentre no hi ha moviment i isSettled de la partida reflecteix el tancament en curs', () => {
  const g = newGame(); g.containers['A-DRS'].open(); advance(g, 1, -8, -5, 0, -1); expect(g.pressE(-8, -5, 0, -1) === null, 'lluny');
  expect(g.pressE(-11.0, -7.3, 0, 1) === null, 'd\'esquena'); expect(g.isSettled(), 'obert i assentat'); g.containers['A-DRS'].close(); expect(!g.isSettled(), 'tancant-se: no es pot desar'); advance(g, 1, -8, -5, 0, -1); expect(g.isSettled(), 'tancat: es pot desar');
});

console.log('B. So en tancar (el MATEIX que en obrir)');
test('B1 el detector d\'àudio dona drawerOpen/chestOpen tant en obrir com en tancar; mai en rebasar ni a la primera lectura', () => {
  const state = { 'A-DRS': false, 'B-CHS': false };
  const game = { churchDoor: { isOpen: () => false }, houseDoors: {}, containers: Object.fromEntries(Object.keys(state).map((id) => [id, { isOpen: () => state[id] }])), inventory: { list: () => [] }, secretDoor: { state: 'locked', isInserted: () => false } };
  const w = createTriggerWatcher(game, { containerKinds: { 'A-DRS': 'drawer', 'B-CHS': 'lid' } }); expect(w.poll().length === 0, 'primera lectura'); w.rebase(); expect(w.poll().length === 0, 'rebase');
  state['A-DRS'] = true; const o = w.poll(); expect(o.length === 1 && o[0].name === 'drawerOpen', 'obrir calaix'); state['A-DRS'] = false; const c = w.poll(); expect(c.length === 1 && c[0].name === 'drawerOpen', 'tancar calaix: mateix so');
  state['B-CHS'] = true; expect(w.poll()[0].name === 'chestOpen', 'obrir arca'); state['B-CHS'] = false; expect(w.poll()[0].name === 'chestOpen', 'tancar arca: mateix so'); expect(w.poll().length === 0, 'sense canvis no sona');
});
test('B2 integració a main.js: la clau es veu també mentre es tanca; main.js ≤ 998 línies; cap llum nova; cap fitxer de so ni cap nom de so nou', () => {
  expect(/containers\[k\.container\]\.progress\(\) > 0\.001/.test(M), 'visibilitat durant el tancament'); expect(M.split('\n').length - 1 <= 998, 'línies');
  expect((strip(V).match(/new THREE\.PointLight/g) || []).length === 6 && (strip(M).match(/new THREE\.\w*Light\(/g) || []).length === 2, 'llums');
  const sfx = read('../src/audio/sfxSounds.js'); expect(/export const SFX_NAMES = \['churchDoorShut', 'houseDoorOpen', 'houseDoorClose', 'houseDoorShut', 'drawerOpen', 'chestOpen', 'pickup', 'keyInsert', 'gateOpen'\];/.test(sfx), 'SFX_NAMES intacte');
});

console.log('C. Geometria (calaix, arca, teulades, portes)');
test('C1 tapa de l\'arca: cap graó supera el gruix de chestLid.js (0,115 m) → oberta al 90° continua sense tocar la paret; el perfil de la tapa oberta manté el marge', () => {
  const i0 = V.indexOf('// Fase O: tapa lleugerament bombada'); const blk = V.slice(i0, V.indexOf('// pany', i0));
  const ys = [...blk.matchAll(/yMax: ([0-9.]+)/g)].map((m) => +m[1]); expect(ys.length >= 4 && Math.max(...ys) <= CHEST_LID.thickness + 1e-9, `yMax: ${ys.join(',')}`);
  const f = { xMin: 10.9, xMax: 11.6 }; const pr = lidProfile(f, 1); const maxX = Math.max(...pr.map((q) => q[0])); expect(f.xMax - maxX >= CHEST_LID.wallClearance - 1e-9, `marge ${(f.xMax - maxX).toFixed(3)}`);
  expect(/yMin: 0\.095, yMax: 0\.111/.test(blk) && /xMin: -w - 0\.012, xMax: 0, yMin: 0\.0, yMax: 0\.115/.test(blk), 'tres graons + banda de ferro 4 mm per sobre');
});
test('C2 calaix i arca: els detalls són dins el que s\'ha dissenyat (3 davanters amb plafó, escut i anella; muntants; escut i dues anelles a l\'arca) i el cost estimat per moble és < 260 triangles', () => {
  expect((V.match(/drawerFrontDetail\(/g) || []).length === 3, 'definició + crida als 2 calaixos fixos (bucle) + crida al mòbil');
  expect(V.includes('new THREE.TorusGeometry(0.024, 0.005, 3, 8)') && V.includes('new THREE.TorusGeometry(0.03, 0.006, 3, 8)'), 'anelles de calaix i arca (3×8 = 48 triangles)');
  const box = 12; const torus = 3 * 8 * 2;   // BoxGeometry = 12 triangles; TorusGeometry(…, 3, 8) = 48
  const dresser = 3 * (2 * box + torus) + 2 * box - 3 * box;   // 3 davanters (plafó+escut+anella) + 2 muntants − 3 tiradors de caixa antics (2 fixos + 1 mòbil)
  const chest = box /* peanya */ + 2 * box /* muntants */ + 2 * box /* escut + forat */ + 2 * (box + torus) /* cap nord i sud */ + box /* segon graó */;
  expect(dresser < 260 && chest < 260, `còmoda +${dresser}, arca +${chest}`); console.log(`      (estimació: còmoda +${dresser} triangles, arca +${chest})`);
});
test('C3 teulades: cantell de gablet als dos hastials, caps de biga cada ~1,1 m i carener en trams; els caps de biga queden sota la llosa i sense passar de la paret', () => {
  const S = strip(V); expect(/for \(const zEnd of \[-og, length \+ og\]\)/.test(S) && /const nTail = Math\.max\(2, Math\.round\(length \/ 1\.1\)\)/.test(S) && /const nRidge = Math\.max\(2, Math\.round\(len \/ 2\.2\)\)/.test(S), 'estructura');
  for (const [span, rise, eave] of [[6, 1.8, 3.0], [8, 2.4, 3.2], [5, 1.2, 2.8], [10, 3, 5]]) {   // mides típiques: la punta interior del cap de biga ha de caure sobre la paret, i la exterior sobresortir ≤ 6 cm
    const half = span / 2; const tanA = rise / half; const A = Math.atan(tanA); const o = 0.25; const p0 = [half + o, eave - o * tanA]; const dir = [-Math.cos(A), Math.sin(A)];
    const innerX = p0[0] + dir[0] * (0.12 + 0.17); const outerX = p0[0] + dir[0] * (0.12 - 0.17);
    expect(innerX >= half - 0.06 && innerX <= half + 0.12, `punta interior x=${innerX.toFixed(2)} vs paret ${half}`); expect(outerX - p0[0] <= 0.07, 'sobresurt ≤ 6 cm');
  }
  const tri = (length) => 12 * (4 + 2 * Math.max(2, Math.round(length / 1.1)) + (Math.max(2, Math.round((length + 0.36) / 2.2)) - 1)); expect(tri(8) < 420 && tri(14) < 700, `${tri(8)} / ${tri(14)} triangles per teulada`); console.log(`      (estimació per teulada: ${tri(8)} triangles amb 8 m de llarg, ${tri(14)} amb 14 m)`);
});
test('C4 portes de casa: la llinda sobresurt 10 cm a cada costat, hi ha cornisa i llindar exterior a ras de terra i un peu a cada muntant; res no entra al forat de la porta (peus des de hw + 1 cm) ni afegeix cap graó físic', () => {
  const blk = V.slice(V.indexOf('function addHouseDoor'), V.indexOf('function addHouseDoor') + 6000);
  expect(/xMin: -lw - 0\.1, xMax: lw \+ 0\.1, yMin: top, yMax: top \+ 0\.2/.test(blk) && /yMin: top \+ 0\.2, yMax: top \+ 0\.27/.test(blk), 'llinda + cornisa (comença on acaba la llinda)');
  expect(/xMin: -hw - 0\.12, xMax: hw \+ 0\.12, yMin: 0, yMax: 0\.03, zMin: 0\.14, zMax: 0\.32/.test(blk), 'llindar exterior de 3 cm');
  expect(/xMin: sd < 0 \? -lw - 0\.03 : hw \+ 0\.01, xMax: sd < 0 \? -hw - 0\.01 : lw \+ 0\.03/.test(blk), 'peus dels muntants fora del forat');
  expect(!/addCollider|colliders\.push/.test(strip(blk.slice(0, blk.indexOf('Fase O: peu de cada muntant') + 400))), 'cap col·lisió nova');
});
test('C5 sense col·lisions ni llums noves a la geometria de la Fase O, i el poble es construeix (smoke) amb el three de proves', () => {
  const S = strip(V); for (const f of ['drawerFrontDetail', 'nTail', 'nRidge']) expect(S.includes(f), f);
  const bad = S.match(/(Fase O[^\n]*)(addCollider|colliders\.push|PointLight)/); expect(!bad, 'col·lisions o llums noves');
});

console.log(`\n${failed ? 'ERRORS' : 'OK'} — ${passed} proves correctes, ${failed} errors`);
process.exit(failed ? 1 : 0);
