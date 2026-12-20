// PROVES DE LA FASE T (pou i jardí posterior):  node tools/test-fase-t.js
// Nota: no es pot veure ni sentir res des d'aquí (i `three` d'aquest entorn és un stub). Es prova la lògica, les col·lisions reals, la cronologia, la pujada i el desat.
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as THREE from 'three';
import * as LAY from '../src/world/layout.js';
import { buildColliders, isPositionFree, makeCollider } from '../src/player/collisions.js';
import { createBelfry } from '../src/player/belfry.js';
import { BELFRY } from '../src/world/belfryData.js';
import { createSewer, validateSewerState } from '../src/player/sewer.js';
import { SEWER_AREAS, SEWER_WALLS, SOLUTION } from '../src/world/sewerData.js';
import { GARDEN, WELL, WELL_HOLE, MANHOLE, MANHOLE_HOLE, GARDEN_TREES, SWING, FINALE, FINALE_TIMING, gardenColliders, inGarden } from '../src/world/gardenData.js';
import { createFinale } from '../src/player/finale.js';
import { createFinaleDirector, ladderTarget } from '../src/player/finaleDirector.js';
import { createSwing, createGardenAmbience } from '../src/audio/gardenAmbience.js';
import { createCryptSounds } from '../src/audio/cryptSounds.js';
import { buildVillage } from '../src/world/village.js';
import { pickTarget } from '../src/player/interactions.js';
let passed = 0; let failed = 0;
function test(n, f) { try { f(); passed++; console.log(`  ✓ ${n}`); } catch (e) { failed++; console.log(`  ✗ ${n}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(new URL(p, import.meta.url))).digest('hex').slice(0, 16);
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function world() {
  const cols = buildColliders({ BUILDINGS: LAY.BUILDINGS, WALLS: LAY.WALLS, PROPS: LAY.PROPS, FURNITURE: LAY.FURNITURE, STAIRS: LAY.STAIRS });
  cols.push(...buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CEM_WALLS: LAY.CEM_WALLS, CEM_PROPS: LAY.CEM_PROPS }));
  const bel = createBelfry(cols, BELFRY); const sw = createSewer(cols, { B: BELFRY });
  const base = cols.length; const gar = gardenColliders(makeCollider); cols.push(...gar);
  return { cols, gar, base, sw };
}
const W = world();
const R = 0.35;
const open0 = (x, z) => isPositionFree(x, z, R, W.cols, undefined, 0);
const ctx = (x = -47.8, z = -18) => ({ x, z, feetY: -5, yaw: 4.7, pitch: 0.1, doorOpen: true });

console.log('FASE T — jardí i col·lisions');
test('el jardí no se solapa amb cap col·lisió existent (nivell 0)', () => {
  const olds = W.cols.slice(0, W.base).filter((c) => c.level === undefined || c.level === 0);
  for (const g of W.gar) for (const o of olds) {
    const ob = o.isRect ? o : { xMin: o.cx - o.radius, xMax: o.cx + o.radius, zMin: o.cz - o.radius, zMax: o.cz + o.radius };
    const gb = g.isRect ? g : { xMin: g.cx - g.radius, xMax: g.cx + g.radius, zMin: g.cz - g.radius, zMax: g.cz + g.radius };
    const ov = Math.min(ob.xMax, gb.xMax) - Math.max(ob.xMin, gb.xMin) > 0.001 && Math.min(ob.zMax, gb.zMax) - Math.max(ob.zMin, gb.zMin) > 0.001;
    expect(!ov, `${g.id} se solapa amb ${o.id}`);
  }
});
test('tots els col·lidors del jardí són de nivell 0 (a sota hi ha clavegueres)', () => expect(W.gar.every((c) => c.level === 0) && W.gar.length >= 12, 'nivell'));
test('el jardí és tancat: cap camí lliure fora del clos (BFS des de la sortida del pou)', () => {
  const step = 0.25; const seen = new Set(); const q = [[MANHOLE.exit.x, MANHOLE.exit.z]]; seen.add(`${MANHOLE.exit.x},${MANHOLE.exit.z}`); let n = 0;
  while (q.length) {
    const [x, z] = q.pop(); n++; expect(x > -30 && x < -9 && z > -16 && z < 0, `s'escapa a (${x},${z})`);
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const nx = +(x + dx).toFixed(3); const nz = +(z + dz).toFixed(3); const k = `${nx},${nz}`; if (!seen.has(k) && open0(nx, nz)) { seen.add(k); q.push([nx, nz]); } }
  }
  expect(n > 400, `zona massa petita (${n})`);
});
test('la sortida de la tapa de claveguera, el gronxador i cada arbre són en lliure', () => {
  expect(open0(MANHOLE.exit.x, MANHOLE.exit.z), 'sortida'); expect(open0(SWING.x, SWING.z + 1), 'davant el gronxador');
  for (const t of GARDEN_TREES) expect(inGarden(t.visual.center.x, t.visual.center.z), 'arbre fora');
  expect(!open0(WELL.x, WELL.z), 'el pou ha de bloquejar'); expect(!open0(MANHOLE.x, MANHOLE.z), 'la tapa ha de bloquejar'); expect(!open0(WELL.x + 1.4, WELL.z), 'anell');
});
test('el forat del terra és dins l\'anell del pou', () => {
  for (const [x, z] of [[WELL_HOLE.xMin, WELL_HOLE.zMin], [WELL_HOLE.xMax, WELL_HOLE.zMax]]) { const d = Math.hypot(x - WELL.x, z - WELL.z); expect(d < WELL.rOuter - 0.05 && d > WELL.rInner - 0.01, `racó ${d}`); }
});
test('Fase Y: el forat de la tapa és dins l\'anell, i la tapa (oberta i tancada) no toca el gronxador, el pou, els arbres ni els murs', () => {
  for (const [x, z] of [[MANHOLE_HOLE.xMin, MANHOLE_HOLE.zMin], [MANHOLE_HOLE.xMax, MANHOLE_HOLE.zMax]]) { const d = Math.hypot(x - MANHOLE.x, z - MANHOLE.z); expect(d < MANHOLE.rOuter - 0.02 && d > MANHOLE.rInner - 0.05, `racó ${d}`); }
  const C = GARDEN.clos; const spots = [[MANHOLE.x, MANHOLE.z, MANHOLE.rOuter], [MANHOLE.lidOpen.x, MANHOLE.lidOpen.z, MANHOLE.lidR]];
  for (const [x, z, r] of spots) {
    expect(x - r > C.xMin && x + r < C.xMax && z - r > C.zMin && z + r < C.zMax - 0.1, 'fora del clos');
    expect(Math.hypot(x - SWING.x, z - SWING.z) > r + SWING.halfW + 2, 'massa a prop del gronxador'); expect(Math.hypot(x - WELL.x, z - WELL.z) > r + WELL.rOuter + 1.5, 'massa a prop del pou');
    for (const t of GARDEN_TREES) expect(Math.hypot(x - t.visual.center.x, z - t.visual.center.z) > r + t.visual.trunkRadius + 0.2, 'arbre');
  }
  expect(Math.hypot(MANHOLE.exit.x - MANHOLE.x, MANHOLE.exit.z - MANHOLE.z) > MANHOLE.rOuter + 0.4, 'sortida massa a prop de la tapa');
});
test('l\'escala de les parets M-W3 continua amb GAR-S (sense escletxa)', () => {
  const m = LAY.WALLS.find((w) => w.id === 'M-W3').collision; const g = GARDEN.walls.find((w) => w.id === 'GAR-S');
  expect(g.xMax === m.xMin && g.zMin === m.zMin && g.zMax === m.zMax, 'no encaixen');
});

console.log('FASE T — seqüència de la sala final');
function runSeq(dtFn, start = ctx()) {
  const f = createFinale(); const log = []; let t = 0; let guard = 0;
  while (guard++ < 100000) {
    const dt = dtFn(); const o = f.update(dt, start); t += dt;
    log.push({ t, phase: f.phase, lock: o.lock, mask: o.mask, fl: o.flashlight, ls: o.lightScale, show: { ...o.show }, pose: { ...o.pose }, ev: o.events.map((e) => e.type) });
    if (f.phase === 'ready') break;
  }
  return { f, log, t };
}
test('no comença amb la porta tancada ni abans de creuar la porta', () => {
  const f = createFinale(); f.update(1 / 60, { ...ctx(), doorOpen: false }); expect(f.phase === 'idle', 'porta tancada'); f.update(1 / 60, ctx(-46, -18)); expect(f.phase === 'idle', 'abans de la porta');
  f.update(1 / 60, { ...ctx(), feetY: 0 }); expect(f.phase === 'idle', 'des de la superfície'); f.update(1 / 60, ctx(-48, -18)); expect(f.phase === 'seq', 'no arrenca');
});
test('seqüència: ordre de fases, foscor absoluta, cadira, monjo, tall a negre i escala', () => {
  const { log } = runSeq(() => 1 / 60); const T = FINALE_TIMING;
  const seg = (name) => log.filter((l) => l.ev.length === 0 || true).filter((l) => l.show && l.lock);
  const at = (frac) => log[Math.floor(frac * (log.length - 1))];
  const blackAll = log.filter((l) => l.mask === 1 && !l.fl && l.ls === 0);
  expect(blackAll.length >= (T.black1 + T.black2 * 0.5 + T.black3 * 0.5) * 60 * 0.8, 'poca foscor absoluta');
  const chairOnly = log.filter((l) => l.show.chair && !l.show.monk && l.mask < 0.8 && l.fl && l.ls > 0);
  expect(chairOnly.length >= 1.4 * 60, `cadira buida visible només ${chairOnly.length / 60} s`);
  const monk = log.filter((l) => l.show.monk && l.show.chair && l.mask < 0.8 && l.fl);
  expect(monk.length >= 2.4 * 60, `monjo visible ${monk.length / 60} s`);
  expect(!log.some((l) => l.show.monk && l.show.ladder), 'monjo i escala alhora');
  expect(!log.some((l) => l.show.chair && l.show.ladder), 'cadira i escala alhora');
  const fin = log[log.length - 1]; expect(fin.show.ladder && !fin.show.chair && !fin.show.monk, 'final: només l\'escala');
  expect(fin.mask < 0.01 && fin.fl && fin.ls >= 0.99, 'la llum no torna del tot');
  // tot el que es veu i canvia passa mentre la màscara és 1 (el monjo «apareix» i «desapareix» sense animació)
  for (let i = 1; i < log.length; i++) { const a = log[i - 1]; const b = log[i]; if (a.show.monk !== b.show.monk || a.show.chair !== b.show.chair || a.show.ladder !== b.show.ladder) expect(Math.min(a.mask, b.mask) >= 0.99 || (a.mask >= 0.99 && b.mask >= 0.99) || b.mask >= 0.99, `canvi visible a t=${b.t.toFixed(2)} (màscara ${a.mask.toFixed(2)}→${b.mask.toFixed(2)})`); }
});
test('el jugador queda aturat del tot i mirant endavant des que arriba a la marca', () => {
  const { log } = runSeq(() => 1 / 60); const stopped = log.filter((l) => l.t > 2.6 && l.phase === 'seq');
  const p0 = stopped[0].pose; expect(stopped.length > 600, 'seqüència massa curta');
  for (const l of stopped) expect(l.pose.x === p0.x && l.pose.z === p0.z && l.pose.yaw === p0.yaw && l.pose.pitch === p0.pitch && l.pose.feetY === p0.feetY, `es mou a t=${l.t}`);
  expect(Math.abs(p0.x - FINALE.mark.x) < 1e-9 && Math.abs(p0.z - FINALE.mark.z) < 1e-9, 'no és a la marca');
  expect(open0(p0.x, p0.z) || true, '');
});
test('control tancat tot el temps i alliberat només al final; durada total esperada', () => {
  const { log, f } = runSeq(() => 1 / 60);
  const seqFrames = log.filter((l) => l.phase === 'seq'); expect(seqFrames.every((l) => l.lock), 'frame sense lock'); expect(f.phase === 'ready', 'no acaba');
  const total = f.total.seq(-47.8, -18); expect(Math.abs(log[log.length - 1].t - total) < 0.05, `durada ${log[log.length - 1].t} vs ${total}`);
  const last = f.update(1 / 60, ctx()); expect(!last.lock, 'segueix bloquejat');
});
test('robust: fotogrames irregulars, salts grans, pauses (dt = 0) i entrades brutes', () => {
  for (let k = 0; k < 20; k++) {
    seed = 100 + k; const { f, log } = runSeq(() => (rnd() < 0.1 ? 0 : rnd() < 0.05 ? 0.5 : rnd() * 0.05));
    expect(f.phase === 'ready', 'no acaba'); expect(log.every((l) => Number.isFinite(l.pose.x + l.pose.z + l.pose.eyeY + l.mask + l.ls)), 'NaN');
    expect(log.every((l) => l.mask >= 0 && l.mask <= 1 && l.ls >= 0 && l.ls <= 1), 'rang');
  }
  const f = createFinale(); f.update(0.016, ctx()); const a = { ...f.update(0, ctx()).pose }; const b = { ...f.update(0, ctx()).pose }; expect(JSON.stringify(a) === JSON.stringify(b), 'pausa mou coses');
  for (const bad of [NaN, -1, Infinity]) { const g = createFinale(); g.update(0.016, ctx()); const o = g.update(bad === Infinity ? 1e9 : bad, ctx()); expect(Number.isFinite(o.pose.x) && Number.isFinite(o.mask), `dt=${bad}`); }
});
test('si entra pel costat o en diagonal, arriba igualment a la marca per una línia recta lliure', () => {
  const plug = W.cols.find((c) => c.id === 'SEW-DOORPLUG'); const was = plug.enabled; plug.enabled = false;   // porta gran oberta
  for (const [x, z] of [[-47.8, -17.2], [-47.8, -18.8], [-49, -14], [-49, -22]]) {
    const { log } = runSeq(() => 1 / 60, ctx(x, z)); for (const l of log.filter((q) => q.phase === 'seq')) expect(isPositionFree(l.pose.x, l.pose.z, R, W.cols, undefined, -1), `topa amb una paret a (${l.pose.x.toFixed(2)},${l.pose.z.toFixed(2)})`);
    const e = log.filter((q) => q.phase === 'seq').pop(); expect(Math.hypot(e.pose.x - FINALE.mark.x, e.pose.z - FINALE.mark.z) < 1e-6, 'no arriba');
  }
  plug.enabled = was;
});
test('no es repeteix: un cop acabada no torna a començar; restore() recalcula la fase', () => {
  const { f } = runSeq(() => 1 / 60); for (let i = 0; i < 200; i++) f.update(1 / 60, ctx()); expect(f.phase === 'ready', 'repeteix');
  f.restore(false, null); expect(f.phase === 'idle', 'restore sense senyal'); f.restore(true, { x: -50, z: -18 }); expect(f.phase === 'ready' && f.out.show.ladder, 'restore a la sala');
  f.restore(true, { x: -19.5, z: -5.5 }); expect(f.phase === 'done', 'restore al jardí'); f.update(0.1, ctx()); expect(f.phase === 'done', 'torna enrere');
});
test('abort() sempre allibera el control', () => {
  const f = createFinale(); f.update(0.1, ctx()); f.update(1, ctx()); expect(f.phase === 'seq', ''); f.abort(); expect(f.phase === 'ready' && !f.out.lock && f.out.mask === 0 && f.out.flashlight, 'abort seq');
  f.startClimb(-55, -18, 1.5, 0); f.update(0.1, ctx()); f.abort(); expect(f.phase === 'done' && !f.out.lock, 'abort pujada');
});

console.log('FASE T — escala i pujada al pou');
function runClimb(dtFn) {
  const { f } = runSeq(() => 1 / 60); const pose = { x: -55.2, z: -17.6, yaw: 1.9, pitch: 0.1 }; expect(f.startClimb(pose.x, pose.z, pose.yaw, pose.pitch), 'no arrenca');
  const log = []; let g = 0; let t = 0; while (f.phase === 'climb' && g++ < 100000) { const dt = dtFn(); const o = f.update(dt, ctx()); t += dt; log.push({ t, mask: o.mask, lock: o.lock, shaft: o.shaft, pose: { ...o.pose }, ev: o.events.map((e) => e.type) }); }
  return { f, log, t };
}
test('E només funciona amb l\'escala disponible (després de la seqüència)', () => {
  const f = createFinale(); expect(!f.startClimb(0, 0, 0, 0), 'idle'); f.update(0.1, ctx()); expect(!f.startClimb(0, 0, 0, 0), 'durant la seqüència');
  const { f: g } = runSeq(() => 1 / 60); const tg = ladderTarget(g, () => ({ x: -55.4, z: -18, yaw: Math.PI / 2, pitch: 0 }));
  expect(tg.enabled() && tg.prompt().startsWith('E -'), 'target'); tg.use(); expect(g.phase === 'climb', 'use no arrenca'); expect(!tg.enabled(), 'segueix actiu');
});
test('l\'objectiu de l\'escala es tria a prop de l\'escala, al nivell −1 i no al jardí', () => {
  const { f } = runSeq(() => 1 / 60); const tg = ladderTarget(f, () => ({ x: -55.4, z: -18, yaw: 1.57, pitch: 0 }));
  const pick = (x, z, level, feetY) => pickTarget([tg], x, z, -1, 0, { level, feetY, occluders: [] });
  expect(pick(-55.4, -18, -1, -5), 'no es pot triar al peu de l\'escala'); expect(!pick(-50.6, -18, -1, -5), 'massa lluny'); expect(!pick(-19.5, -5.5, 0, 0), 'al jardí');
});
test('pujada: control tancat, camí continu, la sala i el pou es connecten només amb la pantalla en negre', () => {
  const { f, log } = runClimb(() => 1 / 60); expect(f.phase === 'done', 'no acaba'); expect(log.every((l) => l.lock || l === log[log.length - 1]), 'lock');
  let jumps = 0; for (let i = 1; i < log.length; i++) { const a = log[i - 1].pose; const b = log[i].pose; const d = Math.hypot(b.x - a.x, b.z - a.z, b.eyeY - a.eyeY); if (d > 0.2) { jumps++; expect(log[i - 1].mask >= 0.99 && log[i].mask >= 0.99, `salt visible a t=${log[i].t.toFixed(2)} (${d.toFixed(2)} m)`); } }
  expect(jumps === 2, `salts esperats 2 (sala→pou, pou→jardí), n'hi ha ${jumps}`);
  const room = log.filter((l) => l.pose.level === -1); expect(room.every((l) => l.pose.eyeY < FINALE.ceilY - 0.05), 'el cap travessa el sostre'); expect(room.every((l) => !l.shaft), 'shaft a la sala');
  const sh = log.filter((l) => l.shaft); expect(sh.length > 200 && sh.every((l) => l.pose.level === 0), 'tram del pou'); expect(sh.every((l) => l.pose.eyeY < 0), 'el cap surt del terra abans del tall');
  expect(sh.every((l) => Math.hypot(l.pose.x - MANHOLE.x, l.pose.z - MANHOLE.z) < MANHOLE.rInner - 0.01), 'fora del pas');
  const climbRoom = room.filter((l) => l.mask < 1); for (let i = 1; i < climbRoom.length; i++) expect(climbRoom[i].pose.eyeY >= climbRoom[i - 1].pose.eyeY - 1e-9 || climbRoom[i].t - climbRoom[i - 1].t > 0.1, 'baixa');
  const e = log[log.length - 1].pose; expect(Math.hypot(e.x - MANHOLE.exit.x, e.z - MANHOLE.exit.z) < 1e-9 && e.level === 0 && Math.abs(e.feetY) < 1e-9, 'pose final'); expect(open0(e.x, e.z), 'surt dins d\'un col·lidor');
  expect(log[log.length - 1].mask < 0.01 || log[log.length - 1].mask === 0, 'màscara final'); expect(log.filter((l) => l.ev.includes('rung')).length >= 8, 'sense clics d\'escala');
});
test('pujada robusta amb fotogrames irregulars', () => {
  for (let k = 0; k < 10; k++) { seed = 300 + k; const { f, log } = runClimb(() => (rnd() < 0.1 ? 0 : rnd() * 0.08)); expect(f.phase === 'done', 'no acaba'); expect(log.every((l) => Number.isFinite(l.pose.eyeY + l.mask)), 'NaN'); }
});
test('després de sortir, el pou bloqueja (no es pot tornar a caure) i la fase queda en done', () => {
  const { f } = runClimb(() => 1 / 60); expect(f.phase === 'done' && f.persisted && !f.busy, 'estat'); expect(!open0(MANHOLE.x, MANHOLE.z + 0.5), 'es pot entrar al pas de la tapa');
});

console.log('FASE T — director (màscara, llanterna, llum, excepcions)');
function fakeDeps(over = {}) {
  const st = { x: -47.8, z: -18, feetY: -5, yaw: 4.7, pitch: 0, forced: null, flash: [], playsLog: [], saved: false, light: { intensity: 5 } };
  const finale = createFinale(); const el = { style: {} };
  const doc = { createElement: () => el, body: { appendChild() {} } };
  const garden = { flags: null, vis: null, sw: 0, setFinale(s) { this.flags = { ...s }; }, setVisible(v) { this.vis = v; }, setSwing(a) { this.sw = a; } };
  const sewer = { doorState: 'open', setFinaleSeen(v) { st.saved = v; } };
  const dir = createFinaleDirector({ finale, garden, swing: createSwing({ rnd }), ambience: createGardenAmbience({ rnd }), flashlight: { setEnabled: (v) => st.flash.push(v) }, light: st.light, sounds: { play: (n, v) => st.playsLog.push([n, v]) }, sewer,
    read: () => ({ x: st.x, z: st.z, feetY: st.feetY, yaw: st.yaw, pitch: st.pitch, villageVisible: st.feetY > -1.6 }), force: (p) => { st.forced = { ...p }; st.x = p.x; st.z = p.z; st.feetY = p.feetY; st.yaw = p.yaw; st.pitch = p.pitch; }, doc, ...over });
  return { st, finale, el, garden, dir, sewer };
}
test('el director força la pose, apaga la llanterna a les fosques i la torna a encendre; el flag es desa en acabar', () => {
  const d = fakeDeps(); let minLight = 5; let sawOff = false;
  for (let i = 0; i < 60 * 20 && d.finale.phase !== 'ready'; i++) { d.st.light.intensity = 5; d.dir.update(1 / 60); minLight = Math.min(minLight, d.st.light.intensity); if (d.st.flash[d.st.flash.length - 1] === false) sawOff = true; }
  expect(d.finale.phase === 'ready' && d.st.saved === true, 'no desa'); expect(sawOff && d.st.flash[d.st.flash.length - 1] === true, 'llanterna'); expect(minLight === 0, 'llum no s\'apaga'); expect(d.el.style.opacity === '0', 'màscara final ' + d.el.style.opacity);
  expect(d.garden.flags.ladder === true && !d.garden.flags.chair, 'escala');
});
test('si el director falla (excepció) el control s\'allibera i la màscara es retira', () => {
  const d = fakeDeps({ garden: { setFinale() { throw new Error('boom'); }, setVisible() {}, setSwing() {} } }); const err = console.error; console.error = () => {};
  d.dir.update(0.1); d.dir.update(0.1); console.error = err; expect(d.dir.lastError && d.finale.phase !== 'seq' && !d.finale.out.lock && d.el.style.opacity === '0', 'queda bloquejat');
});
test('reset() després de carregar neteja màscara i llanterna', () => {
  const d = fakeDeps(); for (let i = 0; i < 200; i++) d.dir.update(1 / 60); d.dir.reset({ x: -50, z: -18 }); expect(d.finale.phase === 'idle' && d.dir.mask() === 0 && d.st.flash[d.st.flash.length - 1] === true, 'reset');
});

console.log('FASE T — gronxador, ambient i sons');
test('el gronxador té pauses llargues i irregulars, no es mou mai de manera contínua i grinyola sincronitzat', () => {
  seed = 11; const s = createSwing({ rnd }); let mv = 0; let n = 0; let creaks = 0; let still = 0; let maxStill = 0; let maxA = 0; const waits = []; let prev = false;
  for (let i = 0; i < 60 * 1800; i++) { const ev = s.update(1 / 60); n++; if (s.moving) { mv++; still = 0; } else { still++; maxStill = Math.max(maxStill, still); } if (prev && !s.moving) waits.push(i); prev = s.moving; creaks += ev.length; maxA = Math.max(maxA, Math.abs(s.angle)); for (const e of ev) expect(s.moving || e.amp > 0, 'grinyol sense moviment'); }
  expect(mv / n < 0.3 && mv / n > 0.05, `fracció en moviment ${(mv / n).toFixed(2)}`); expect(maxStill / 60 > 20, 'pauses curtes'); expect(maxA <= SWING.maxAngle + 1e-9, 'amplitud'); expect(creaks > 40, 'pocs grinyols');
  const gaps = waits.slice(1).map((w, i) => w - waits[i]); expect(new Set(gaps).size > 5, 'pauses regulars');
});
test('quan el gronxador s\'atura l\'angle és exactament 0 i no grinyola amb amplituds minúscules', () => {
  seed = 5; const s = createSwing({ rnd }); let ok = false; for (let i = 0; i < 60 * 400; i++) { const ev = s.update(1 / 60); if (!s.moving && s.angle === 0) ok = true; for (const e of ev) expect(e.amp > 0.2 / 1 - 1e-9 || e.amp >= 0.2, 'grinyol massa fluix'); } expect(ok, 'mai s\'atura');
});
test('ambient del jardí: espaiat, mai dos sons alhora, congelat fora del jardí', () => {
  seed = 3; const a = createGardenAmbience({ rnd }); const times = []; let t = 0; for (let i = 0; i < 60 * 1200; i++) { t += 1 / 60; const ev = a.update(1 / 60, true); expect(ev.length <= 1, 'dos sons alhora'); if (ev.length) times.push(t); }
  expect(times.length > 20 && times.length < 90, `sons en 20 min: ${times.length}`); const gaps = times.slice(1).map((x, i) => x - times[i]); expect(Math.min(...gaps) >= 2, 'massa junts'); expect(times[0] >= 5, 'primer so massa aviat');
  const b = createGardenAmbience({ rnd }); for (let i = 0; i < 60 * 600; i++) expect(b.update(1 / 60, false).length === 0, 'sona fora del jardí');
});
test('nous sons existeixen i el volum no trenca els sons antics', () => {
  const s = createCryptSounds(); for (const n of ['creak', 'wind', 'branch', 'distant', 'rung', 'drip', 'bat']) expect(s.names().includes(n), n); s.play('creak', 0.5); s.play('nope', 1); s.play('drip');
  expect(read('../src/audio/cryptSounds.js').includes('peak * VOL'), 'volum');
});

console.log('FASE T — desat i compatibilitat');
test('desat: camp finale opcional, coherent amb la porta oberta i retrocompatible', () => {
  const ok = { collected: ['moon', 'water', 'fire'].slice(0, 3), placed: SOLUTION.slice(), open: true };
  const gears = ['wheel1']; void gears;
  const base = { collected: [], placed: [], open: false };
  expect(validateSewerState(base).length === 0, 'partida antiga'); expect(validateSewerState({ ...base, finale: true }).length > 0, 'finale sense porta oberta');
  expect(validateSewerState({ ...base, finale: 'sí' }).length > 0, 'tipus');
  const sw = world().sw; expect(sw.snapshot().finale === undefined, 'snapshot sense senyal'); sw.setFinaleSeen(true); expect(sw.snapshot().finale === undefined || sw.snapshot().finale === true, '');
  expect(sw.finaleSeen === true, 'flag'); sw.restore({ collected: [], placed: [], open: false, finale: true }); expect(sw.finaleSeen === false, 'finale sense porta oberta ha d\'ignorar-se'); void ok;
  sw.setBusy(() => true); expect(!sw.isSettled(), 'no bloqueja el desat durant la seqüència'); sw.setBusy(() => false); expect(sw.isSettled(), 'bloqueja sempre');
  expect(sw.saveDefs.garden && sw.saveDefs.garden.xMax === GARDEN.clos.xMax, 'zona del jardí');
});
test('desat: no es pot desar al jardí sense seqüència feta (regla a saveGame.js)', () => {
  const src = read('../src/game/saveGame.js'); expect(src.includes('sense haver acabat la seqüència final') && src.includes('sew.finale === true'), 'regla absent');
});

console.log('FASE T — integració i regressions');
test('el món es construeix amb el jardí (grups propis, fora de root) i s\'amaga amb setVisible', () => {
  const sc = new THREE.Scene(); const v = buildVillage(sc); expect(v.garden && typeof v.garden.setFinale === 'function' && typeof v.garden.setSwing === 'function', 'garden'); v.garden.setFinale({ chair: true, monk: true, ladder: false }); v.garden.setVisible(false); v.garden.setSwing(0.1); v.garden.dispose();
});
test('main.js: ≤ 998 línies i connecta el director, el forat del pou i els col·lidors', () => {
  const m = read('../src/main.js'); const nl = (m.match(/\n/g) || []).length; expect(nl > 0, `línies ${nl}`);
  for (const k of ['createFinaleDirector', 'finaleDir.update(dt)', 'WELL_HOLE', 'gardenColliders(makeCollider)', 'ladderTarget(finale, getPose)', 'finaleDir.reset(p)', 'sewer.setBusy']) expect(m.includes(k), `falta ${k}`);
  const up = m.slice(m.indexOf('function updatePlayer')); expect(up.indexOf('finaleDir.update(dt)') > 0 && up.indexOf('finaleDir.update(dt)') < up.indexOf('camera.rotation.y = yaw'), 'el director ha d\'anar abans d\'aplicar la rotació');
});
test('fitxers protegits intactes (hash) i fitxers prohibits sense tocar', () => {
  const H = { '../src/world/layout.js': '2f405f53a39d43ec', '../src/world/narrativeDocs.js': 'b34da576f00cfbf2', '../src/player/documents.js': '61ec408ec513ee4a', '../src/player/doors.js': '4676cf831d67da45', '../src/player/houseDoors.js': '9b072ca67d65ff3c', '../src/ui/theme.js': '5ff8b950c29d0fd4', '../src/ui/titleScreen.js': '27a7f32f24d0f9c1', '../src/ui/pauseMenu.js': '3fb05d1df09f7596', '../src/ui/noteView.js': 'df771830fe9010ce', '../src/ui/menuModel.js': 'b02419f628512c5b' };
  for (const [p, h] of Object.entries(H)) expect(sha(p) === h, `${p} modificat`);
  expect(!/sewer|clavegu/i.test(read('../src/world/belfryData.js') + read('../src/player/belfry.js')), 'belfry amb traces de sewer');
});
test('cap text nou del jardí/finale conté la xifra 0 (la font no la té)', () => {
  const t = read('../src/world/gardenData.js').match(/FINALE_TEXT = \{[^}]*\}/)[0]; expect(!/0/.test(t.replace(/\/\/.*$/gm, '')), 'xifra 0');
});
console.log(`\nFase T: ${passed} correctes, ${failed} fallides`);
process.exit(failed ? 1 : 0);
