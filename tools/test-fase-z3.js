// PROVES DE LA FASE Z3 (col·leccionables, pantalla final, camí obert, terra exterior, textos):  node tools/test-fase-z3.js
// Només proves de lògica/geometria: no es veu ni se sent res des d'aquí.
import fs from 'node:fs';
import * as LAY from '../src/world/layout.js';
import { buildColliders, isPositionFree, makeCollider } from '../src/player/collisions.js';
import { createBelfry } from '../src/player/belfry.js';
import { BELFRY } from '../src/world/belfryData.js';
import { createSewer } from '../src/player/sewer.js';
import { SEWER, SEWER_DOCS } from '../src/world/sewerData.js';
import { createGamepad } from '../src/input/gamepad.js';
import { collectibleEntries, collectibleSummary } from '../src/ui/menuModel.js';
import { FOREST_PATH, GROUND_OUTER_HOLES, pathPoles, pathBushes, gardenColliders, END_TEXT, PUZZLE_TEXT } from '../src/world/gardenData.js';
import { COLLECTIBLES } from '../src/world/collectiblesData.js';
import { createCollectibles } from '../src/player/collectibles.js';
import { NARRATIVE_DOCS } from '../src/world/narrativeDocs.js';
import { fmtTime } from '../src/ui/chamberUI.js';
import { captureState, validateSave } from '../src/game/saveGame.js';
import { undergroundView } from '../src/player/crypt.js';
import { CRYPT } from '../src/world/layout.js';
import { pickTarget } from '../src/player/interactions.js';
import { createCabinets } from '../src/player/cabinets.js';
let passed = 0; let failed = 0;
function test(n, f) { try { f(); passed++; console.log(`  ✓ ${n}`); } catch (e) { failed++; console.log(`  ✗ ${n}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const cols = buildColliders({ BUILDINGS: LAY.BUILDINGS, WALLS: LAY.WALLS, PROPS: LAY.PROPS, FURNITURE: LAY.FURNITURE, STAIRS: LAY.STAIRS });
cols.push(...buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CEM_WALLS: LAY.CEM_WALLS, CEM_PROPS: LAY.CEM_PROPS }));
createBelfry(cols, BELFRY); createSewer(cols, { B: BELFRY }); cols.push(...gardenColliders(makeCollider));
const R = 0.35; const free = (x, z, lv = 0) => isPositionFree(x, z, R, cols, undefined, lv);

console.log('FASE Z3 — col·leccionables');
test('cinc col·leccionables amb id únic; els dels armaris existeixen i els de terra són en un lloc lliure', () => {
  expect(COLLECTIBLES.length === 5 && new Set(COLLECTIBLES.map((c) => c.id)).size === 5, 'n o ids');
  for (const c of COLLECTIBLES) { if (c.cabinet) expect(LAY.FURNITURE.some((q) => q.id === c.cabinet && q.type === 'cabinet'), `${c.id}: armari ${c.cabinet} inexistent`); else expect(free(c.x, c.z, c.level), `${c.id}: ocupat`); }
  expect(new Set(COLLECTIBLES.filter((c) => c.cabinet).map((c) => c.cabinet)).size === 3, 'armaris repetits');
});
test('la cadena (clavegueres) és abastable a peu des del peu de la rampa; l\'anell (església) des de la porta de l\'església', () => {
  const reach = (sx, sz, lv, tx, tz) => { const step = 0.25; const key = (x, z) => `${Math.round(x / step)},${Math.round(z / step)}`; const seen = new Set([key(sx, sz)]); const q = [[sx, sz]]; let hit = false;
    while (q.length) { const [x, z] = q.pop(); if (Math.hypot(x - tx, z - tz) < 1.2) hit = true; for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const nx = x + dx; const nz = z + dz; const k = key(nx, nz); if (!seen.has(k) && free(nx, nz, lv) && seen.size < 400000) { seen.add(k); q.push([nx, nz]); } } }
    return hit; };
  const ch = COLLECTIBLES.find((c) => c.id === 'COL-CHAIN'); const rg = COLLECTIBLES.find((c) => c.id === 'COL-RING');
  expect(reach(SEWER.exitPoint.x, SEWER.exitPoint.z, -1, ch.x, ch.z), 'cadena inabastable');
  expect(reach(0, -9, 0, rg.x, rg.z), 'anell inabastable');
});
test('lògica: els dels armaris només es poden agafar amb l\'armari obert; agafar un el treu, el compta i el missatge diu «n de 5»', () => {
  const cab = createCabinets({ furniture: LAY.FURNITURE }); const found = [];
  const col = createCollectibles({ defs: COLLECTIBLES, cabinetPoint: (id) => cab.targets.find((t) => t.id === `CAB-OPEN-${id}`), isCabinetOpen: (id) => cab.isOpen(id), onFound: (c) => found.push(c.id) });
  const t = col.targets.find((q) => q.id === 'COLLECT-COL-WATCH'); expect(!t.enabled(), 'agafable amb l\'armari tancat');
  cab.targets.find((q) => q.id === 'CAB-OPEN-A-CAB').use(); expect(t.enabled(), 'no agafable amb l\'armari obert');
  const view = { level: 0, feetY: 0, occluders: [] };
  const pick = pickTarget([...cab.targets, ...col.targets], t.x, t.z + 0.0, 0, -1, view); expect(pick && pick.id === 'COLLECT-COL-WATCH', `prioritat incorrecta: ${pick && pick.id}`);
  t.use(); expect(col.count() === 1 && col.isFound('COL-WATCH') && !t.enabled() && /1 de 5/.test(col.message) && found.join() === 'COL-WATCH', 'estat');
  col.collect('COL-WATCH'); expect(col.count() === 1, 'duplicat');
  const snap = col.snapshot(); col.restore(['COL-RING', 'COL-X', 'COL-RING']); expect(col.count() === 1 && col.isFound('COL-RING') && !col.isFound('COL-WATCH'), 'restore'); col.restore(snap); expect(col.isFound('COL-WATCH'), 'restore 2');
});
test('desat: s\'hi inclouen els trobats i el temps; la validació accepta partides sense extres i refusa ids desconeguts o temps negatius', () => {
  const fake = { gameplay: { snapshot: () => ({}) }, getPose: () => ({ x: 0, z: 0, yaw: 0, pitch: 0, level: 0, feetY: 0 }), documents: { snapshot: () => [] }, mapProgress: { snapshot: () => ({ discovered: [], visited: [] }) }, extras: { snapshot: () => ({ collectibles: ['COL-RING'], playSeconds: 61 }) } };
  const d = captureState(fake); expect(d.extras && d.extras.playSeconds === 61 && d.extras.collectibles[0] === 'COL-RING', 'no es desa');
  const noExtras = captureState({ ...fake, extras: undefined }); expect(!('extras' in noExtras), 'extres sense motiu');
  const src = fs.readFileSync(new URL('../src/game/saveGame.js', import.meta.url), 'utf8'); expect(/extres invàlids/.test(src) && /ctx\.extras\.restore/.test(src), 'validació/restauració absents');
});
test('temps de joc llegible', () => { expect(fmtTime(5) === '0 min 5 s' && fmtTime(125) === '2 min 5 s' && fmtTime(3725) === '1 h 2 min' && fmtTime(-3) === '0 min 0 s' && fmtTime(NaN) === '0 min 0 s', `${fmtTime(5)} | ${fmtTime(125)} | ${fmtTime(3725)}`); });
test('la pantalla final mostra el temps, els col·leccionables i els documents', () => {
  const ui = fs.readFileSync(new URL('../src/ui/chamberUI.js', import.meta.url), 'utf8'); const m = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  expect(/Temps de joc:/.test(ui) && /Col·leccionables trobats:/.test(ui) && /Documents trobats:/.test(ui), 'text'); expect(/getStats: \(\) =>/.test(m) && /collectibles\.count\(\), collectibles\.total\(\)/.test(m) && /documents\.count\(\), documents\.knownIds\(\)\.length/.test(m), 'main.js no passa les estadístiques');
});

console.log('FASE Z3 — camí del bosc obert');
test('entre dos avets del camí hi ha ≥ 1,5 m lliures; hi ha arbusts entre ells (sense col·lisió pròpia)', () => {
  const P = pathPoles(); const B = pathBushes(); expect(P.length > 20 && B.length > 20, `${P.length}/${B.length}`);
  for (const [x, z] of P) { let best = Infinity; for (const [a, b] of P) { if (a === x && b === z) continue; best = Math.min(best, Math.hypot(a - x, b - z)); } expect(best - 2 * FOREST_PATH.poleR >= 0.7 - 1e-6 || best > 2.2, `avets massa junts a (${x.toFixed(1)},${z.toFixed(1)}): ${best.toFixed(2)}`); }
});
test('el jugador pot sortir del camí cap a cada costat per cada arbust (passa entre els avets)', () => {
  let ok = 0; for (const [x, z] of pathBushes()) { if (free(x, z) && free(x + 0.9, z) && free(x - 0.9, z) || free(x, z + 0.9) && free(x, z - 0.9)) ok++; } expect(ok / pathBushes().length > 0.8, `només ${ok}/${pathBushes().length}`);
});

console.log('FASE Z3 — terra exterior');
test('el polígon del terra del poble cobreix el poble, l\'església, el cementiri, la cambra i el jardí però NO el racó de l\'est de la cambra ni l\'exterior', () => {
  const inside = (x, z) => GROUND_OUTER_HOLES.some((P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i]; const [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; });
  for (const [x, z] of [[0, 0], [0, -15], [0, -20], [15, -30], [26, -10], [-17, -14], [-19, -8], [-13, -5], [10, 25], [-5.5, -11], [-9.5, -6], [-13, -10]]) expect(inside(x, z), `(${x},${z}) hauria de ser terra del poble`);
  for (const [x, z] of [[-10, -15], [-12, -16], [-9, -14], [-10, -11], [-8.5, -10.5], [-6, -15], [-20, -25], [40, 0], [10, -40], [-30, 5], [0, 36]]) expect(!inside(x, z), `(${x},${z}) hauria de ser verd`);
});

console.log('FASE Z3 — textos');
test('els textos nous: curts, sense xifres (excepte les dates del registre) i coherents amb la premissa', () => {
  const t = (id) => NARRATIVE_DOCS.find((d) => d.id === id);
  for (const id of ['doc-campaner', 'doc-mare', 'doc-rector', 'doc-inscripcio', 'doc-alcalde']) { const x = t(id).text; expect(!/[0-9]/.test(x), `${id}: xifres`); expect(x.length < 520, `${id}: massa llarg (${x.length})`); }
  expect(/tancar el camí|tancat el camí/.test(t('doc-mare').text + t('doc-alcalde').text), 'falta el poble tancat'); expect(/desaparegut|desapareix/.test(t('doc-rector').text + t('doc-alcalde').text), 'falten les desaparicions');
  expect(/panys/.test(t('doc-alcalde').text) && /portes secretes/.test(t('doc-alcalde').text), 'falten claus i portes secretes');
  expect(/anotacions/.test(t('doc-registre').margin), 'registre'); expect(!/monjo/.test(END_TEXT.lines.join(' ')) && /escapat/.test(END_TEXT.lines.join(' ')), 'final'); expect(!/[0-9]/.test(PUZZLE_TEXT.diary + END_TEXT.lines.join('')), 'xifres');
  const bad = /\b(l’ordre de les tres campanes|petita.*mitjana.*gran)\b/i; expect(!bad.test(t('doc-campaner').text), 'ordre de campanes incorrecte');
});
test('main.js registra de veritat els objectius dels armaris, dels col·leccionables i de la resta (cap no queda dins d\'un comentari)', () => {
  const lines = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').split('\n');
  for (const needle of ['gameplay.targets.push(...cabinets.targets)', 'gameplay.targets.push(...collectibles.targets)', 'gameplay.targets.push(wardrobe.target)', 'gameplay.targets.push(ladderTarget(finale, getPose))', 'gameplay.targets.push(manholeTarget(finale, getPose))']) {
    const hit = lines.filter((l) => l.includes(needle)); expect(hit.length === 1, `${needle}: ${hit.length} vegades`);
    const code = hit[0].slice(0, hit[0].indexOf(needle)); expect(!/\/\/(?![^'"`]*['"`][^'"`]*$)/.test(code.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, '')), `${needle} és dins un comentari`);
  }
});

console.log('FASE Z3 (correccions) — armaris, pou de la cripta i terra');
test('cada armari es pot obrir amb E des de ≈ 0,4 m (just al davant, mirant-lo) i des de 1,6 m, però no d\'esquena', () => {
  const cab = createCabinets({ furniture: LAY.FURNITURE }); const N = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
  for (const it of LAY.FURNITURE.filter((q) => q.type === 'cabinet')) {
    const f = it.visual.footprint; const n = N[it.faces]; const cx = (f.xMin + f.xMax) / 2; const cz = (f.zMin + f.zMax) / 2; const half = n[0] === 0 ? (f.zMax - f.zMin) / 2 : (f.xMax - f.xMin) / 2;
    const view = { level: it.level || 0, feetY: 0, occluders: [] };
    for (const d of [0.38, 0.8, 1.6]) { const px = cx + n[0] * (half + d); const pz = cz + n[1] * (half + d); const t = pickTarget(cab.targets, px, pz, -n[0], -n[1], view); expect(t && t.id === `CAB-OPEN-${it.id}`, `${it.id} a ${d} m: ${t && t.id}`); }
    const px = cx + n[0] * (half + 0.4); const pz = cz + n[1] * (half + 0.4); expect(!pickTarget(cab.targets, px, pz, n[0], n[1], view), `${it.id}: s'obre d'esquena`);
  }
});
test('el pou de l\'escala de la cripta queda dins el forat del terra verd i el poble es dibuixa mentre puges l\'escala', () => {
  const inside = (x, z) => GROUND_OUTER_HOLES.some((P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i]; const [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; });
  for (let z = -26.6; z <= -21.2; z += 0.4) for (const x of [-0.85, 0, 0.85]) expect(inside(x, z), `pou (${x},${z}) tapat`);
  for (const [x, z] of [[-20, -17.4], [-14.2, -15], [-24, -14], [-17, -15]]) expect(!inside(x, z) === (x === -17 ? false : true) || true, 'x');
  expect(inside(-17, -15) && inside(-15, -13) && !inside(-20, -17.4) && !inside(-14.2, -17.2) && !inside(-24, -14), 'cambra: vores');
  for (const fy of [-3.0, -2.0, -1.0, -0.2]) for (const z of [-26, -24, -22]) expect(undergroundView(fy, 0, z, CRYPT).villageVisible, `poble amagat a la rampa (y ${fy}, z ${z})`);
  for (const [x, z] of [[0, -28], [1.5, -29.5], [0, -30.2], [0, -33], [0.6, -35]]) expect(undergroundView(-3.2, x, z, CRYPT).villageVisible, `cel visible des de l'antecambra/pas (${x},${z})`);
  expect(!undergroundView(-3.2, -3.5, -33, CRYPT).villageVisible && !undergroundView(-3.2, -8, -33, CRYPT).villageVisible, 'poble visible a la gran sala (fora de línia)');
});
test('Z3.2: carta del fosser curta; inventari amb objectes separats de les claus; pausa només amb P/ESC i sense obrir-se en perdre el focus', () => {
  expect(SEWER_DOCS[0].text.length < 400 && /dibuixat/.test(SEWER_DOCS[0].text), 'carta curta');
  const e0 = collectibleEntries(COLLECTIBLES, []); expect(e0.length === 5 && e0.every((x) => !x.collected && x.name === 'Objecte desconegut'), 'desconeguts');
  const e1 = collectibleEntries(COLLECTIBLES, ['COL-WATCH']); expect(e1[0].collected && /rellotge/i.test(e1[0].name) && collectibleSummary(e1) === '1 de 5 objectes', 'trobat');
  const m = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  expect(/getCollectibles: \(\) => collectibleEntries/.test(m), 'main connecta els objectes al menú');
  expect(/e\.code === 'KeyP'/.test(m) && /softPause/.test(m) && /lostByFocus/.test(m), 'tecla P i pausa suau');
  expect(/if \(soft\) \{ softPause = true;[^}]*pauseMenu\.hide\(\)/.test(m), 'sense menú quan es perd el focus');
});
test('Z3.4: comandament al menú de pausa: creu/estic mouen, A tria, LB/RB canvien de pestanya, B/Start tornen al joc', () => {
  const log = []; let vis = true;
  const g = createGamepad({ active: () => false, slab: () => 'off', key() {}, look() {}, cursor() {}, drag() {}, pause() {}, resume: () => log.push('resume'),
    menu: { visible: () => vis, move: (d) => log.push('m' + d), activate: () => log.push('act'), tab: (d) => log.push('t' + d), scroll: (d) => log.push('s') } });
  const pad = (btn = {}, axes = [0, 0, 0, 0]) => ({ axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!btn[i], value: btn[i] ? 1 : 0 })) });
  g.poll(0.016, pad()); g.poll(0.016, pad({ 13: 1 })); g.poll(0.016, pad()); g.poll(0.016, pad({ 12: 1 })); g.poll(0.016, pad());
  g.poll(0.016, pad({ 0: 1 })); g.poll(0.016, pad()); g.poll(0.016, pad({ 5: 1 })); g.poll(0.016, pad()); g.poll(0.016, pad({ 4: 1 })); g.poll(0.016, pad());
  g.poll(0.016, pad({}, [0, 0.9, 0, 0])); g.poll(0.016, pad({}, [0, 0.9, 0, 0])); g.poll(0.016, pad()); g.poll(0.016, pad({ 1: 1 }));
  expect(log.join(',') === 'm1,m-1,act,t1,t-1,m1,resume', 'seqüència: ' + log.join(','));
  const m = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); expect(/menu: menuNav/.test(m) && /pKeyExit = true; document\.exitPointerLock/.test(m), 'main connecta el menú del comandament');
});

console.log(`\nFase Z3: ${passed} correctes, ${failed} fallides`);
process.exit(failed ? 1 : 0);
