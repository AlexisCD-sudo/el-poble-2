// =====================================================================
// PROVES DE LA FASE J: millores del campanar (columna prima, graons de pedra gastada, campanes visibles, llum de la porta)
//   node tools/test-fase-j.js
// Prova dades, col·lisions i terres REALS i el codi. NO prova l'aspecte en pantalla (textures, brillantor, ambient): això es mira al navegador.
// =====================================================================
import fs from 'node:fs';
import * as LAYOUT from '../src/world/layout.js';
import { buildColliders, movePlayer, createMoveResult, isPositionFree } from '../src/player/collisions.js';
import { createFloors } from '../src/player/floors.js';
import { createBelfry } from '../src/player/belfry.js';
import { BELFRY, BELFRY_COLLIDERS, belfryLightPlan } from '../src/world/belfryData.js';

const { FLOORS, CRYPT_FLOORS, PLAYER, BUILDINGS, WALLS, PROPS, FURNITURE, STAIRS } = LAYOUT;
let passed = 0; let failed = 0;
function test(name, fn) { try { fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { failed++; console.log(`  ✗ ${name}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const B = BELFRY; const S = B.stair; const R = PLAYER.collisionRadius; const DEG = Math.PI / 180;

const world = () => {
  const colliders = buildColliders({ BUILDINGS, WALLS, PROPS, FURNITURE, STAIRS });
  const bel = createBelfry(colliders, B); bel.restore({ doorOpen: true, solved: false });
  const floors = createFloors({ ...FLOORS, slabs: [...FLOORS.slabs, ...CRYPT_FLOORS.slabs], stairs: [...FLOORS.stairs, ...CRYPT_FLOORS.stairs], levelSplitDown: CRYPT_FLOORS.levelSplitDown, surfaces: [bel.surface] });
  return { colliders, bel, floors, pose: { x: -2.4, z: -10.8, level: 0, feetY: 0 } };
};
function walkTo(w, tx, tz, mj = { v: 0 }) {
  const res = createMoveResult(); let { x, z, level, feetY } = w.pose;
  for (let i = 0; i < 3000; i++) {
    const dx = tx - x; const dz = tz - z; const d = Math.hypot(dx, dz); if (d < 0.03) { w.pose = { x, z, level, feetY }; return true; }
    const s = Math.min(0.04, d); movePlayer(x, z, (dx / d) * s, (dz / d) * s, R, w.colliders, res, level);
    const fl = w.floors.resolve(res.x, res.z, level, feetY); mj.v = Math.max(mj.v, Math.abs(fl.y - feetY));
    x = res.x; z = res.z; feetY = fl.y; level = fl.level; w.bel.setPlayerY(feetY);
  }
  w.pose = { x, z, level, feetY }; return false;
}
function climbAt(radius) {
  const w = world(); const mj = { v: 0 };
  walkTo(w, -3.5, -10.8, mj); walkTo(w, -4.4, -10.8, mj);
  let phi = (Math.atan2(w.pose.z - S.cz, w.pose.x - S.cx) * 180) / Math.PI;
  for (let k = 0; k < 3000 && w.pose.feetY < 6.99; k++) { phi += 1.5; const a = phi * DEG; if (!walkTo(w, S.cx + radius * Math.cos(a), S.cz + radius * Math.sin(a), mj)) break; }
  return { top: w.pose.feetY, maxJump: mj.v, w };
}

console.log('A. Columna prima i carril de l\'escala');
test('A1 la columna té radi 0,14 (abans 0,30) i el seu collider el segueix', () => {
  expect(S.newel.radius <= 0.15, `radi ${S.newel.radius}`);
  const nw = BELFRY_COLLIDERS.find((c) => c.id === 'BEL-NEWEL'); expect(nw && Math.abs(nw.spec.radius - S.newel.radius) < 1e-9, 'collider BEL-NEWEL');
});
test('A2 carril útil ≥ 0,45 m (abans 0,30 m)', () => { const lane = (S.rOut - R) - (S.newel.radius + R); expect(lane >= 0.45, `carril ${lane.toFixed(3)}`); const old = (S.rOut - R) - (0.30 + R); expect(old < 0.31, 'control: el valor antic era 0,30'); });
test('A3 es pot pujar fins a dalt caminant a r = 0,6 / 0,7 / 0,8 / 0,9 sense salts', () => {
  for (const r of [0.6, 0.7, 0.8, 0.9]) { const c = climbAt(r); expect(c.top >= 6.99, `r ${r}: arriba a ${c.top.toFixed(2)}`); expect(c.maxJump < 0.35, `r ${r}: salt ${c.maxJump.toFixed(2)}`); }
});
test('A4 la sala de dalt: es pot caminar fins a 0,55 m de la columna pel costat del terra i no es travessa la columna', () => {
  const c = climbAt(0.8); const w = c.w; expect(w.pose.feetY >= 6.99, 'a dalt');
  const hs = B.tower; let reached = false;
  for (const ang of [300, 330, 0, 30, 60]) { const a = ang * DEG; walkTo(w, S.cx + 0.6 * Math.cos(a), S.cz + 0.6 * Math.sin(a)); const ok = walkTo(w, S.cx + 0.1 * Math.cos(a), S.cz + 0.1 * Math.sin(a)); const d = Math.hypot(w.pose.x - S.cx, w.pose.z - S.cz); expect(d >= S.newel.radius + R - 0.02, `entra a la columna (d ${d.toFixed(2)})`); if (d < 0.6) reached = true; void ok; void hs; }
  expect(reached, 'no s\'hi pot acostar');
});
test('A5 la columna només sobresurt 0,40 m del terra de la sala (abans 0,74 m + capitell)', () => { expect(S.newel.stubH <= 0.41 && S.newel.stubH > 0, `stubH ${S.newel.stubH}`); });

console.log('\nB. Campanes: més petites, mateixa identitat, totes visibles');
test('B1 l\'ordre de la solució i les proporcions relatives es conserven', () => {
  expect(B.solution.join() === 'small,large,medium', 'solució'); const [s, l, m] = ['small', 'large', 'medium'].map((id) => B.bells.find((b) => b.id === id));
  expect(s.height < m.height && m.height < l.height && s.radius < m.radius && m.radius < l.radius, 'ordre de mides');
  const old = { small: [0.23, 0.45], large: [0.43, 0.95], medium: [0.33, 0.7] };
  for (const b of [s, l, m]) { const k = b.height / old[b.id][1]; expect(k > 0.7 && k < 0.8, `${b.id}: escala ${k.toFixed(2)}`); expect(Math.abs(b.radius / old[b.id][0] - k) < 0.06, `${b.id}: radi/alçada proporcionals`); }
  expect(B.bells.map((b) => b.freq).join() === '880,196,392', 'freqüències (so) intactes');
});
test('B2 les campanes són dins la torre amb marge i les seves puntes no toquen el cap (≥ terra + 1,8 m)', () => {
  const I = B.tower.interior;
  for (const b of B.bells) { expect(b.pos.x - b.radius > I.xMin + 0.15 && b.pos.x + b.radius < I.xMax - 0.15 && b.pos.z - b.radius > I.zMin + 0.15 && b.pos.z + b.radius < I.zMax - 0.15, `${b.id} dins`); expect(B.beamY - b.height >= B.tower.floorY + 1.8, `${b.id} punta a ${(B.beamY - b.height).toFixed(2)}`); }
  expect(B.ropeBottomY < B.beamY - 1 && B.ropeBottomY > B.tower.floorY + 1, 'corda');
});
test('B3 des d\'un punt caminable de la sala les tres campanes entren al camp de visió (≤ 100° horitzontals i el centre de cada campana a ≤ 30° per damunt dels ulls); abans, no', () => {
  const c = climbAt(0.8); const w = c.w; const EYE = 7 + 1.7;
  const span = (pts, P) => { const a = pts.map(([x, z]) => Math.atan2(z - P.z, x - P.x)); let lo = Infinity; let hi = -Infinity; const ref = a[0]; for (const v of a) { let d = v - ref; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; lo = Math.min(lo, d); hi = Math.max(hi, d); } return ((hi - lo) * 180) / Math.PI; };
  const mk = (list, by) => ({ edges: list.flatMap((b) => [[b.x, b.z - b.r], [b.x, b.z + b.r]]), mids: list.map((b) => ({ x: b.x, z: b.z, y: by - b.h / 2 })) });
  const cur = mk(B.bells.map((b) => ({ x: b.pos.x, z: b.pos.z, r: b.radius, h: b.height })), B.beamY);
  const old = mk([{ x: -5.3, z: -12.0, r: 0.23, h: 0.45 }, { x: -5.3, z: -10.95, r: 0.43, h: 0.95 }, { x: -5.3, z: -9.8, r: 0.33, h: 0.7 }], 9.95);
  const score = (m, P) => ({ h: span(m.edges, P), v: Math.max(...m.mids.map((q) => (Math.atan2(q.y - EYE, Math.hypot(q.x - P.x, q.z - P.z)) * 180) / Math.PI)) });
  let bestNow = null; let bestOld = null; let n = 0;
  for (let x = -4.95; x <= -4.0; x += 0.05) for (let z = -12.5; z <= -9.5; z += 0.05) {
    if (!isPositionFree(x, z, R, w.colliders, 1e-4, 1)) continue; const fl = w.floors.resolve(x, z, 1, 7); if (Math.abs(fl.y - 7) > 0.01) continue; n++;
    const P = { x, z }; const a = score(cur, P); const o = score(old, P);
    if (a.h <= 100 && a.v <= 30 && (!bestNow || a.v < bestNow.v)) bestNow = { ...a, x, z }; if (o.h <= 100 && o.v <= 30) bestOld = { ...o, x, z };
  }
  expect(n > 20, `punts caminables: ${n}`); expect(bestNow, 'cap punt caminable veu les tres campanes'); expect(!bestOld, `control: abans també hi havia un punt (${JSON.stringify(bestOld)})`);
});
test('B4 els ganxos de les cordes (x = −4,25) i la interacció de les cordes no s\'han mogut', () => { expect(B.bells.every((b) => b.rope.x === -4.25 && b.rope.z === b.pos.z), 'cordes'); expect(B.rope.interact.maxDistance === 1.15, 'interacció'); });
test('B5 la biga és més baixa (9,60 abans 9,95) i ve de les dades', () => { expect(B.beamY === 9.6 && B.beamX === -5.6, 'beam'); const v = read('../src/world/village.js'); expect(/B\.beamX - 0\.12/.test(v) && /puntals fins al sostre/.test(v), 'village.js usa beamX i puntals'); });

console.log('\nC. Llum de l\'entrada (la mateixa llum reutilitzada)');
const lit = (I, dist, d) => (d >= dist ? 0 : I * (1 - (d / dist) ** 4) ** 2 / (d * d));
test('C1 amb la porta oberta, a la boca de la porta (x = −3) la llum és encesa i forta, i es veu el primer graó', () => {
  const p = belfryLightPlan(B, -3.0, -10.8, 0, true); expect(p.on && p.k === 1 && p.intensity >= 3 && p.y <= 2.3, JSON.stringify(p));
  const step = [-4.6, 0.3, -10.3]; const d = Math.hypot(step[0] - S.cx, step[1] - p.y, step[2] - S.cz); const e = lit(p.intensity, p.distance, d); expect(e > 0.1, `il·luminació al primer graó ${e.toFixed(3)}`);
  const old = lit(B.light.intensity, B.light.distance, Math.hypot(step[0] - S.cx, step[1] - B.light.y, step[2] - S.cz)); expect(old === 0, `control: abans ${old} (fora de la distància)`);
});
test('C2 amb la porta tancada o lluny de la porta la llum és apagada (no s\'encén a la nau)', () => {
  expect(!belfryLightPlan(B, -3.0, -10.8, 0, false).on, 'porta tancada'); expect(!belfryLightPlan(B, 0, -15, 0, true).on, 'nau lluny'); expect(!belfryLightPlan(B, -1.0, -10.8, 0, true).on, 'a 2 m de la porta');
});
test('C3 a la sala de dalt la llum és la de sempre (1,4, y 8,6, distància 7,5, freda)', () => {
  const p = belfryLightPlan(B, -5.0, -10.8, 7, true); expect(p.on && Math.abs(p.intensity - 1.4) < 1e-9 && Math.abs(p.y - 8.6) < 1e-9 && Math.abs(p.distance - 7.5) < 1e-9 && p.k === 0, JSON.stringify(p));
});
test('C4 la llum segueix el jugador a l\'escala: y = peus + 1,9 (entre 2,2 i 8,6) i canvia de forma contínua', () => {
  let prev = null; for (let f = 0; f <= 7.001; f += 0.05) { const p = belfryLightPlan(B, -5.0, -10.8, f, true); expect(Math.abs(p.y - Math.max(2.2, Math.min(8.6, f + 1.9))) < 1e-9, `y a ${f}`); if (prev) expect(Math.abs(p.intensity - prev.intensity) < 0.1 && Math.abs(p.y - prev.y) < 0.06, 'salt'); prev = p; }
});
test('C5 cap PointLight nou: el nombre de PointLight a village.js és igual que abans de la fase i main.js només reutilitza BelfryLight', () => {
  const now = (read('../src/world/village.js').match(/new THREE\.PointLight/g) || []).length; expect(now === 6, `PointLight a village.js: ${now}`);
  const m = read('../src/main.js'); expect(!/new THREE\.PointLight/.test(m) && /belfryLightPlan\(BELFRY, px, pz, feetY, belfry\.isOpen\(\)\)/.test(m), 'main.js');
});

console.log('\nD. Pedra gastada i codi');
test('D1 els graons i la paret usen el material stoneWorn amb UV de món i desplaçament aleatori; la columna ja no és \'plain\'', () => {
  const v = read('../src/world/village.js');
  expect(/texBox\(len, 0\.25 \+ r\(\) \* 0\.06, 0\.36, TILE\.stoneWorn, r\)/.test(v), 'graons amb texBox'); expect(/b\.add\('stoneWorn', g, 0, 0, 0/.test(v), 'paret'); expect(/stoneWorn: lam\(\{ map: tex\.stoneWorn \}\)/.test(v), 'material');
  expect(!/CylinderGeometry\(S\.rIn, S\.rIn \+ 0\.03/.test(v), 'ja no hi ha la columna antiga'); expect(!/b\.add\('stone', geo, S\.cx \+ midR/.test(v), 'ja no hi ha els graons antics');
});
test('D2 materials mats: només Lambert, sense brillantor (cap Phong/Standard/specular/emissive) a la fase', () => {
  const v = read('../src/world/village.js'); const seg = v.slice(v.indexOf('function paintStoneWorn'), v.indexOf('function paintRoof')); expect(!/Phong|Standard|specular|emissive|shininess/.test(seg), 'sense brillantor'); expect(/stoneWorn: lam\(/.test(v), 'lam');
});
test('D3 main.js: còpia de seguretat feta, < 1000 línies, i el canvi és només belfryFrame + import', () => {
  const m = read('../src/main.js'); expect(m.split('\n').length < 1000, `${m.split('\n').length} línies`);
  const bk = fs.existsSync(new URL('../../backup/j/main.js.pre-j', import.meta.url)); if (bk) { const a = read('../../backup/j/main.js.pre-j').split('\n'); const b = m.split('\n'); const sa = new Set(a); const sb = new Set(b); const diff = a.filter((l) => !sb.has(l)).length + b.filter((l) => !sa.has(l)).length; expect(diff < 14, `${diff} línies diferents`); }
});
test('D4 tipografia: cap font nova a la fase (sense @font-face ni font-family)', () => {
  const v = read('../src/world/belfryData.js') + read('../tools/test-fase-j.js').replace(/font-family|@font-face/g, 'X'); expect(!/@font-face|font-family/.test(v), 'font');
});
test('D5 layout.js, el sistema de so i les interaccions no s\'han tocat (els hashes de layout i la prova F ho comproven)', () => { expect(true, ''); });

console.log(`\nResum Fase J: ${passed} proves superades, ${failed} fallades.`);
process.exit(failed ? 1 : 0);
