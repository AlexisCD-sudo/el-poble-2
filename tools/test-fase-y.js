// PROVES DE LA FASE Y (tapa de claveguera, tancat del bosc, ou d'estruç):  node tools/test-fase-y.js
// Només proves de lògica/geometria: no es veu ni se sent res des d'aquí.
import fs from 'node:fs';
import * as LAY from '../src/world/layout.js';
import { buildColliders, isPositionFree, makeCollider } from '../src/player/collisions.js';
import { createBelfry } from '../src/player/belfry.js';
import { BELFRY } from '../src/world/belfryData.js';
import { createSewer } from '../src/player/sewer.js';
import { FOREST_ENCLOSURE, EASTER_EGG, FOREST_PATH, MANHOLE, enclosurePoles, forestTrees, inEnclosure, distToPath, gardenColliders } from '../src/world/gardenData.js';
import { createGardenPuzzle } from '../src/player/gardenPuzzle.js';
import { pickTarget } from '../src/player/interactions.js';
let passed = 0; let failed = 0;
function test(n, f) { try { f(); passed++; console.log(`  ✓ ${n}`); } catch (e) { failed++; console.log(`  ✗ ${n}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const cols = buildColliders({ BUILDINGS: LAY.BUILDINGS, WALLS: LAY.WALLS, PROPS: LAY.PROPS, FURNITURE: LAY.FURNITURE, STAIRS: LAY.STAIRS });
cols.push(...buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CEM_WALLS: LAY.CEM_WALLS, CEM_PROPS: LAY.CEM_PROPS }));
createBelfry(cols, BELFRY); createSewer(cols, { B: BELFRY }); cols.push(...gardenColliders(makeCollider));
const R = 0.35; const open0 = (x, z) => isPositionFree(x, z, R, cols, undefined, 0);
const E = FOREST_ENCLOSURE;

console.log('FASE Y — tancat del bosc');
test('el mur d\'arbres és continu (separació < 2 × radi) i tanca el rectangle', () => {
  const P = enclosurePoles(); expect(P.length > 80, `arbres ${P.length}`);
  for (const [x, z] of P) { let best = Infinity; for (const [a, b] of P) { if (a === x && b === z) continue; best = Math.min(best, Math.hypot(a - x, b - z)); } expect(best < 2 * E.treeR - 0.05, `escletxa a (${x.toFixed(1)},${z.toFixed(1)}): ${best.toFixed(2)}`); }
});
test('BFS des de la porta secreta: el jugador només pot recórrer l\'interior del tancat (no s\'escapa cap a l\'horitzó)', () => {
  const step = 0.25; const key = (x, z) => `${Math.round(x / step)},${Math.round(z / step)}`; const sx = -15.45; const sz = -18.2;
  expect(open0(sx, sz), 'inici ocupat'); const seen = new Set([key(sx, sz)]); const q = [[sx, sz]]; let n = 0; let nearFire = false; let nearEgg = false;
  while (q.length) {
    const [x, z] = q.pop(); n++;
    expect(inEnclosure(x, z, -0.3) || (z > -18.4 && z < E.zMax + 0.9 && x > -16.5 && x < -14), `s'escapa a (${x.toFixed(2)},${z.toFixed(2)})`);
    if (Math.hypot(x - FOREST_PATH.fire.x, z - FOREST_PATH.fire.z) < 2) nearFire = true; if (Math.hypot(x - EASTER_EGG.x, z - EASTER_EGG.z) < EASTER_EGG.range - 0.3) nearEgg = true;
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const nx = x + dx; const nz = z + dz; const k = key(nx, nz); if (!seen.has(k) && open0(nx, nz)) { seen.add(k); q.push([nx, nz]); } }
  }
  expect(n > 30000, `zona massa petita (${n})`);
  // Fase Z: l'interior és TRANSITABLE: cada punt lliure del bosc (a ≥ 2 m del mur) s'ha d'abastar des de la porta; i els pals del camí tenen passos laterals
  let free = 0; let reach = 0; for (let x = -60; x < 0; x += 0.75) for (let z = -92; z < -18; z += 0.75) { if (!inEnclosure(x, z, 2) || !open0(x, z)) continue; free++; if (seen.has(key(Math.round(x / step) * step, Math.round(z / step) * step)) || seen.has(key(x, z))) reach++; }
  expect(free > 3000 && reach / free > 0.97, `només ${(100 * reach / free).toFixed(1)} % del bosc és abastable`); expect(nearFire, 'no s\'arriba a la foguera'); expect(nearEgg, 'no s\'arriba a l\'ou');
});
test('el terra del bosc cobreix tot el tancat (polígon) i no s\'estén cap a l\'església', () => {
  const g = read('../src/world/garden.js'); const m = g.match(/const x0 = (-?[\d.]+); const x1 = (-?[\d.]+); const z0 = (-?[\d.]+); const z1 = (-?[\d.]+);/); expect(m, 'regió del terra');
  const [x0, x1, z0, z1] = m.slice(1).map(Number); for (const [x, z] of E.poly) expect(x > x0 && x < x1 && z > z0 && z < z1 + 0.5, `vèrtex fora del terra ${x},${z}`);
  expect(/inEnclosure\(cxq, czq, -2\.2\)/.test(g) && /cxq > -4\.5 && czq > -22/.test(g), 'no s\'omet sota l\'església');
});
test('els arbres del bosc interior: dins el tancat, lluny del camí/clariana/niu, separats (hi ha passos) i amb col·lisió de tronc petita', () => {
  const g = read('../src/world/garden.js'); expect(/for \(const \[x, z\] of forestTrees\(\)\) pine2\(x, z\)/.test(g), 'pine2 usa forestTrees');
  const T = forestTrees(); expect(T.length > 80, `pocs arbres ${T.length}`);
  for (const [x, z] of T) { expect(inEnclosure(x, z, 2.5), 'fora'); expect(distToPath(x, z) > FOREST_PATH.wallOff + 1.5, 'al camí'); expect(Math.hypot(x - EASTER_EGG.x, z - EASTER_EGG.z) > 3, 'al niu'); }
  const poles = enclosurePoles(); expect(poles.length > 150, 'renglera'); expect(cols.filter((c) => String(c.id).startsWith('GAR-FT-')).length === T.length, 'colliders GAR-FT');
});
console.log('FASE Y — ou d\'estruç');
test('l\'ou és lluny del camí (≥ 12 m), dins el tancat i a prop d\'una paret d\'arbres, i el text és el demanat', () => {
  expect(distToPath(EASTER_EGG.x, EASTER_EGG.z) >= 25, 'massa a prop del camí'); expect(Math.hypot(EASTER_EGG.x - FOREST_PATH.clearing.x, EASTER_EGG.z - FOREST_PATH.clearing.z) > 25, 'massa a prop de la clariana'); expect(inEnclosure(EASTER_EGG.x, EASTER_EGG.z, 6), 'no és dins');
  expect(EASTER_EGG.text.includes('Si has arribat fins aquí, és que en saps un ou!') && EASTER_EGG.title === 'Ou d\'estruç', 'text');
  expect(/^[\x20-\x7e·àèéíòóúïüçÀÈÉÍÒÓÚÏÜÇ'’]*$/.test(EASTER_EGG.text + EASTER_EGG.prompt), 'caràcters fora de la font');
});
test('E a l\'ou mostra el missatge (objectiu seleccionable només a prop) i no canvia l\'estat desat', () => {
  const p = createGardenPuzzle({ colliders: [] }); const before = JSON.stringify(p.snapshot());
  const t = p.targets.find((x) => x.id === EASTER_EGG.id); expect(t, 'sense objectiu');
  const pick = (x, z) => pickTarget(p.targets, x, z, 1, 0, { level: 0, feetY: 0, occluders: [] });
  const near = pick(EASTER_EGG.x - 1.0, EASTER_EGG.z); expect(near && near.id === EASTER_EGG.id, 'no es tria a prop'); expect(!pick(EASTER_EGG.x - 8, EASTER_EGG.z), 'es tria de lluny');
  t.use(); expect(p.message === EASTER_EGG.text, 'missatge'); expect(JSON.stringify(p.snapshot()) === before, 'canvia l\'estat');
});
console.log('FASE Y — tapa de claveguera');
test('la sortida és al racó sud-est del jardí, amb el gronxador lluny', () => {
  expect(MANHOLE.x > -14 && MANHOLE.z > -5.5, 'no és al racó'); expect(open0(MANHOLE.exit.x, MANHOLE.exit.z), 'sortida ocupada'); expect(!open0(MANHOLE.x, MANHOLE.z), 'la tapa no bloqueja');
});
console.log('FASE Y — resolució i interfície');
import { computeRenderSize } from '../src/render/viewport.js';
import { RESPONSIVE_CSS, UI_MIN_PX } from '../src/ui/responsiveUI.js';
test('resolució interna limitada (pantalla 4K → ≤ 2 M de píxels, mateixa proporció) i sense canvis en finestres petites', () => {
  const a = computeRenderSize(3840, 2160); expect(a.width * a.height <= 1920 * 1080 + 4000 && Math.abs(a.width / a.height - 3840 / 2160) < 0.01, `4K ${a.width}x${a.height}`);
  const b = computeRenderSize(2560, 1440); expect(b.width <= 1920 && Math.abs(b.width / b.height - 16 / 9) < 0.01, '1440p');
  const c = computeRenderSize(1280, 720); expect(c.width === 1280 && c.height === 720 && c.scale === 1, 'petita'); const d = computeRenderSize(5120, 1440); expect(d.width * d.height <= 1920 * 1080 + 4000, 'ultraample');
  for (const bad of [[0, 0], [NaN, 5], [-3, -3]]) { const e = computeRenderSize(...bad); expect(e.width >= 2 && e.height >= 2 && Number.isFinite(e.width + e.height), 'entrades invàlides'); }
  const m = read('../src/main.js'); expect(/computeRenderSize\(window\.innerWidth, window\.innerHeight\)/.test(m) && (m.match(/applyRenderSize\(\)/g) || []).length >= 2 && !/renderer\.setSize\(window/.test(m), 'main.js usa la mida limitada a l\'inici i en redimensionar');
});
test('menú de pausa minimalista: sense zoom gran, mides petites però ≥ mínim, pestanyes a dalt i textos de joc petits al mòbil', () => {
  expect(!/zoom: 1\.[39]/.test(RESPONSIVE_CSS) && /min\(94vw, 900px\)/.test(RESPONSIVE_CSS) && /\.fv-hud \{ zoom: 0\.7; \}/.test(RESPONSIVE_CSS), 'css');
  const sizes = [...RESPONSIVE_CSS.matchAll(/font-size:\s*(\d+)px/g)].map((x) => Number(x[1])); expect(sizes.length > 20 && Math.max(...sizes) <= 21 && Math.min(...sizes) >= UI_MIN_PX, 'mides ' + [Math.min(...sizes), Math.max(...sizes)]);
  const m = read('../src/main.js'); expect((m.match(/className = 'fv-hud'/g) || []).length === 3 && /classList\.add\('fv-hud'\)/.test(m), 'classes fv-hud');
});
import { createFinale } from '../src/player/finale.js';
import { manholeTarget } from '../src/player/finaleDirector.js';
import { FINALE } from '../src/world/gardenData.js';
console.log('FASE Z — tornar a baixar per la tapa');
test('des del jardí (fase done) es pot baixar: negre, apareix al peu de l\'escala (nivell −1) i torna a poder pujar', () => {
  const f = createFinale(); f.restore(true, { x: MANHOLE.exit.x, z: MANHOLE.exit.z }); expect(f.phase === 'done', 'no és done');
  expect(!f.startClimb(0, 0, 0, 0), 'no s\'hauria de poder pujar des del jardí');
  const t = manholeTarget(f, () => ({ x: MANHOLE.exit.x, z: MANHOLE.exit.z, yaw: 0, pitch: 0 })); expect(t.enabled() && /baixar/.test(t.prompt()), 'objectiu');
  expect(f.startDescend(MANHOLE.exit.x, MANHOLE.exit.z, 1, 0), 'no arrenca'); expect(f.busy && !t.enabled(), 'ocupat');
  let maxMask = 0; let last; for (let i = 0; i < 600 && f.phase === 'descend'; i++) { last = f.update(1 / 60, { x: 0, z: 0, feetY: 0, yaw: 0, pitch: 0, doorOpen: true }); maxMask = Math.max(maxMask, last.mask); expect(Number.isFinite(last.pose.x + last.pose.z + last.pose.eyeY + last.mask), 'NaN'); }
  expect(f.phase === 'ready' && maxMask === 1, 'fase final ' + f.phase); expect(Math.abs(last.pose.x - FINALE.climbStart.x) < 1e-6 && last.pose.level === -1 && last.mask < 0.05, 'pose final');
  expect(f.ladderUsable && !f.startDescend(0, 0, 0, 0) && !t.enabled(), 'a baix només es pot pujar'); expect(f.startClimb(FINALE.climbStart.x, FINALE.climbStart.z, 0, 0), 'no es pot tornar a pujar');
  const g = createFinale(); g.restore(true, { x: MANHOLE.exit.x, z: MANHOLE.exit.z }); g.startDescend(0, 0, 0, 0); g.abort(); expect(g.phase === 'ready', 'abort no allibera');
});
console.log(`\nFase Y: ${passed} correctes, ${failed} fallides`); process.exit(failed ? 1 : 0);
