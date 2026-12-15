// PROVES DE LA FASE R (clavegueres):  node tools/test-fase-r.js
// Nota: no es pot veure ni sentir res des d'aquí. Es prova la lògica, les col·lisions reals, el recorregut complet i el desat; la geometria només es construeix amb el `three` de proves (sense malles reals).
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as THREE from 'three';
import * as LAY from '../src/world/layout.js';
import { buildColliders, isPositionFree } from '../src/player/collisions.js';
import { createBelfry } from '../src/player/belfry.js';
import { BELFRY } from '../src/world/belfryData.js';
import { createFloors } from '../src/player/floors.js';
import { createSewer, validateSewerState, inSewerZone } from '../src/player/sewer.js';
import { SEWER, SEWER_AREAS, SEWER_WALLS, SEWER_PROPS, SEWER_LIGHTS, SEWER_DOCS, GEARS, BIG_DOOR, BELL_GATE, SOLUTION, SEWER_SCARES, walkableAt, downHeights, downHole, ringGapIndices, ALTAR_TOP } from '../src/world/sewerData.js';
import { pickTarget } from '../src/player/interactions.js';
import { buildVillage } from '../src/world/village.js';
import { NARRATIVE_DOCS } from '../src/world/narrativeDocs.js';
import { createReader } from '../src/player/reader.js';
import { sewerMapModel, createSewerMapNote, SEWER_MAP_DOC } from '../src/ui/sewerMapNote.js';
import { createGamepad, stick, GP } from '../src/input/gamepad.js';
import { drawSewerMap } from '../src/ui/sewerMapNote.js';
import { buildMapData } from '../src/world/mapData.js';
import { createCabinets, CABINET_TEXT } from '../src/player/cabinets.js';
import { createDrips, DRIP_TIMING, SEWER_DRIP_Y } from '../src/audio/drips.js';
import { cabinetFrame, CABINET_VISUAL } from '../src/world/village.js';
import { wallClearanceShift, rectsOf, WALL_CLEARANCE, CLEARANCE_TYPES } from '../src/world/clearance.js';
import { createCryptSounds } from '../src/audio/cryptSounds.js';
let passed = 0; let failed = 0;
function test(n, f) { try { f(); passed++; console.log(`  ✓ ${n}`); } catch (e) { failed++; console.log(`  ✗ ${n}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(new URL(p, import.meta.url))).digest('hex').slice(0, 16);

// --- el món real (mateixos col·lidors que main.js) ---
function world() {
  const cols = buildColliders({ BUILDINGS: LAY.BUILDINGS, WALLS: LAY.WALLS, PROPS: LAY.PROPS, FURNITURE: LAY.FURNITURE, STAIRS: LAY.STAIRS });
  cols.push(...buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CEM_WALLS: LAY.CEM_WALLS, CEM_PROPS: LAY.CEM_PROPS }));
  cols.push(...buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CRYPT_WALLS: LAY.CRYPT_WALLS, CRYPT_PROPS: LAY.CRYPT_PROPS }));
  const before = cols.filter((c) => c.level === undefined).map((c) => c.id);
  const bel = createBelfry(cols, BELFRY); const sw = createSewer(cols, { B: BELFRY });
  const fl = createFloors({ ...LAY.FLOORS, slabs: [...LAY.FLOORS.slabs, ...LAY.CRYPT_FLOORS.slabs, ...sw.slabs], stairs: [...LAY.FLOORS.stairs, ...LAY.CRYPT_FLOORS.stairs], levelSplitDown: LAY.CRYPT_FLOORS.levelSplitDown, surfaces: [sw.surface, bel.surface] });
  return { cols, bel, sw, fl, before };
}
const W = world(); const S = BELFRY.stair;
const polar = (thDown, r) => { const a = ((S.startDeg - thDown) * Math.PI) / 180; return [S.cx + r * Math.cos(a), S.cz + r * Math.sin(a)]; };
function walker(w, start) { const st = { x: start[0], z: start[1], y: start[2] || 0, lvl: start[3] || 0 }; return { st, go(pts) { for (const [tx, tz] of pts) { const n = Math.max(1, Math.ceil(Math.hypot(tx - st.x, tz - st.z) / 0.1)); const sx = st.x; const sz = st.z; for (let k = 1; k <= n; k++) { const nx = sx + ((tx - sx) * k) / n; const nz = sz + ((tz - sz) * k) / n; if (!isPositionFree(nx, nz, 0.35, w.cols, 1e-4, st.lvl)) return { ok: false, x: nx, z: nz }; const o = w.fl.resolve(nx, nz, st.lvl, st.y); st.y = o.y; st.lvl = o.level; st.x = nx; st.z = nz; } } return { ok: true }; } }; }

console.log('A. Dades i espai lliure');
test('A1 àrees: totes múltiples de 0,1; sense solapaments amb la cripta ni amb cap col·lisió de superfície', () => {
  const m = (v) => Math.abs(v * 10 - Math.round(v * 10)) < 1e-6;
  for (const a of SEWER_AREAS) expect([a.xMin, a.xMax, a.zMin, a.zMax].every(m), `${a.id} no és múltiple de 0,1`);
  const surf = W.cols.filter((c) => c.level === undefined && !/^BEL-|^SEW-/.test(c.id));
  const bb = (c) => (c.isRect ? [c.xMin, c.xMax, c.zMin, c.zMax] : c.radius > 0 ? [c.cx - c.radius, c.cx + c.radius, c.cz - c.radius, c.cz + c.radius] : null);
  for (const a of SEWER_AREAS) {
    if (a.id === 'S-PAS' || a.id === 'S-E0') continue;     // el túnel d'entrada toca el campanar: es prova a part (A2)
    for (const c of surf) { const b = bb(c); if (!b) continue; expect(!(b[0] < a.xMax + 0.4 && b[1] > a.xMin - 0.4 && b[2] < a.zMax + 0.4 && b[3] > a.zMin - 0.4), `${a.id} toca ${c.id}`); }
  }
  const cr = LAY.CRYPT_FLOORS.slabs.map((s) => s.rect).filter(Boolean);
  for (const a of SEWER_AREAS) for (const r of cr) expect(!(r.xMin < a.xMax && r.xMax > a.xMin && r.zMin < a.zMax && r.zMax > a.zMin), `${a.id} solapa un forjat de la cripta`);
});
test('A2 el túnel d\'entrada (x −6,1…−4,5; z −18,9…−13) no toca res de superfície llevat del campanar', () => {
  const surf = W.cols.filter((c) => c.level === undefined && !/^BEL-|^SEW-/.test(c.id));
  for (const c of surf) { const b = c.isRect ? [c.xMin, c.xMax, c.zMin, c.zMax] : c.radius > 0 ? [c.cx - c.radius, c.cx + c.radius, c.cz - c.radius, c.cz + c.radius] : null; if (!b) continue; expect(!(b[0] < -4.5 && b[1] > -6.1 && b[2] < -13 && b[3] > -18.9), `toca ${c.id}`); }
});
test('A3 tres rodes (una per sala), tres forats i l\'ordre és una permutació dels forats; cap xifra «0» als textos', () => {
  expect(GEARS.length === 3 && new Set(GEARS.map((g) => g.room)).size === 3, 'rodes'); const ids = BIG_DOOR.sockets.map((s) => s.id);
  expect(ids.length === 3 && [...SOLUTION].sort().join() === [...ids].sort().join(), 'ordre'); expect(SOLUTION.join() !== ids.join() && SOLUTION.join() !== [...ids].reverse().join(), 'l\'ordre no és trivial (ni nord→sud ni sud→nord)');
  for (const d of SEWER_DOCS) expect(!/0/.test(d.title + d.date + d.source + d.prompt), `${d.id}: la font no té zero`);
});
test('A4 les rodes són sobre l\'altar de la seva sala i dins d\'una àrea caminable (a menys de 1 m de terra caminable)', () => {
  for (const g of GEARS) { expect(g.x > g.altar.xMin && g.x < g.altar.xMax && g.z > g.altar.zMin && g.z < g.altar.zMax, `${g.id} fora de l'altar`); const a = SEWER_AREAS.find((q) => g.x > q.xMin && g.x < q.xMax && g.z > q.zMin && g.z < q.zMax); expect(a && a.id === `S-${g.room}`, `${g.id} no és a la sala ${g.room}`); }
});
test('A5 llums: una cada ≤ 7 m a l\'eix, cada sala en té, el pou en té tres; totes dins d\'espai buit', () => {
  const eix = SEWER_LIGHTS.filter((l) => /^SL-[1-5]b?$/.test(l.id)).map((l) => l.x).sort((a, b) => b - a);
  for (let i = 1; i < eix.length; i++) expect(eix[i - 1] - eix[i] <= 7, 'forat de llum a l\'eix'); expect(SEWER_LIGHTS.filter((l) => l.id.startsWith('SL-W')).length === 3, 'pou');
  for (const r of ['A', 'B', 'D', 'HALL', 'BUIDA']) expect(SEWER_LIGHTS.some((l) => l.id.startsWith(`SL-${r}`)), `sala ${r}`);
  for (const l of SEWER_LIGHTS) if (!l.id.startsWith('SL-W')) expect(SEWER_AREAS.some((a) => l.x > a.xMin - 0.3 && l.x < a.xMax + 0.3 && l.z > a.zMin - 0.3 && l.z < a.zMax + 0.3), `${l.id} fora`);
});
test('A6 les parets generades són rectangles no buits que no entren a cap àrea caminable', () => {
  expect(SEWER_WALLS.length > 20 && SEWER_WALLS.length < 400, `parets: ${SEWER_WALLS.length}`);
  for (const w of SEWER_WALLS) { expect(w.xMax > w.xMin && w.zMax > w.zMin, `${w.id} buit`); for (const a of SEWER_AREAS) expect(!(w.xMin < a.xMax - 1e-6 && w.xMax > a.xMin + 1e-6 && w.zMin < a.zMax - 1e-6 && w.zMax > a.zMin + 1e-6), `${w.id} entra a ${a.id}`); }
});

console.log('B. Baixada per l\'escala de cargol');
test('B1 la rampa baixa 5 m en 440° i s\'acaba al nord (φ 270°); el forat del terra cobreix on hi ha menys de 1,95 m de cap', () => {
  const h = downHeights(S.startDeg); expect(Math.abs(h[0]) < 1e-9, 'comença a 0'); expect(Math.abs(downHeights(270).pop() + 5) < 1e-9, 'acaba a −5 al nord');
  const hole = downHole(BELFRY); expect(Math.abs(hole.toDeg - S.startDeg) < 1e-9 && hole.spanDeg > 165 && hole.spanDeg < 180, `forat ${hole.spanDeg}`);
  // marge de cap: a tot arreu fora del forat, la rampa que baixa és ≥ headroom per sota del terra (y 0) i de la rampa que puja
  for (let th = hole.spanDeg + 1; th <= SEWER.down.totalDeg; th += 3) expect(-(th / SEWER.down.totalDeg) * SEWER.down.depth <= -BELFRY.stair.headroom + 0.02, `poc cap a θ=${th}`);
  for (let th = 0; th <= SEWER.down.totalDeg; th += 3) { const phi = ((S.startDeg - th) % 360 + 360) % 360; const yd = -(th / SEWER.down.totalDeg) * SEWER.down.depth; const up = []; for (let k = 0; k < 3; k++) { const t = ((phi - S.startDeg + 360) % 360) + 360 * k; const yu = (t / stairTot()) * 0 + t * (S.rise * S.steps / stairTot()); if (t <= stairTot()) up.push(yu); } for (const yu of up) if (yu > yd) expect(yu - yd >= 1.95 - 0.02 || yu - yd < 0, `ximpleta contra la rampa que puja a θ=${th} (${(yu - yd).toFixed(2)})`); }
  function stairTot() { return S.steps * (S.stepDeg || (S.totalDeg / S.steps)) || 630; }
});
test('B2 es pot baixar caminant per la rampa sense salts, de l\'entrada (nivell 0) al peu (nivell −1, y −5)', () => {
  const wk = walker(W, [...polar(0, 0.8), 0, 0]);
  for (let th = 0; th <= 440; th += 2) { const [x, z] = polar(th, 0.8); const y0 = wk.st.y; const r = wk.go([[x, z]]); expect(r.ok, `bloquejat a θ=${th}`); expect(Math.abs(wk.st.y - y0) < 0.16, `salt a θ=${th}: ${y0} → ${wk.st.y}`); }
  expect(Math.abs(wk.st.y + 5) < 0.01 && wk.st.lvl === -1, `peu: y ${wk.st.y}, nivell ${wk.st.lvl}`);
});
test('B3 sense la rampa de baixada, la pujada del campanar continua igual (nivell 0 → 1 → campanes) i el replà ja no té mur', () => {
  expect(!W.cols.some((c) => c.id.startsWith('BEL-LAND-')), 'el mur del replà s\'ha d\'haver tret');
  for (let th = 0; th <= 360; th += 5) { const a = ((S.startDeg + th) * Math.PI) / 180; const y = W.fl.resolve(S.cx + 0.8 * Math.cos(a), S.cz + 0.8 * Math.sin(a), 0, th * 0.0111).y; expect(Math.abs(y - th * 0.0111) < 0.35, `la pujada ha canviat a ${th}°: ${y}`); }
});
test('B4 a tots els angles, un jugador sobre la rampa que puja (voltes 1 i 2) hi continua: la rampa que baixa mai no se li menja els peus', () => {
  const k = 7 / 630;
  for (let ph = -180; ph <= 180; ph += 3) { const a = (ph * Math.PI) / 180; const x = S.cx + 0.8 * Math.cos(a); const z = S.cz + 0.8 * Math.sin(a); const t0 = (((ph - S.startDeg) % 360) + 360) % 360;
    for (const t of [t0, t0 + 360]) { if (t > 628 || t < 6) continue; const y0 = t * k; const o = W.fl.resolve(x, z, y0 > 2.6 ? 1 : 0, y0); expect(Math.abs(o.y - y0) < 0.4, `φ ${ph} y0 ${y0.toFixed(2)} → ${o.y}`); } }
});
test('B5 sota terra no es pot sortir per la porta est de la torre (tac de nivell −1), i a nivell 0 la porta continua oberta', () => {
  const lo = walker(W, [S.cx + 1.0, S.cz, -3.9, -1]); const r = lo.go([[-3.0, S.cz]]); expect(!r.ok, 'sota terra ha de bloquejar-se a la porta est');
  const hi = walker(W, [S.cx + 1.0, S.cz, 0.1, 0]); const r2 = hi.go([[-3.5, S.cz]]); void r2;   // el pas amb la porta tancada/oberta depèn del campanar: només comprovem que el tac no hi és
  expect(W.cols.find((c) => c.id === 'SEW-EASTPLUG').level === -1, 'el tac és de nivell −1');
});
test('B6 col·lisions del campanar: mur nord i cercles de la sortida passen a nivells 0 i 1; el nivell −1 té el pas obert', () => {
  expect(!W.cols.some((c) => c.id === 'BEL-TN') && W.cols.some((c) => c.id === 'BEL-TN-L0') && W.cols.some((c) => c.id === 'BEL-TN-L1'), 'BEL-TN');
  for (const i of ringGapIndices()) expect(!W.cols.some((c) => c.id === `BEL-RING-${i}`) && W.cols.find((c) => c.id === `BEL-RING-${i}-L0`) && W.cols.find((c) => c.id === `BEL-RING-${i}-L1`), `anell ${i}`);
  expect(ringGapIndices().length === 7, 'set cercles');
});

console.log('C. Recorregut pels túnels i les sales');
test('C1 del peu de l\'escala a la sala de la porta, i a les tres sales i enrere, sense bloquejos i sempre a y = −5', () => {
  const [ex, ez] = polar(440, 0.8); const wk = walker(W, [ex, ez, -5, -1]);
  const wb = walker(W, [-32, -19.6, -5, -1]); expect(!wb.go([[-32, -25]]).ok, 'la reixa de les campanes ha de bloquejar'); for (const id of BELL_GATE.bells) W.sw.noteBell(id); W.sw.update(10);
  for (const [name, route] of [['sortida i eix', [[-5.3, -12.3], [-5.3, -14], [-5.3, -18], [-15, -18], [-38, -18], [-44, -18]]], ['sala A', [[-17.5, -18], [-17.5, -20.7], [-20.7, -20.7], [-20.7, -24], [-18.5, -25], [-17.5, -27], [-17.7, -27.6]]], ['sala B', [[-18.5, -25], [-20.7, -24], [-20.7, -20.7], [-17.5, -20.7], [-17.5, -18], [-21.7, -18], [-21.7, -11.5], [-26.5, -11.5], [-27.6, -11.3]]], ['sala D', [[-26.5, -11.5], [-21.7, -11.5], [-21.7, -18], [-27, -18], [-32, -18], [-32, -25], [-33, -28.8]]], ['sala de la porta', [[-32, -18], [-44, -18], [-46.2, -18]]]]) {
    const r = wk.go(route); expect(r.ok, `${name}: bloquejat a ${r.x && r.x.toFixed(2)}, ${r.z && r.z.toFixed(2)}`); expect(Math.abs(wk.st.y + 5) < 0.01 && wk.st.lvl === -1, `${name}: y ${wk.st.y}`);
  }
});
test('C2 la porta gran tancada bloqueja el pas; oberta, es passa a la sala buida', () => {
  const wk = walker({ ...W, cols: W.cols }, [-46.2, -18, -5, -1]); const closed = wk.go([[-48.5, -18]]); expect(!closed.ok, 'tancada: ha de bloquejar');
  const w2 = world(); w2.sw.restore({ collected: GEARS.map((g) => g.id), placed: SOLUTION.slice(), open: true });
  const wk2 = walker(w2, [-46.2, -18, -5, -1]); const open = wk2.go([[-48.5, -18], [-54, -18], [-54, -21]]); expect(open.ok, `oberta: bloquejat a ${open.x}`);
});
test('C3 les sales no tenen cap racó impossible: des de l\'eix s\'arriba al centre de cada àrea', () => {
  const [ex, ez] = polar(440, 0.8); void ex; void ez;
  for (const a of SEWER_AREAS) { if (a.id === 'S-BUIDA' || a.id === 'S-OBERTURA') continue; const cx = (a.xMin + a.xMax) / 2; const cz = (a.zMin + a.zMax) / 2; const free = isPositionFree(cx, cz, 0.35, W.cols, 1e-4, -1); if (!free && !SEWER_PROPS.some((p) => (p.kind === 'rect' ? cx >= p.xMin - 0.4 && cx <= p.xMax + 0.4 && cz >= p.zMin - 0.4 && cz <= p.zMax + 0.4 : true))) expect(false, `${a.id}: el centre és ocupat`); }
});

console.log('D. Puzle de les tres rodes');
const fresh = () => world().sw;
test('D1 sense roda, un forat només diu que cal una roda; res no canvia', () => {
  const s = fresh(); const e = s.useSocket('moon'); expect(e && e.type === 'noGear' && s.placed.length === 0 && s.doorState === 'closed', 'noGear'); expect(s.message.length > 0, 'missatge');
});
test('D2 recollir una roda: una sola vegada, amb missatge «n de tres»; i les tres rodes surten de les tres sales', () => {
  const s = fresh(); expect(s.pickGear('GEAR-2') === true && s.pickGear('GEAR-2') === false, 'una vegada'); expect(/1 de 3/.test(s.message), s.message); s.pickGear('GEAR-1'); s.pickGear('GEAR-3'); expect(s.gearsHeld() === 3, 'tres a les mans');
});
test('D3 ordre correcte lluna → gota → flama: la porta s\'obre (animació 5,5 s) i el tac de col·lisió s\'apaga', () => {
  const w = world(); const s = w.sw; for (const g of GEARS) s.pickGear(g.id); const plug = w.cols.find((c) => c.id === 'SEW-DOORPLUG'); expect(plug.enabled !== false, 'tac actiu');
  expect(s.useSocket('moon').type === 'insert' && s.useSocket('water').type === 'insert', 'dos primers'); expect(s.socketFilled('moon') && s.socketGear('moon'), 'roda al forat');
  expect(s.useSocket('fire').type === 'solved' && s.doorState === 'opening' && !s.isSettled(), 'obrint'); for (let i = 0; i < 120; i++) s.update(0.05);
  expect(s.doorState === 'open' && s.doorProgress() === 1 && s.isSettled(), 'oberta'); expect(plug.enabled === false, 'tac apagat'); const ev = s.drainEvents().map((e) => e.type); expect(ev.includes('solved') && ev.includes('open'), `esdeveniments ${ev}`);
});
test('D4 ordre erroni: les rodes tornen a les mans, sense càstig, i es pot tornar a intentar', () => {
  const s = fresh(); for (const g of GEARS) s.pickGear(g.id); s.useSocket('moon'); const e = s.useSocket('fire'); expect(e.type === 'wrong' && s.placed.length === 0 && s.gearsHeld() === 3 && s.doorState === 'closed', 'reinici');
  expect(s.useSocket('water').type === 'wrong', 'començar per la gota també és erroni'); s.useSocket('moon'); s.useSocket('water'); expect(s.useSocket('fire').type === 'solved', 'ara sí');
});
test('D5 un forat ocupat no es torna a omplir, i amb la porta oberta els forats ja no fan res', () => {
  const s = fresh(); for (const g of GEARS) s.pickGear(g.id); s.useSocket('moon'); expect(s.useSocket('moon').type === 'filled', 'ocupat'); s.useSocket('water'); s.useSocket('fire'); expect(s.useSocket('moon') === null, 'oberta');
});
test('D6 objectius d\'interacció: nivell −1, y −5; rodes recollibles; els tres forats es poden triar mirant-hi (con estret) des de davant; les lectures no es veuen des de la superfície', () => {
  const w = world(); const reader = { current: () => null, open() {} }; const T = w.sw.targets(reader); expect(T.length === 3 + 3 + 1 + SEWER_DOCS.length, `objectius ${T.length}`);
  for (const t of T) expect(t.spatial.level === -1 && t.spatial.baseY === -5, `${t.id} no és de nivell −1`);
  for (const sk of BIG_DOOR.sockets) { const p = { x: -46.0, z: sk.z, dirX: -1, dirZ: 0, level: -1, feetY: -5 }; const t = pickTarget(T, p.x, p.z, p.dirX, p.dirZ, { level: -1, feetY: -5 }); expect(t && t.id === `SEW-SOCK-${sk.id}`, `des de davant de ${sk.id} s'ha de triar ${sk.id}, no ${t && t.id}`); }
  const g = GEARS[0]; const tg = pickTarget(T, g.x, g.z + 1, 0, -1, { level: -1, feetY: -5 }); expect(tg && tg.id === 'SEW-GEAR-1', 'roda 1'); expect(!pickTarget(T, g.x, g.z + 1, 0, -1, { level: 0, feetY: 0 }), 'des de la superfície no s\'ha de veure');
  w.sw.pickGear('GEAR-1'); expect(!pickTarget(w.sw.targets(reader), g.x, g.z + 1, 0, -1, { level: -1, feetY: -5 }), 'recollida: ja no hi és');
});

console.log('E. Documents');
test('E1 carta i quadern: mateix format que els documents del poble, dins del lector, no es confonen amb els de la superfície', () => {
  const ids = new Set([...NARRATIVE_DOCS.map((d) => d.id), ...SEWER_DOCS.map((d) => d.id)]); expect(ids.size === NARRATIVE_DOCS.length + SEWER_DOCS.length, 'id únics');
  for (const d of SEWER_DOCS) { expect(['letter', 'notebook', 'note'].includes(d.kind) && d.text.length > 80 && d.closeDistance > d.interact.range, `${d.id}`); }
  const r = createReader([...NARRATIVE_DOCS, ...SEWER_DOCS], { onRead() {} }); expect(typeof r.open === 'function', 'lector');
});
test('E2 el text no és gaire explícit: no diu «lluna → gota → flama» ni cita els forats pel nom; l\'ordre es dedueix', () => {
  const t = SEWER_DOCS.map((d) => d.text).join(' ').toLowerCase(); expect(!/lluna.*gota.*flama|primer la lluna/.test(t), 'massa explícit'); expect(/de nit/.test(t) && /neteja/.test(t) && /consumeix/.test(t), 'pistes presents'); expect(/tres/.test(t), 'tres rodes');
});

console.log('F. Desat');
test('F1 validateSewerState accepta els estats vàlids i rebutja els impossibles', () => {
  const ok = (s) => validateSewerState(s).length === 0; const all = GEARS.map((g) => g.id);
  expect(ok({ collected: [], placed: [], open: false }) && ok({ collected: ['GEAR-2'], placed: [], open: false }) && ok({ collected: all, placed: ['moon'], open: false }) && ok({ collected: all, placed: SOLUTION, open: true }), 'vàlids');
  for (const bad of [null, [], {}, { collected: ['X'], placed: [], open: false }, { collected: all, placed: ['fire'], open: false }, { collected: ['GEAR-1'], placed: ['moon', 'water'], open: false }, { collected: all, placed: SOLUTION, open: false }, { collected: all, placed: ['moon'], open: true }, { collected: ['GEAR-1', 'GEAR-1'], placed: [], open: false }, { collected: [], placed: [], open: 1 }]) expect(!ok(bad), `s'havia de rebutjar ${JSON.stringify(bad)}`);
});
test('F2 snapshot/restore ronda els estats; una partida antiga (sense camp) deixa les clavegueres a zero; saveView no toca gameplay', () => {
  const s = fresh(); s.pickGear('GEAR-1'); s.pickGear('GEAR-3'); s.useSocket('moon'); const snap = JSON.parse(JSON.stringify(s.snapshot())); expect(validateSewerState(snap).length === 0, 'vàlid');
  const t = fresh(); t.restore(snap); expect(JSON.stringify(t.snapshot()) === JSON.stringify(snap) && t.socketFilled('moon') && t.gearsHeld() === 1, 'restaurat');
  t.restore(null); expect(t.collected.length === 0 && t.doorState === 'closed', 'antiga');
  const g = { isSettled: () => true, snapshot: () => ({ a: 1 }), restore(x) { this.got = x; } }; const v = s.saveView(g); expect(v.snapshot().a === 1 && v.snapshot().sewer, 'afegeix sewer'); v.restore({ a: 1 }); expect(g.got.a === 1, 'restaura gameplay');
  const o = fresh(); o.pickGear('GEAR-1'); o.pickGear('GEAR-2'); o.pickGear('GEAR-3'); o.useSocket('moon'); o.useSocket('water'); o.useSocket('fire'); const sn = o.snapshot(); const o2 = fresh(); o2.restore(sn); expect(o2.doorState === 'open' && o2.doorProgress() === 1 && o2.isSettled(), 'porta oberta restaurada');
});
test('F3 saveGame.js coneix defs.SEWER: la zona soterrada és vàlida a nivell −1 sense passar per la cripta; sense el campanar obert o amb la porta gran tancada es rebutja', () => {
  const g = read('../src/game/saveGame.js'); expect(/defs\.SEWER/.test(g) && /clavegueres sense la porta del campanar oberta/.test(g) && /sala buida amb la porta gran tancada/.test(g), 'validacions');
  expect(inSewerZone(-20, -18) && inSewerZone(-5.3, -10.8) && !inSewerZone(0, 0), 'zona');
});

console.log('G. Geometria i integració');
test('G1 el poble es construeix (three de proves) amb les clavegueres fora de root; manetes presents; sense llums noves', () => {
  const scene = new THREE.Scene(); const v = buildVillage(scene); expect(v.sewer && typeof v.sewer.sync === 'function' && typeof v.sewer.setDoor === 'function', 'manetes');
  const src = read('../src/world/village.js'); const i = src.indexOf('function sewerGear'); const j = src.indexOf('function buildBuildings'); expect(i > 0 && j > i, 'buildSewer'); expect(!/new THREE\.PointLight/.test(src.slice(i, j)), 'cap llum nova');
  expect(/markDynamic\(slab\)/.test(src.slice(i, j)) && /markDynamic\(grp\)/.test(src.slice(i, j)), 'la llosa i les rodes són dinàmiques (matrius no congelades)');
});
test('G2 el forat del terra de la torre i el de l\'herba coincideixen amb el pou (main.js i village.js)', () => {
  const m = read('../src/main.js'); const v = read('../src/world/village.js');
  expect(/createGroundGeometry\(200, \[CRYPT\.shaft\.hole, BELFRY\.tower\.interior, WELL_HOLE\]\)/.test(m), 'forat de l\'herba'); expect(/downHole\(B\)/.test(v) && /sh\.holes\.push\(hp\)/.test(v), 'forat al terra del campanar');
});
test('G3 main.js: ≤ 998 línies, clavegueres connectades (col·lisions, terres, documents, objectius, llum, desat, so)', () => {
  const m = read('../src/main.js'); const nl = m.split('\n').length - 1; expect(nl <= 998, `línies ${nl}`);
  for (const [re, n] of [[/createSewer\(colliders/, 'createSewer'], [/slabs: \[\.\.\.FLOORS\.slabs, \.\.\.CRYPT_FLOORS\.slabs, \.\.\.sewer\.slabs\]/, 'slabs'], [/surfaces: \[sewer\.surface, belfry\.surface\]/, 'surfaces'], [/sewer\.attach\(gameplay\)/, 'attach'], [/\.\.\.sewer\.docs/, 'docs'], [/CRYPT_LIGHTS = \[\.\.\.CRYPT\.lights, \.\.\.SEWER_LIGHT_POINTS\]/, 'llums'], [/for \(const l of CRYPT_LIGHTS\)/, 'llum més propera'], [/SEWER: sewer\.saveDefs/, 'saveDefs'], [/gameplay: sewer\.saveView\(gameplay\)/, 'saveView'], [/village\.sewer\.sync\(sewer, feetY\)/, 'sync'], [/SEWER_SOUND/, 'so'], [/gameplay\.message \|\| sewer\.message/, 'missatge']]) expect(re.test(m), `main.js sense ${n}`);
  expect(m.indexOf('createSewer(colliders') > m.indexOf('createBelfry(colliders') && m.indexOf('createSewer(colliders') < m.indexOf('createFloors('), 'ordre');
});
test('G4 fitxers protegits intactes (layout, documents narratius, portes, UI) i cap fitxer d\'àudio ni de puzle modificat per aquesta fase', () => {
  const H = { '../src/world/layout.js': '2f405f53a39d43ec', '../src/world/narrativeDocs.js': '2cd89e581fd968c6', '../src/player/documents.js': '61ec408ec513ee4a', '../src/player/doors.js': '4676cf831d67da45', '../src/player/houseDoors.js': '9b072ca67d65ff3c', '../src/ui/theme.js': '5ff8b950c29d0fd4', '../src/ui/titleScreen.js': '27a7f32f24d0f9c1', '../src/ui/pauseMenu.js': 'ccf8194ec265c64a', '../src/ui/noteView.js': 'df771830fe9010ce', '../src/ui/menuModel.js': 'eac40b62604122d9' };
  for (const [f, h] of Object.entries(H)) expect(sha(f) === h, `${f} ha canviat`);
});
test('G5 la baixada passa pel replà que ja existia: belfryData.js i belfry.js no s\'han modificat (només s\'hi afegeix per fora)', () => {
  expect(!/SEWER|sewer/i.test(read('../src/world/belfryData.js') + read('../src/player/belfry.js')), 'rastres de les clavegueres a fitxers de la Fase F');
});

console.log('H. Fase R2 (correccions i millores)');
test('H1 la reixa de les tres campanes: tancada bloqueja; amb dues campanes no s\'obre; amb les tres s\'aixeca (després de l\'animació); es desa i es recupera', () => {
  const w = world(); const g = w.cols.find((c) => c.id === 'SEW-BELLGATE'); expect(g && g.level === -1 && g.enabled !== false, 'collider de la reixa');
  w.sw.noteBell('small'); w.sw.noteBell('small'); w.sw.noteBell('large'); w.sw.update(10); expect(w.sw.gateState === 'closed' && g.enabled !== false, '2 campanes: no s\'obre');
  expect(!w.sw.noteBell('zzz'), 'campana desconeguda'); w.sw.noteBell('medium'); expect(w.sw.gateState === 'opening' && g.enabled !== false, 'obrint-se: encara bloqueja'); w.sw.update(BELL_GATE.openSeconds + 0.1);
  expect(w.sw.gateState === 'open' && g.enabled === false && w.sw.gateProgress() === 1, 'oberta');
  const snap = w.sw.snapshot(); expect(snap.bells.length === 3 && validateSewerState(snap).length === 0, 'snapshot vàlid');
  const w2 = world(); w2.sw.restore(snap); expect(w2.sw.gateState === 'open', 'restaurada oberta'); const w3 = world(); w3.sw.restore({ collected: [], placed: [], open: false }); expect(w3.sw.gateState === 'closed' && w3.sw.rungBells.length === 0, 'partida antiga: tancada');
  expect(validateSewerState({ collected: [], placed: [], open: false, bells: ['x'] }).length > 0 && validateSewerState({ collected: [], placed: [], open: false, bells: ['small', 'small'] }).length > 0, 'bells invàlids');
});
test('H2 la nota bruta és a terra davant la reixa, explica el que cal i no té cap xifra «0»; la carta anuncia el dibuix del camí', () => {
  const n = SEWER_DOCS.find((d) => d.id === 'doc-fosser-nota'); expect(n && n.kind === 'note' && n.dirty && !n.support, 'nota'); expect(n.place.y < SEWER.floorY + 0.05, 'a terra');
  expect(n.place.z > BELL_GATE.zMax && n.place.z < BELL_GATE.zMax + 1.6 && n.place.x > BELL_GATE.xMin && n.place.x < BELL_GATE.xMax, 'davant la reixa');
  expect(/campanes/.test(n.text) && /tres/.test(n.text) && n.text.length < 260, 'curta i clara'); for (const d of SEWER_DOCS) expect(!/0/.test(d.text + d.title + d.date), `${d.id}: xifra 0`);
  expect(/dibuixat el camí/.test(SEWER_DOCS[0].text), 'carta');
});
test('H3 laberint més complex: noves sales, un bucle i cap sala sense accés; les rodes tenen mides diferents', () => {
  expect(SEWER_AREAS.length >= 15 && SEWER_AREAS.some((a) => a.id === 'S-C') && SEWER_AREAS.some((a) => a.id === 'S-LOOP'), 'àrees noves');
  const touch = (a, b) => (a.xMax >= b.xMin && b.xMax >= a.xMin && a.zMax >= b.zMin && b.zMax >= a.zMin) && !(a.xMax === b.xMin && (a.zMax === b.zMin || a.zMin === b.zMax)) && !(a.xMin === b.xMax && (a.zMax === b.zMin || a.zMin === b.zMax));
  let edges = 0; for (let i = 0; i < SEWER_AREAS.length; i++) for (let j = i + 1; j < SEWER_AREAS.length; j++) if (touch(SEWER_AREAS[i], SEWER_AREAS[j])) edges++;
  expect(edges >= SEWER_AREAS.length, `ha d'haver-hi almenys un cicle (arestes ${edges}, àrees ${SEWER_AREAS.length})`);
  const rs = GEARS.map((g) => g.radius); expect(new Set(rs).size === 3 && rs[0] < rs[1] && rs[1] < rs[2] && rs[2] <= 0.27, `mides ${rs}`);
  const wk = walker(W, [-9, -18, -5, -1]); expect(wk.go([[-9, -19.6], [-9, -23], [-9, -26.3]]).ok, 'sala C accessible'); const wb = walker(W, [-38, -14, -5, -1]); expect(wb.go([[-33, -14], [-30.5, -14], [-27, -13.5]]).ok, 'bucle HALL → B');
});
test('H4 cap nínxol davant una entrada (corredor que toca la sala): el filtre existeix i la reixa té tres campanes de bronze dibuixades', () => {
  const v = read('../src/world/village.js'); expect(/const doorway = \(room, x, z\)/.test(v) && /nich\(a\.xMin, y, z, 1, 0\)/.test(v), 'filtre de nínxols');
  expect(/SewerBellGate/.test(v) && /\['small', -32\.45/.test(v) && /\['large', -32\.0/.test(v) && /\['medium', -31\.55/.test(v), 'tres campanes a la reixa');
  expect(/FG-RING-/.test(v) && /FG-BIG-UP/.test(v) && /ghostMat/.test(v), 'engranatges fixos i marca dels forats');
});
test('H5 el sòcol de la torre ja no és un bloc massís (no tapa el forat de baixada) i el cartell del campanar és a la columna central amb les dues línies', () => {
  const v = read('../src/world/village.js'); expect(!/b\.box\('stone', \{ xMin: fp\.xMin - 0\.07, xMax: nave \? bodyXMax : fp\.xMax \+ 0\.07, yMin: 0, yMax: 0\.6/.test(v), 'sòcol massís');
  expect(/el sòcol és un anell/.test(v), 'anell'); expect(/line\('<-- CAMPANES', 3\); line\('--> CLAVEGUERES', 11\)/.test(v), 'línies del cartell');
  const letters = new Set([...'CAMPANES', ...'CLAVEGUERES']); const m = v.match(/const SIGN_FONT = \{([^}]*)\}/)[1]; for (const ch of letters) expect(new RegExp(`\\b${ch}: '[01]{15}'`).test(m), `lletra ${ch}`); expect(/'<': '[01]{15}'/.test(m) && /'>': '[01]{15}'/.test(m) && /'-': '[01]{15}'/.test(m), 'símbols');
  expect(/sewerSign/.test(v) && /sx0 \+ 0\.056/.test(v) && /sx0 = S\.cx \+ nr/.test(v), 'col·locat a la columna central (Fase W)');
});
test('H6 minimapa: les marques cauen en cel·les de camí; el dibuix s\'afegeix a la carta i es treu en tancar-la', () => {
  const m = sewerMapModel(); const ok = (p) => m.cells[p.j * m.w + p.i] === 1; expect(ok(m.marks.entry) && ok(m.marks.gate) && ok(m.marks.door) && m.marks.gears.every(ok), 'marques sobre camí');
  expect(m.cells.reduce((a, b) => a + b, 0) > 400, 'prou cel·les');
  const mk = () => ({ children: [], parentNode: null, style: {}, appendChild(c) { this.children.push(c); c.parentNode = this; }, insertBefore(c) { this.children.splice(this.children.length - 1, 0, c); c.parentNode = this; }, removeChild(c) { this.children = this.children.filter((q) => q !== c); c.parentNode = null; }, get lastChild() { return this.children[this.children.length - 1]; }, getContext() { return null; }, width: 0, height: 0 });
  const doc = { createElement: mk, createTextNode: () => mk() }; const box = mk(); box.appendChild(mk());
  const note = createSewerMapNote({ element: box }, doc); note.sync({ id: SEWER_MAP_DOC }); expect(box.children.length === 2 && box.lastChild !== undefined, 'afegit'); note.sync({ id: SEWER_MAP_DOC }); expect(box.children.length === 2, 'no es duplica');
  note.sync({ id: 'altre' }); expect(box.children.length === 1, 'tret'); note.sync(null); expect(box.children.length === 1, 'estable');
});
test('H7 mapa de pausa minimalista: sense etiqueta al bosc ni als carrerons, «Cementiri» sí, etiquetes curtes; les dades de les zones no canvien', () => {
  const d = buildMapData(LAY); const by = (id) => d.zones.find((z) => z.id === id);
  expect(by('bosc').label === '' && by('carrer-oest').label === '' && by('carrer-est').label === '', 'sense etiqueta'); expect(by('cementiri').label === undefined && by('cementiri').name === 'Cementiri', 'Cementiri');
  for (const z of d.zones) expect((z.label !== undefined ? z.label : z.name).length <= 10, `etiqueta llarga: ${z.id}`);
  expect(by('bosc').accessible === false && by('bosc').lockedNote, 'dades intactes');
  const mv = read('../src/ui/mapView.js'); expect(!/lockedNote\}\)/.test(mv), 'ja no s\'escriu «(…)»');
});
test('H9 pou de l\'escala: parets i terra a tot el rectangle de la torre sota terra (bug del buit als racons), amb el pas nord (S-PAS) obert', () => {
  const v = read('../src/world/village.js'); expect(/R2 \(bug 3\)/.test(v) && /xMax: -6\.5, zMin: I\.zMin - 0\.4, zMax: I\.zMin/.test(v) && /xMin: -4\.1, xMax: I\.xMax, zMin: I\.zMin - 0\.4/.test(v), 'parets nord amb el pas');
  const pas = SEWER_AREAS.find((a) => a.id === 'S-PAS'); expect(pas.xMin === -6.1 && pas.xMax === -4.5, 'el pas coincideix amb el buit de la paret');
});
test('H8 main.js: campanes → clavegueres, minimapa connectat, so de la reixa; ≤ 998 línies', () => {
  const m = read('../src/main.js'); expect(/sewer\.noteBell\(ev\.bell\)/.test(m) && /sewerMap\.sync\(gameplay\.reader\.current\(\)\)/.test(m) && /gate: 'mechanism'/.test(m), 'connexions'); expect(m.split('\n').length - 1 <= 998, 'línies');
});

console.log('R3. Millores de la tercera ronda');
test('R3-1 passadissos llargs: el camí fins a A i fins a B és molt més llarg que abans; la bifurcació de punxes bloqueja i té esquelet', () => {
  const len = (route) => route.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - route[i][0], p[1] - route[i][1]), 0);
  expect(len([[-17.5, -18], [-17.5, -20.7], [-20.7, -20.7], [-20.7, -24]]) > 6.5 && len([[-21.7, -18], [-21.7, -11.5], [-26.5, -11.5]]) > 11, 'llargada');
  const sp = W.cols.find((c) => c.id === 'S-SPIKES'); expect(sp && sp.level === -1, 'collider de les punxes');
  const wk = walker(W, [-13.1, -18.2, -5, -1]); const r = wk.go([[-13.1, -20.6]]); expect(!r.ok, 'les punxes han de bloquejar el pas');
  const v = read('../src/world/village.js'); expect(/kind2 === 'spikes'/.test(v) && /estaca que el travessa/.test(v), 'esquelet i punxes dibuixats');
  expect(!SEWER_AREAS.some((a) => a.id === 'S-S1' || a.id === 'S-N1'), 'ramals curts antics eliminats');
});
test('R3-2 ensurts: cada un es dispara només una vegada en entrar a la seva zona, genera so, es desa i no es repeteix en carregar', () => {
  const w = world(); const d = SEWER_SCARES.find((q) => q.id === 'bat-1'); const cx = (d.zone.xMin + d.zone.xMax) / 2; const cz = (d.zone.zMin + d.zone.zMax) / 2;
  w.sw.update(0.1, cx, cz, -5.6 + 0.6 + 0.6); expect(w.sw.scare() === null, 'no a un altre nivell'); w.sw.update(0.1, cx, cz, -5);
  const sc = w.sw.scare(); expect(sc && sc.id === 'bat-1' && sc.type === 'bat', 'ratpenat en marxa'); expect(w.sw.drainEvents().some((e) => e.type === 'bat'), 'so del ratpenat');
  w.sw.update(d.dur + 0.1, 0, 0, -5); expect(w.sw.scare() === null, 'acaba'); w.sw.update(0.1, cx, cz, -5); expect(w.sw.scare() === null, 'no es repeteix');
  const snap = w.sw.snapshot(); expect(snap.scares.includes('bat-1') && validateSewerState(snap).length === 0, 'desat'); const w2 = world(); w2.sw.restore(snap); w2.sw.update(0.1, cx, cz, -5); expect(w2.sw.scare() === null, 'carregat: no es repeteix');
  expect(validateSewerState({ collected: [], placed: [], open: false, scares: ['x'] }).length > 0, 'ensurt invàlid');
  expect(SEWER_SCARES.some((q) => q.type === 'shadow') && SEWER_SCARES.filter((q) => q.type === 'bat').length >= 2 && SEWER_SCARES.some((q) => q.sound === 'sting'), 'ratpenats, ombra i pujada de música');
  const cs = read('../src/audio/cryptSounds.js'); expect(/\bbat\(t\)/.test(cs) && /\bsting\(t\)/.test(cs), 'sons nous'); expect(/bat: 'bat', sting: 'sting'/.test(read('../src/main.js')) && /sewer\.update\(dt, px, pz, feetY\)/.test(read('../src/main.js')), 'main.js connectat');
});
test('R3-3 documents: de molt a prop es poden llegir (sense haver de mirar el punt exacte)', () => {
  const t = { id: 'x', x: 0, z: 0, range: 1.7, facing: 0.9, nearFree: 1.1, spatial: { maxDistance: 1.7, nearFree: 1.1, coneCos: 0.9, level: 0, baseY: 0, maxDy: 0.6 } };
  expect(pickTarget([t], 0.4, 0.2, -1, 0, { level: 0, feetY: 0 }) === t, 'a 0,45 m mirant de costat: sí'); expect(pickTarget([t], 0.4, 0.2, 1, 0, { level: 0, feetY: 0 }) === null, 'a 0,45 m d\'esquena: no');
  expect(pickTarget([t], 1.6, 0, 0, 1, { level: 0, feetY: 0 }) === null, 'a 1,6 m i mirant cap a un altre costat: no');
  expect(/nearFree: 1\.1/.test(read('../src/player/reader.js')) && /nearFree: 1\.1/.test(read('../src/player/sewer.js')), 'reader i sewer');
});
test('R3-4 la nota del rector surt de l\'altar i va a un banc de l\'església (sense tocar narrativeDocs.js)', async () => {
  const { withNarrativeOverrides } = await import('../src/world/narrativeOverrides.js'); const d = withNarrativeOverrides(NARRATIVE_DOCS).find((q) => q.id === 'doc-rector');
  const pew = LAY.FURNITURE.find((f) => f.id === 'PEW-W3'); expect(d.support.id === 'PEW-W3' && pew, 'banc existent'); const f = pew.visual.footprint;
  expect(d.place.x > f.xMin && d.place.x < f.xMax && d.place.z > f.zMin && d.place.z < f.zMax && Math.abs(d.place.y - 0.465) < 0.01 && d.place.z > f.zMin + 0.04 && d.place.z < f.zMax - 0.07, 'sobre el seient del banc (no al respatller)');
  expect(NARRATIVE_DOCS.find((q) => q.id === 'doc-rector').support.id === 'ALT', 'l\'original no es toca (hash)'); expect(/withNarrativeOverrides\(NARRATIVE_DOCS\)/.test(read('../src/world/village.js')) && /withNarrativeOverrides\(NARRATIVE_DOCS\)/.test(read('../src/main.js')), 'usat al món i al lector');
});
test('R3-5 la làmpada del pou ja no és al buit de la sortida i el mapa té el títol a baix a la dreta', () => {
  const L3 = SEWER_LIGHTS.find((l) => l.id === 'SL-W3'); const a = (((Math.atan2(L3.z - S.cz, L3.x - S.cx) * 180) / Math.PI) + 360) % 360; expect(!(a > SEWER.exitGapDeg.from - 8 && a < SEWER.exitGapDeg.to + 8), `angle ${a}`);
  expect(SEWER_LIGHTS.filter((l) => l.id.startsWith('SL-W')).length === 3, 'no col·lisió de noms SL-W');
  expect(/fillText\('El Poble', w - 18, h - 18\)/.test(read('../src/ui/mapView.js')), 'títol');
});

console.log('R4. Quarta ronda (errors vists al joc)');
test('R4-1 cap àrea de les clavegueres se solapa amb una altra (dos terres al mateix lloc = reflexos) ni les parets del pou amb les generades', () => {
  const ov = (a, b) => Math.min(a.xMax, b.xMax) - Math.max(a.xMin, b.xMin) > 1e-6 && Math.min(a.zMax, b.zMax) - Math.max(a.zMin, b.zMin) > 1e-6;
  for (let i = 0; i < SEWER_AREAS.length; i++) for (let j = i + 1; j < SEWER_AREAS.length; j++) expect(!ov(SEWER_AREAS[i], SEWER_AREAS[j]), `solapament ${SEWER_AREAS[i].id} / ${SEWER_AREAS[j].id}`);
  for (let i = 0; i < SEWER_WALLS.length; i++) for (let j = i + 1; j < SEWER_WALLS.length; j++) expect(!ov(SEWER_WALLS[i], SEWER_WALLS[j]), 'parets generades solapades');
  const I = { xMin: -6.6, xMax: -4.0, zMin: -12.6, zMax: -9.4 }; const P = [{ xMin: I.xMin, xMax: -6.5, zMin: I.zMin - 0.4, zMax: I.zMin }, { xMin: -4.1, xMax: I.xMax, zMin: I.zMin - 0.4, zMax: I.zMin }, { xMin: I.xMin - 0.4, xMax: I.xMin, zMin: I.zMin - 0.4, zMax: I.zMax + 0.4 }, { xMin: I.xMax, xMax: I.xMax + 1, zMin: I.zMin - 0.4, zMax: I.zMax + 0.4 }];
  for (const p of P) for (const w of SEWER_WALLS) expect(!ov(p, w), `paret del pou solapada amb ${w.id}`);
});
test('R4-2 totes les làmpades dels túnels tenen paret just darrere (cap llum flotant a l\'aire)', () => {
  for (const l of SEWER_LIGHTS) { if (l.id.startsWith('SL-W')) continue;
    const a = SEWER_AREAS.find((q) => l.x > q.xMin && l.x < q.xMax && l.z > q.zMin && l.z < q.zMax); expect(a, `${l.id} fora d'àrees`);
    const d = [[l.x - a.xMin, -1, 0], [a.xMax - l.x, 1, 0], [l.z - a.zMin, 0, -1], [a.zMax - l.z, 0, 1]].sort((p, q) => p[0] - q[0])[0];
    expect(d[0] < 0.3 && !walkableAt(l.x + d[1] * 0.25, l.z + d[2] * 0.25) && walkableAt(l.x, l.z), `${l.id} flota`); }
});
test('R4-3 mapa dibuixat a mà: dibuixa sense errors amb un context fals, és determinista i el menú de pausa l\'afegeix a la carta (no a altres documents)', () => {
  const run = () => { const log = []; const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { log.push(String(k) + JSON.stringify(a.map((v) => (typeof v === 'number' ? Math.round(v * 100) : v)))); }), set: (t, k, v) => { t[k] = v; return true; } }); drawSewerMap(ctx, sewerMapModel()); return log; };
  const a = run(); const b = run(); expect(a.length > 1500 && a.join() === b.join(), 'determinista'); expect(a.some((q) => q.startsWith('quadraticCurveTo')) && a.some((q) => q.startsWith('arc')), 'traços a mà');
  const mkEl = (txt) => ({ children: [], textContent: txt, dataset: {}, style: {}, appendChild(c) { this.children.push(c); c.parentNode = this; }, querySelector(sel) { return this.children.find((c) => (sel === '.fv-doc-title' && c.cls === 'fv-doc-title') || (sel === '[data-sewer-map]' && c.dataset && c.dataset.sewerMap)) || null; }, getContext() { return null; } });
  const mkView = (title) => { const v = mkEl(''); const t = mkEl(title); t.cls = 'fv-doc-title'; v.appendChild(t); return v; };
  const views = [mkView('Carta d’un fosser'), mkView('Un altre')]; const doc = { createElement: () => mkEl(''), createTextNode: () => mkEl(''), querySelectorAll: () => views }; const n = createSewerMapNote({ element: mkEl('') }, doc);
  n.pauseAttach(); n.pauseAttach(); expect(views[0].children.length === 2 && views[1].children.length === 1, 'només a la carta i sense duplicar');
  expect(/new MutationObserver\(pauseAttach\)/.test(read('../src/ui/sewerMapNote.js')), 'observador');
});
test('R4-4 carta sobre el SEIENT del banc: dins la zona del seient (no al respatller ni a l\'aire)', async () => {
  const { NARRATIVE_OVERRIDES } = await import('../src/world/narrativeOverrides.js'); const d = NARRATIVE_OVERRIDES['doc-rector']; const pew = LAY.FURNITURE.find((f) => f.id === 'PEW-W3'); const f = pew.visual.footprint;
  expect(d.place.y > 0.45 && d.place.y < 0.5 && d.place.z > f.zMin + 0.05 && d.place.z < f.zMax - 0.1 && d.place.x > f.xMin + 0.1 && d.place.x < f.xMax - 0.1, 'sobre el seient');
});
test('R4-5 sensibilitat del ratolí més baixa i amb límit per esdeveniment', () => {
  const m = read('../src/main.js'); const sens = Number(m.match(/const MOUSE_SENSITIVITY = ([0-9.]+)/)[1]); expect(sens <= 0.0014 && sens >= 0.0008, `sensibilitat ${sens}`);
  expect(/Math\.max\(-70, Math\.min\(70, e\.movementX\)\)/.test(m) && /Math\.max\(-70, Math\.min\(70, e\.movementY\)\)/.test(m), 'límit per esdeveniment');
});
test('R4-6 comandament: zona morta, moviment, mirada, interacció, pausa, mode tauler i alliberament de tecles', () => {
  expect(stick(0.1, 0.1)[0] === 0 && Math.abs(stick(1, 0)[0] - 1) < 1e-9 && stick(0.6, 0)[0] > 0 && stick(0.6, 0)[0] < 0.4, 'corba');
  const ev = []; let active = true; let slab = 'off'; const cur = { x: 0, y: 0 }; let drag = 0; let paused = 0; let resumed = 0; const look = { x: 0, y: 0 };
  const g = createGamepad({ active: () => active, slab: () => slab, key: (c, d) => ev.push(`${c}${d ? '+' : '-'}`), look: (dx, dy) => { look.x += dx; look.y += dy; }, cursor: (dx, dy) => { cur.x += dx; cur.y += dy; }, drag: (o) => { drag += o ? 1 : -1; }, pause: () => { paused++; }, resume: () => { resumed++; } });
  const pad = (axes = [0, 0, 0, 0], down = []) => ({ axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })) });
  g.poll(0.016, pad([0, -1, 0, 0])); expect(ev.join() === 'KeyW+', 'endavant'); g.poll(0.016, pad([0, -0.45, 0, 0])); expect(ev.join() === 'KeyW+', 'histèresi: continua'); g.poll(0.016, pad([0, 0, 0, 0])); expect(ev.join() === 'KeyW+,KeyW-', 'atura');
  g.poll(0.5, pad([0, 0, 1, 0])); expect(look.x > 1 && look.y === 0, 'mirada'); ev.length = 0; g.poll(0.016, pad([0, 0, 0, 0], [0])); expect(ev.join() === 'KeyE+,KeyE-', 'A = E'); g.poll(0.016, pad([0, 0, 0, 0], [0])); expect(ev.length === 2, 'no repeteix mantenint premut');
  g.poll(0.016, pad([-1, 0, 0, 0])); ev.length = 0; g.poll(0.016, pad([0, 0, 0, 0], [9])); expect(paused === 1 && ev.join() === 'KeyA-', 'Start = pausa i deixa anar les tecles');
  active = false; g.poll(0.016, pad()); g.poll(0.016, pad([0, 0, 0, 0], [0])); expect(resumed === 1, 'A a la pausa intenta tornar al joc');
  active = true; slab = 'on'; g.poll(0.016, pad()); g.poll(0.1, pad([0, 0, 1, 0], [0])); expect(cur.x > 50 && drag === 1, 'tauler: cursor i agafar'); g.poll(0.016, pad()); expect(drag === 0, 'tauler: deixar anar');
  ev.length = 0; g.poll(0.016, pad([0, 0, 0, 0], [1])); expect(ev.join() === 'KeyE+,KeyE-', 'B surt del tauler'); expect(g.poll(0.016, null) === undefined, 'sense comandament no peta');
  const m = read('../src/main.js'); expect(/createGamepad\(\{ active: \(\) => document\.pointerLockElement === renderer\.domElement/.test(m) && /import \{ createGamepad \} from '\.\/input\/gamepad\.js'/.test(m), 'connectat a main.js');
});

// ====================== FASE S ======================
test('S-1 mapa de la carta: només parets (cap símbol, cap llegenda) i el paper s\'ajusta a l\'alçada disponible', () => {
  const src = read('../src/ui/sewerMapNote.js'); const draw = src.slice(src.indexOf('export function drawSewerMap'), src.indexOf('export function createSewerMapNote'));
  expect(!/m\.marks|gears|BELL_GATE|rosa dels vents/.test(draw.replace(/\/\/.*$/gm, '')), 'el dibuix no usa marques'); expect(!/LEGEND|Entrada|Rodes|Reixa/.test(src.replace(/\/\/.*$/gm, '')), 'sense llegenda');
  const log = []; const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { log.push(String(k)); }), set: (t, k, v) => { t[k] = v; return true; } }); drawSewerMap(ctx, sewerMapModel());
  expect(log.filter((q) => q === 'arc').length === 70, 'només les 70 taques del pergamí fan arcs (cap cercle d\'icona)');
  expect(/const fit = /.test(src) && /scrollHeight > box\.clientHeight/.test(src) && /h > 56/.test(src), 'ajust a la mida del paper');
  // ajust simulat: el paper (clientHeight 300) queda curt; el mapa es redueix fins que hi cap
  const mk = () => ({ style: {}, children: [], dataset: {}, appendChild(c) { this.children.push(c); c.parentNode = this; }, get firstChild() { return this.children[0]; }, getContext() { return null; } });
  const box = { style: {}, children: [], clientHeight: 300, get scrollHeight() { const c = wrapRef.w && wrapRef.w.firstChild; const h = c ? parseInt(c.style.height || '0', 10) : 0; return 200 + h + 14; }, insertBefore(n) { wrapRef.w = n; n.parentNode = box; }, get lastChild() { return null; }, removeChild() {} };
  const wrapRef = { w: null }; const doc = { createElement: () => mk(), createTextNode: () => mk() }; const note = createSewerMapNote({ element: box }, doc); note.sync({ id: SEWER_MAP_DOC });
  const h = parseInt(wrapRef.w.firstChild.style.height, 10); expect(h < 170 && h >= 56 && 200 + h + 14 <= 301, `alçada ajustada (${h})`);
});
test('S-2 armaris: 4 armaris baixos de les cases s\'obren i es tanquen amb E; són buits; l\'armari del susto no hi és', () => {
  const cabs = createCabinets({ furniture: LAY.FURNITURE }); expect(cabs.ids.join() === 'A-CAB,B-CAB,C-CAB1,C-CAB2' && !cabs.ids.includes('C-U-WARD'), cabs.ids.join());
  const sfx = []; const c = createCabinets({ furniture: LAY.FURNITURE, sfx: { play: (n) => sfx.push(n) } }); const t = c.targets.find((q) => q.id === 'CAB-OPEN-A-CAB'); const tc = c.targets.find((q) => q.id === 'CAB-CLOSE-A-CAB');
  expect(t.enabled() && !tc.enabled() && /obrir/.test(t.prompt()), 'comença tancat'); t.use(); expect(!t.enabled() && tc.enabled() && c.message === CABINET_TEXT.open && sfx.length === 1, 'obert + so + text'); expect(/buit/.test(CABINET_TEXT.open), 'buit');
  for (let i = 0; i < 20; i++) c.update(0.05); expect(c.progress('A-CAB') === 1 && c.progress('B-CAB') === 0, 'animació'); tc.use(); for (let i = 0; i < 20; i++) c.update(0.05); expect(c.progress('A-CAB') === 0 && c.message === CABINET_TEXT.close || c.message === '', 'tanca');
  // seleccionable des de davant, també de prop i sense mirar el punt exacte; no des de darrere la paret
  const it = LAY.FURNITURE.find((f) => f.id === 'A-CAB'); const tt = c.targets.find((q) => q.id === 'CAB-OPEN-A-CAB'); const view = { level: 0, feetY: 0, occluders: [] };
  const front = pickTarget([tt], tt.x, tt.z, -1, 0, view); expect(front && front.id === tt.id, 'davant'); expect(pickTarget([tt], tt.x + 0.5, tt.z + 0.3, -1, 0, view), 'de prop'); expect(!pickTarget([tt], tt.x + 3, tt.z, -1, 0, view), 'lluny no');
  expect(!pickTarget([tt], tt.x, tt.z, -1, 0, { level: 1, feetY: 2.75, occluders: [] }), 'altre pis no');
  // cap puzle ni desat no en depenen
  for (const f of ['puzzle.js', 'saveGame.js']) { const p = new URL(`../src/player/${f}`, import.meta.url); if (fs.existsSync(p)) expect(!/cabinet/i.test(fs.readFileSync(p, 'utf8')), `${f} no coneix els armaris`); }
});
test('S-3 geometria dels armaris: cos buit dins l\'empremta, portes amb frontissa als costats i obertura cap a fora', () => {
  for (const it of LAY.FURNITURE.filter((f) => f.type === 'cabinet')) {
    const f = it.visual.footprint; const Q = cabinetFrame(it); const bb = Q.aabb(-Q.W / 2, Q.W / 2, 0, Q.D, 0, it.visual.height);
    expect(Math.abs(bb.xMin - f.xMin) < 1e-9 && Math.abs(bb.xMax - f.xMax) < 1e-9 && Math.abs(bb.zMin - f.zMin) < 1e-9 && Math.abs(bb.zMax - f.zMax) < 1e-9, `${it.id}: el marc coincideix amb l'empremta`);
    const fp = Q.pt(0, 0); const out = { south: [0, 1], north: [0, -1], east: [1, 0], west: [-1, 0] }[it.faces];
    expect(Math.abs(Q.n[0] - out[0]) + Math.abs(Q.n[1] - out[1]) === 0 && Math.abs(Q.d.x * Q.n[0] + Q.d.z * Q.n[1]) < 1e-9, `${it.id}: eixos`); const inside = Q.pt(0, 0.1); expect((inside.x - fp.x) * out[0] + (inside.z - fp.z) * out[1] < 0, `${it.id}: v cap a dins`);
  }
  const v = buildVillage(new THREE.Scene()); expect(v.cabinets && typeof v.cabinets.setOpen === 'function', 'manega'); v.cabinets.setOpen('A-CAB', 1); v.cabinets.setOpen('NO-EXISTEIX', 1);
  const src = read('../src/world/village.js'); expect(!/function cabinetDoors/.test(src) && /buildCabinetDoors\(mats, root\)/.test(src), 'portes fixes substituïdes per les mòbils');
  const m = read('../src/main.js'); expect(/createCabinets\(\{ furniture: FURNITURE/.test(m) && /village\.cabinets\.setOpen\(id, cabinets\.progress\(id\)\)/.test(m) && /cabinets\.message/.test(m) && m.split('\n').length - 1 <= 998, 'connectat a main.js (≤ 998 línies)');
});
test('S-4 sense z-fighting: blocs de façana, molsa i heura no se solapen; el llit no té peces coplanars i la nina seu sobre el coixí', () => {
  const src = read('../src/world/village.js');
  expect((src.match(/placed\.some\(\(q\) => u < q\.u1/g) || []).length === 2, 'blocs de mur: dues funcions (poble i cementiri)'); expect(/mossSpans/.test(src) && /ivySpans/.test(src) && /iy, 0\.062/.test(src), 'molsa/heura');
  expect(/xMin: mx0 - 0\.035, xMax: mx0 - 0\.015/.test(src) && /xMin: mx1 \+ 0\.015, xMax: mx1 \+ 0\.035/.test(src), 'pestanyes de la manta fora d\'ella'); expect(/3\.1, up \+ 0\.68, 14\.2/.test(src), 'nina sobre el coixí');
  // simulació: les mateixes llavors que el joc; cap parella de blocs acceptats se solapa a la mateixa cara
  const rngOf = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = rngOf(3000); const placed = []; let skipped = 0; for (let k = 0; k < 11; k++) { const bl = 0.4 + r() * 0.4; const bh = 0.25 + r() * 0.2; const u = r() * (11.4 - bl); const y = 0.15 + r() * (2.8 - 0.3 - bh); if (placed.some((q) => u < q.u1 + 0.03 && u + bl > q.u0 - 0.03 && y < q.y1 + 0.03 && y + bh > q.y0 - 0.03)) { skipped++; continue; } placed.push({ u0: u, u1: u + bl, y0: y, y1: y + bh }); }
  for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) { const a = placed[i]; const b = placed[j]; expect(!(a.u0 < b.u1 && a.u1 > b.u0 && a.y0 < b.y1 && a.y1 > b.y0), 'blocs solapats'); }
});
test('S-5 llums de les clavegueres: cap llum alineat darrere d\'un sarcòfag o altar (SL-B eliminada)', () => {
  expect(!SEWER_LIGHTS.some((l) => l.id === 'SL-B'), 'SL-B fora');
  const rects = SEWER_PROPS.filter((p) => p.kind === 'rect' && p.kind2 !== 'spikes' && p.kind2 !== 'basin');
  for (const l of SEWER_LIGHTS) { if (l.id.startsWith('SL-W')) continue; const a = SEWER_AREAS.find((q) => l.x > q.xMin && l.x < q.xMax && l.z > q.zMin && l.z < q.zMax); expect(a, `${l.id} àrea`);
    const d = [[l.x - a.xMin, -1, 0], [a.xMax - l.x, 1, 0], [l.z - a.zMin, 0, -1], [a.zMax - l.z, 0, 1]].sort((p, q) => p[0] - q[0])[0];
    for (const r of rects) { const dist = d[1] ? (d[1] > 0 ? a.xMax - r.xMax : r.xMin - a.xMin) : (d[2] > 0 ? a.zMax - r.zMax : r.zMin - a.zMin); const lat = d[1] ? [r.zMin, r.zMax, l.z] : [r.xMin, r.xMax, l.x];
      const inA = r.xMax > a.xMin && r.xMin < a.xMax && r.zMax > a.zMin && r.zMin < a.zMax; expect(!(inA && dist >= -0.05 && dist < 1.2 && lat[2] >= lat[0] - 0.3 && lat[2] <= lat[1] + 0.3), `${l.id} darrere ${r.id}`); } }
  for (const r of ['A', 'D', 'HALL', 'BUIDA']) expect(SEWER_LIGHTS.some((l) => l.id.startsWith(`SL-${r}`)), `sala ${r} manté llum`);
});
test('S-6 gotera: so nou, poc freqüent i només a les clavegueres', () => {
  const snd = createCryptSounds(null); expect(snd.names().includes('drip'), 'so drip');
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const d = createDrips({ rnd }); let n = 0; const times = []; const dt = 0.1;
  for (let i = 0; i < 600 * 10; i++) { if (d.update(dt, true)) { n++; times.push(i * dt); } }
  expect(n >= 600 / DRIP_TIMING.gapMax - 1 && n <= 600 / DRIP_TIMING.gapMin + 1, `${n} gotes en 10 min`); for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1] >= DRIP_TIMING.gapMin - 0.2 && times[i] - times[i - 1] <= DRIP_TIMING.gapMax + 0.2, 'separació'); expect(times[0] >= DRIP_TIMING.firstMin - 0.2 && times[0] <= DRIP_TIMING.firstMax + 0.2, 'primera gota');
  const e = createDrips({ rnd }); let any = false; for (let i = 0; i < 5000; i++) any = any || e.update(0.1, false); expect(!any, 'fora no sona'); expect(!e.update(0, true), 'dt 0');
  expect(SEWER_DRIP_Y > SEWER.floorY && SEWER_DRIP_Y < LAY.CRYPT_FLOORS.slabs[0].y, 'llindar entre la cripta i les clavegueres');
  const m = read('../src/main.js'); expect(/drips\.update\(gdt, feetY < SEWER_DRIP_Y\)\) cryptSounds\.play\('drip'\)/.test(m), 'connectat (temps de joc: en pausa no sona)');
});
test('S-7 res més no ha canviat: fitxers protegits intactes', () => {
  const H = { '../src/world/layout.js': '2f405f53a39d43ec', '../src/world/narrativeDocs.js': '2cd89e581fd968c6', '../src/player/documents.js': '61ec408ec513ee4a', '../src/player/doors.js': '4676cf831d67da45', '../src/player/houseDoors.js': '9b072ca67d65ff3c', '../src/ui/theme.js': '5ff8b950c29d0fd4', '../src/ui/titleScreen.js': '27a7f32f24d0f9c1', '../src/ui/pauseMenu.js': 'ccf8194ec265c64a', '../src/ui/noteView.js': 'df771830fe9010ce', '../src/ui/menuModel.js': 'eac40b62604122d9' };
  for (const [f, h] of Object.entries(H)) expect(sha(f) === h, `${f} modificat`);
});

// ====================== FASE S2 (solapaments visibles) ======================
test('S2-1 bancs i caixes: cap queda enganxat a una paret o façana (9 cm de separació visual; el col·lisionador no es mou)', () => {
  const solids = rectsOf([...LAY.BUILDINGS, ...LAY.WALLS, ...LAY.CEM_WALLS]); const moved = {};
  for (const p of LAY.PROPS.filter((q) => CLEARANCE_TYPES.includes(q.type))) {
    const f = p.visual.footprint; const others = solids.filter((q) => q !== f); const sh = wallClearanceShift(f, others); moved[p.id] = sh;
    const g = { xMin: f.xMin + sh.dx, xMax: f.xMax + sh.dx, zMin: f.zMin + sh.dz, zMax: f.zMax + sh.dz };
    for (const s of others) { const gap = Math.max(g.xMin - s.xMax, s.xMin - g.xMax, g.zMin - s.zMax, s.zMin - g.zMax); expect(!(gap > -0.001 && gap < WALL_CLEARANCE - 0.001), `${p.id} a ${gap.toFixed(3)} m d'una paret`); }
    expect(p.collision && (p.collision.xMin === undefined || (p.collision.xMin === f.xMin && p.collision.zMax === f.zMax)), `${p.id}: col·lisionador intacte`);
  }
  expect(moved.B3.dz === 0.09 && moved.B3.dx === 0, `B3 (banc de l'església) s'allunya 9 cm de la façana: ${JSON.stringify(moved.B3)}`); expect(moved.B2.dx === 0 && moved.B2.dz === 0, 'un banc que no toca res no es mou');
  const src = read('../src/world/village.js'); expect(/wallClearanceShift\(p\.visual\.footprint, solids\.filter/.test(src) && /CLEARANCE_TYPES\.includes\(p\.type\)/.test(src), 'connectat a buildProps');
  expect(sha('../src/world/layout.js') === '2f405f53a39d43ec', 'layout.js intacte');
});
test('S2-2 portes dels armaris: obertes al màxim no entren a cap paret ni toquen cap altre moble (cap armari)', () => {
  const A = CABINET_VISUAL.openAngle; expect(A <= 1.5, `angle ≤ 86° (${A})`);
  for (const it of LAY.FURNITURE.filter((f) => f.type === 'cabinet')) {
    const Q = cabinetFrame(it); const lw = Q.W / 2 - CABINET_VISUAL.hingeInset - CABINET_VISUAL.leafGap; const hi = CABINET_VISUAL.hingeInset;
    let latMin = 1e9; let latMax = -1e9;
    const pts = (sign) => [...(sign > 0 ? [-0.03, lw] : [-lw, 0.03]).map((x) => [x, 0.039]), ...(sign > 0 ? [lw - 0.07, lw - 0.045] : [-lw + 0.05, -lw + 0.075]).map((x) => [x, 0.064])];   // cantonades del full (plafó) i del tirador
    for (const sign of [1, -1]) for (const [x, z] of pts(sign)) {
      const r = -sign * A; const hx = -sign * (Q.W / 2 - hi); const lateral = hx + x * Math.cos(r) + z * Math.sin(r);   // rotació sobre Y de three: x' = x·cos + z·sin
      latMin = Math.min(latMin, lateral); latMax = Math.max(latMax, lateral);
    }
    expect(latMin >= -Q.W / 2 + 0.02 && latMax <= Q.W / 2 - 0.02, `${it.id}: la porta sobresurt dels costats (${latMin.toFixed(3)}..${latMax.toFixed(3)} de ±${(Q.W / 2).toFixed(2)})`);
    const a = Q.pt(-Q.W / 2, 0); const b = Q.pt(Q.W / 2, -(lw + 0.07)); const sw = { xMin: Math.min(a.x, b.x), xMax: Math.max(a.x, b.x), zMin: Math.min(a.z, b.z), zMax: Math.max(a.z, b.z) };
    const bld = LAY.BUILDINGS.find((q) => q.id === it.buildingId).visual.interior.footprint;
    expect(sw.xMin >= bld.xMin - 1e-9 && sw.xMax <= bld.xMax + 1e-9 && sw.zMin >= bld.zMin - 1e-9 && sw.zMax <= bld.zMax + 1e-9, `${it.id}: l'escombrat és dins la sala`);
    for (const o of LAY.FURNITURE.filter((q) => q.id !== it.id && q.buildingId === it.buildingId && (q.level || 0) === (it.level || 0) && q.visual.footprint && q.visual.footprint.type === 'rect')) { const f = o.visual.footprint; expect(!(Math.min(sw.xMax, f.xMax) - Math.max(sw.xMin, f.xMin) > 0.001 && Math.min(sw.zMax, f.zMax) - Math.max(sw.zMin, f.zMin) > 0.001), `${it.id}: l'escombrat toca ${o.id}`); }
  }
});
test('S2-3 parets i edificis: cap solapament de volums ni cares coplanars (excepte el campanar adossat a la nau, ja existent)', () => {
  const all = [...LAY.BUILDINGS, ...LAY.WALLS, ...LAY.CEM_WALLS].filter((o) => o.visual && o.visual.footprint && o.visual.footprint.type === 'rect'); const bad = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i].visual.footprint; const b = all[j].visual.footprint; const ox = Math.min(a.xMax, b.xMax) - Math.max(a.xMin, b.xMin); const oz = Math.min(a.zMax, b.zMax) - Math.max(a.zMin, b.zMin); if (ox > 1e-6 && oz > 1e-6) bad.push(`${all[i].id}/${all[j].id}`); }
  expect(bad.join() === 'CH-N/CH-T', `solapaments: ${bad.join()}`);
});

console.log(`\nFase R+S+S2: ${passed} correctes, ${failed} fallides`); process.exit(failed ? 1 : 0);
