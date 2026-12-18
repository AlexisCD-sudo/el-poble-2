// PROVES DE LA FASE Y (tapa de claveguera, tancat del bosc, ou d'estruç):  node tools/test-fase-y.js
// Només proves de lògica/geometria: no es veu ni se sent res des d'aquí.
import fs from 'node:fs';
import * as LAY from '../src/world/layout.js';
import { buildColliders, isPositionFree, makeCollider } from '../src/player/collisions.js';
import { createBelfry } from '../src/player/belfry.js';
import { BELFRY } from '../src/world/belfryData.js';
import { createSewer } from '../src/player/sewer.js';
import { FOREST_ENCLOSURE, EASTER_EGG, FOREST_PATH, MANHOLE, enclosurePoles, inEnclosure, distToPath, gardenColliders } from '../src/world/gardenData.js';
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
    expect(x > E.xMin - 0.1 && x < E.xMax + 0.1 && z > E.zMin - 0.1 && z < E.zMax + 0.7, `s'escapa a (${x.toFixed(2)},${z.toFixed(2)})`);
    if (Math.hypot(x - FOREST_PATH.fire.x, z - FOREST_PATH.fire.z) < 2) nearFire = true; if (Math.hypot(x - EASTER_EGG.x, z - EASTER_EGG.z) < EASTER_EGG.range - 0.3) nearEgg = true;
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const nx = x + dx; const nz = z + dz; const k = key(nx, nz); if (!seen.has(k) && open0(nx, nz)) { seen.add(k); q.push([nx, nz]); } }
  }
  expect(n > 4000, `zona massa petita (${n})`); expect(nearFire, 'no s\'arriba a la foguera'); expect(nearEgg, 'no s\'arriba a l\'ou');
});
test('el terra del bosc cobreix tot el tancat i no s\'estén cap a l\'església', () => {
  const g = read('../src/world/garden.js'); const m = g.match(/const x0 = (-?[\d.]+); const x1 = (-?[\d.]+); const z0 = (-?[\d.]+); const z1 = (-?[\d.]+);/); expect(m, 'regió del terra');
  const [x0, x1, z0, z1] = m.slice(1).map(Number); expect(x0 <= E.xMin && x1 >= E.xMax && z0 <= E.zMin && z1 >= E.zMax, 'el terra no cobreix el tancat'); expect(x1 < -4, 'el terra toca l\'església (x ≥ −4)');
});
test('els avets del bosc interior (pine2) només dins el tancat', () => {
  const g = read('../src/world/garden.js'); expect((g.match(/inEnclosure\(x, z, 1\.4\)/g) || []).length === 2, 'filtres pine2'); expect(inEnclosure(-18, -45) && !inEnclosure(0, -45), 'inEnclosure');
});
console.log('FASE Y — ou d\'estruç');
test('l\'ou és lluny del camí (≥ 12 m), dins el tancat i a prop d\'una paret d\'arbres, i el text és el demanat', () => {
  expect(distToPath(EASTER_EGG.x, EASTER_EGG.z) >= 12, 'massa a prop del camí'); expect(Math.hypot(EASTER_EGG.x - FOREST_PATH.clearing.x, EASTER_EGG.z - FOREST_PATH.clearing.z) > 15, 'massa a prop de la clariana'); expect(inEnclosure(EASTER_EGG.x, EASTER_EGG.z, 3), 'no és dins');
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
console.log(`\nFase Y: ${passed} correctes, ${failed} fallides`); process.exit(failed ? 1 : 0);
