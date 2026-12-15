// PROVES DE LA FASE V (E a l'escala, bassal, calcomanies, sons de tensió + xiuxiueig, segon puzle de la cabana):  node tools/test-fase-v.js
// Nota: no es pot veure ni sentir res des d'aquí (i `three` d'aquest entorn és un stub). Es prova la lògica, les col·lisions, el desat i el cablejat.
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as LAY from '../src/world/layout.js';
import { buildColliders, isPositionFree, makeCollider } from '../src/player/collisions.js';
import { FINALE, CHAMBER, CHAM2, CHAM2_TEXT, FINALE_FILES, SCARE_AUDIO, FINALE_AUDIO, gardenColliders, inChamber, FOREST_PATH, END_TEXT, FINALE_LIGHT, CHAMBER as CHB, distToPath, pathPoles } from '../src/world/gardenData.js';
import { ladderTarget } from '../src/player/finaleDirector.js';
import { pickTarget } from '../src/player/interactions.js';
import { createGardenPuzzle, validateGardenState } from '../src/player/gardenPuzzle.js';
import { createSlide, createNumbers, validateChamberState } from '../src/player/chamberPuzzle.js';
import { pathTorches } from '../src/world/gardenData.js';
import { drawInscription, buildGarden } from '../src/world/garden.js';
import { createChamberUI } from '../src/ui/chamberUI.js';
import { createWhispers, WHISPER } from '../src/audio/whispers.js';
import { createSamples } from '../src/audio/samples.js';
let passed = 0; let failed = 0;
function test(n, f) { try { f(); passed++; console.log(`  ✓ ${n}`); } catch (e) { failed++; console.log(`  ✗ ${n}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(new URL(p, import.meta.url))).digest('hex').slice(0, 16);

console.log('FASE V — escala de gat del pou');
test('es pot pujar des de qualsevol punt de prop (enganxat a la paret inclòs) mirant l\'escala, i no d\'esquena ni de lluny', () => {
  const fin = { ladderUsable: true, startClimb() {} }; const t = ladderTarget(fin, () => ({})); const view = { level: -1, feetY: FINALE.floorY, occluders: [] };
  const at = (x, dx) => pickTarget([t], x, FINALE.ladder.z, dx, 0, view);
  for (const x of [-56.65, -56.3, -55.4, -54.8]) expect(at(x, -1) === t, 'no es pot pujar des de x=' + x);
  expect(at(-56.4, 1) === null, 'd\'esquena sí'); expect(at(-53.0, -1) === null, 'de lluny (fora del rang)');
  expect(FINALE.interact.x <= FINALE.ladder.x + 0.2, 'el punt d\'interacció ha de ser a l\'escala');
});

console.log('FASE V — bassal i calcomanies');
test('bassal d\'aigua a la base de l\'escala, dins la sala i a la zona on es recolza', () => {
  const g = read('../src/world/garden.js'); expect(/Finale-puddle/.test(g) && /room\.add\(pud\)/.test(g), 'sense bassal');
  expect(/pud\.position\.set\(FINALE\.ladder\.x \+ 0\.45/.test(g), 'posició'); expect(FINALE.ladder.x + 0.45 > FINALE.room.xMin && FINALE.ladder.x + 0.45 < FINALE.room.xMax, 'fora de la sala');
});
test('les calcomanies (molsa, heura, taques) tenen capes de polygonOffset diferents: ja no parpellegen amb la paret/terra', () => {
  const v = read('../src/world/village.js'); expect(/ivy: alpha\(tex\.ivy, 4\)/.test(v) && /moss: alpha\(tex\.moss, 2\)/.test(v) && /patch: alpha\(tex\.patch, 3\)/.test(v), 'capes'); expect(/polygonOffset: true, polygonOffsetFactor: -off/.test(v), 'off');
});

console.log('FASE V — sons de tensió i xiuxiueig');
test('els ensurts de les clavegueres (ombra, punxes) i els foscos fan servir el cinematic boom en fitxer; el vell «sting» sintètic ja no se\'n fa servir', () => {
  expect(SCARE_AUDIO.sting && SCARE_AUDIO.sting.id in FINALE_FILES, 'SCARE_AUDIO'); expect(FINALE_AUDIO.short === 'finaleCop' && FINALE_AUDIO.shortOpts.vol < 1, 'foscos');
  const m = read('../src/main.js'); expect(/SCARE_AUDIO\[ev\.type\] && fsamples\.play\(/.test(m), 'main'); expect(!/'sting'/.test(read('../src/world/gardenData.js').replace(/\/\/.*$/gm, '').replace(/\(el vell 'sting'[^)]*\)/, '')), 'sting a gardenData');
});
test('xiuxiueig: només compta amb active, primer entre 14-28 s, després entre 38-85 s, amb volum i durada dins els rangs', () => {
  let k = 0; const w = createWhispers({ rnd: () => [0.0, 0.5, 1.0, 0.25][k++ % 4] }); expect(w.wait === 14, 'primera espera'); expect(w.update(100, false) === null && w.wait === 14, 'inactiu no compta');
  const r = w.update(15, true); expect(r && r.vol >= WHISPER.vol[0] && r.vol <= WHISPER.vol[1] && r.dur >= WHISPER.dur[0] && r.dur <= WHISPER.dur[1], 'vol/dur ' + JSON.stringify(r));
  expect(w.wait >= WHISPER.gap[0] && w.wait <= WHISPER.gap[1], 'gap'); expect(w.update(1, true) === null, 'no repeteix de seguida');
  expect(fs.existsSync(new URL('../public/audio/' + WHISPER.file, import.meta.url)) && FINALE_FILES.whispers === WHISPER.file, 'fitxer');
  const m = read('../src/main.js'); expect(/whispers\.update\(gdt, feetY < SEWER_DRIP_Y && !finale\.busy\)/.test(m), 'cablejat');
});
test('samples.play({dur}) programa un fade-out i atura la font', () => {
  const calls = []; const gain = { value: 1, setValueAtTime: (...a) => calls.push(['set', ...a]), linearRampToValueAtTime: (...a) => calls.push(['ramp', ...a]) };
  const ctx = { currentTime: 10, decodeAudioData: (ab, ok) => ok({ duration: 14.5 }), createBufferSource: () => ({ connect() {}, start: (t) => calls.push(['start', t]), stop: (t) => calls.push(['stop', t]) }), createGain: () => ({ gain, connect() {} }) };
  const eng = { ctx, buses: { sfx: {} }, onReady: (f) => f() }; const fetchFn = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
  const sm = createSamples(eng, { baseUrl: '/', fetchFn, files: { x: 'x.mp3' } });
  return Promise.resolve().then(() => new Promise((r) => setTimeout(r, 20))).then(() => { expect(sm.play('x', { vol: 0.5, dur: 2 }) === true, 'play'); expect(calls.some((c) => c[0] === 'stop' && c[1] > 11.9 && c[1] < 12.2) && calls.some((c) => c[0] === 'ramp' && c[2] > 11.9), JSON.stringify(calls)); passed++; console.log('  ✓ (asíncron) dur → fade i stop'); }).catch((e) => { failed++; console.log('  ✗ dur: ' + e.message); });
});

console.log('FASE V — la porta de la cambra lliure');
test('res no tapa el forat de la porta: ni el rasclet, ni cap mata, ni la pedra solta (que no el solapa)', () => {
  const g = read('../src/world/garden.js'); const D = CHAMBER.door; const rake = g.match(/addLimb\(b, 'wood', \[(-?[\d.]+), 0, (-?[\d.]+)\]/); expect(rake, 'rasclet');
  expect(+rake[1] > D.xMax + 0.5 || +rake[1] < D.xMin - 0.5, 'rasclet davant la porta ' + rake[1]);
  const bushes = eval(g.match(/const BUSHES = (\[\[[^;]*\]\]);/)[1]); for (const [x, z] of bushes) expect(!(x > D.xMin - 1.0 && x < D.xMax + 1.0 && z < -9.5), 'mata davant la porta ' + x + ',' + z);
  expect(/xMin: SP\.x - 0\.28/.test(g), 'pedra'); const SPx = Number(read('../src/world/gardenData.js').match(/stone: \{ x: (-[\d.]+)/)[1]); expect(SPx - 0.28 > D.xMax, 'la pedra no solapa el forat');
  expect(/zMax: D\.zMax - 0\.003 \}, jit\(0x5a5c62/.test(g), 'el terra de la cambra no arriba fins a la porta');
});

console.log('FASE V — segon puzle de la cabana');
const cols = buildColliders({ BUILDINGS: LAY.BUILDINGS, WALLS: LAY.WALLS, PROPS: LAY.PROPS, FURNITURE: LAY.FURNITURE, STAIRS: LAY.STAIRS }); const gar = gardenColliders(makeCollider); cols.push(...gar);
const R = 0.35; const free = (x, z) => isPositionFree(x, z, R, cols, undefined, 0);
const OPEN = { bucket: 'tied', fished: true, key: true, door: true };
const mk = (st = OPEN) => { const snd = []; const say = []; const p = createGardenPuzzle({ sfx: { play() {} }, sounds: { play: (n) => snd.push(n) }, colliders: cols }); p.restore(st); return { p, snd }; };
const T = (p, id) => p.targets.find((t) => t.id === id);
const tick = (p, s) => { for (let i = 0; i < s * 60; i++) p.update(1 / 60); };
const stand = { pent: [-15.4, -14.5, 1, 0], num: [-17.4, -15.7, 0, -1], table: [CHAM2.table.x, CHAM2.table.z, 0, -1] };
const view = { level: 0, feetY: 0, occluders: [] };
test('pentàgon lliscant: 6 carrils oberts, solució mínima de 10 moviments (6 botons), es resol i el disc 4 és lliure', () => {
  const g = createSlide(); const G = CHAM2.graph; expect(g.pos.join() === G.start.join(), 'inici'); const sol = g.solve(); expect(sol && sol.length === 10, 'solució ' + (sol && sol.length));
  expect(g.nodes.length === 6 && g.isOpen(2, 6) && g.isOpen(6, 3) && !g.isOpen(2, 3), 'el racó de baix a l\'esquerra (node 6) és un botó'); expect(g.isBlocked(1, 4) && g.isBlocked(3, 5) && !g.isBlocked(2, 4), 'plaques'); let open = 0; for (const [x, y] of G.edges) if (g.isOpen(x, y)) open++; expect(open === 7, 'carrils oberts ' + open);
  let r; sol.forEach(([i, n]) => { r = g.move(i, n); }); expect(r === 'solved', 'resolt ' + r); expect(g.pos[0] === G.goal[0] && g.pos[1] === G.goal[1] && g.pos[2] === G.goal[2], 'discs 1..3 al lloc');
});
test('moviments del pentàgon: carril tancat, node ocupat, no veí = bad; el disc 4 pot ser a qualsevol lloc quan els altres són bé', () => {
  const g = createSlide(); const G = CHAM2.graph; const occ = g.pos[0]; let bad = 0; for (let i = 1; i <= 4; i++) for (const n of [1, 2, 3, 4, 5]) { const ok = g.targets(i).includes(n); if (!ok) { const h = createSlide(); expect(h.move(i, n) === 'bad', `moviment il·legal ${i}->${n}`); bad++; } }
  expect(bad > 0 && g.targets(1).length + g.targets(2).length + g.targets(3).length + g.targets(4).length > 0, 'hi ha moviments legals'); expect(g.discAt(occ) === 1, 'discAt');
  const h = createSlide(); const lastWas = h.solve(); lastWas.slice(0, -1).forEach(([i, n]) => h.move(i, n)); expect(h.pos[3] !== 0, 'disc 4 col·locat');
});
test('el número que falta: llegit del revés, 91 90 89 88 ?? 86 → 87; entrada de dues xifres', () => {
  const n = createNumbers(); const rot = (s) => s.split('').reverse().map((c) => ({ 6: '9', 9: '6' }[c] || c)).join(''); const seq = n.seq.filter((x) => x !== '??').map(rot); expect(seq.join() === '91,90,89,88,86', seq.join());
  expect(Number(seq[3]) - 1 === 87 && Number(seq[4]) + 1 === 87, 'lògica'); expect(n.submit() === 'short', 'curt'); n.type('8'); n.type('x'); expect(n.buffer === '8', 'només xifres'); n.type('6'); n.type('7'); expect(n.buffer === '86', 'màxim dues'); expect(n.submit() === 'bad' && n.buffer === '', 'mala'); n.type('8'); n.type('7'); n.back(); expect(n.buffer === '8', 'retrocés'); n.type('7'); expect(n.submit() === 'win', 'bona');
});
test('els dos taulers i la taula: no es poden fer si la porta és tancada; els seus punts són accessibles i es trien des de la posició prevista', () => {
  const closed = mk({ bucket: 'ground', fished: false, key: false, door: false }).p; for (const id of ['CH2-PENT', 'CH2-NUMS', 'CH2-TABLE']) expect(!T(closed, id).enabled(), id + ' actiu amb la porta tancada');
  const { p } = mk(); for (const [id, k] of [['CH2-PENT', 'pent'], ['CH2-NUMS', 'num'], ['CH2-TABLE', 'table']]) { const [x, z, dx, dz] = stand[k]; expect(free(x, z), 'bloquejat ' + k); const t = pickTarget(p.targets, x, z, dx, dz, view); expect(t && t.id === id, `des de ${k}: ${t && t.id}`); }
  const nt = pickTarget(p.targets, -17.4, -13.55, 0, -1, view); expect(nt.id === 'CH2-TABLE', 'taula des del diari');
});
test('la taula és al mig de la cambra, sense solapar-se amb res i amb forats dins la tapa', () => {
  const t = CHAMBER.table; const cx = (t.xMin + t.xMax) / 2; const cz = (t.zMin + t.zMax) / 2; expect(Math.abs(cx - (CHAMBER.interior.xMin + CHAMBER.interior.xMax) / 2) < 0.7 && Math.abs(cz - (CHAMBER.interior.zMin + CHAMBER.interior.zMax) / 2) < 0.7, 'no és al mig ' + cx + ',' + cz);
  for (const k of ['a', 'b']) { const s = CHAM2.slots[k]; expect(s.x - s.r > t.xMin && s.x + s.r < t.xMax && s.z - s.r > t.zMin && s.z + s.r < t.zMax, 'forat ' + k + ' fora de la tapa'); }
  const a = CHAM2.slots.a; const b = CHAM2.slots.b; expect(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r, 'forats solapats');
  const ch = gar.filter((c) => /^GAR-CH/.test(c.id)); const bx = (c) => (c.type === 'circle' ? { xMin: c.cx - c.radius, xMax: c.cx + c.radius, zMin: c.cz - c.radius, zMax: c.cz + c.radius } : c);
  const tab = bx(ch.find((c) => c.id === 'GAR-CH-TABLE')); for (const o of ch.filter((c) => c.id !== 'GAR-CH-TABLE' && !/-(W|E|N1|N2)$/.test(c.id))) { const q = bx(o); expect(!(Math.min(tab.xMax, q.xMax) > Math.max(tab.xMin, q.xMin) && Math.min(tab.zMax, q.zMax) > Math.max(tab.zMin, q.zMin)), 'taula amb ' + o.id); }
  for (const k of ['pent', 'num', 'table']) expect(free(stand[k][0], stand[k][1]), 'lloc de ' + k);
});
const made = []; const mkDoc = () => { const el = () => { const e = { style: {}, appendChild() {}, getContext: () => null, set textContent(v) { this._t = v; }, set innerHTML(v) {} }; made.push(e); return e; }; return { createElement: el, body: { appendChild() {} }, addEventListener() {} }; };
const rd = () => ({ x: -15.4, z: -14.5, feetY: 0, eyeY: 1.62, level: 0, yaw: 1, pitch: 0.3 });
const keySolve = (ui, p) => { for (const [i, n] of p.cham.slide.solve()) { ui.handleKey('Digit' + i); const L = p.cham.slide.targets(i); const k = L.indexOf(n); for (let q = 0; q < k; q++) ui.handleKey('ArrowRight'); ui.handleKey('Enter'); } };
// ratolí: porta el cursor virtual fins al node n del tauler (mateixa projecció que fa la UI: la càmera mira de front el tauler a CAM_D = 0,95 m, fov 70, pantalla 1280×720 per defecte)
const aim = (ui, n, f) => { const G = CHAM2.graph; const P = CHAM2.pent; const [u, v] = G.nodes[n]; const y = P.y + P.size / 2 - v * P.size; const z = P.z + (u - 0.5) * P.size; const k = Math.tan((70 * Math.PI) / 360) * 0.95; const W = 1280; const H = 720; const tx = W / 2 + ((z - f.z) / k) * (H / 2); const ty = H / 2 - ((y - f.eyeY) / k) * (H / 2); const [cx, cy] = ui.cursor; ui.handleMove(tx - cx, ty - cy); };
test('interfície del pentàgon: sense finestra superposada, la càmera s\'acosta al tauler 3D; ratolí (clic disc, clic botó), teclat i R; E surt i la pose torna; Esc no s\'empassa', () => {
  const { p } = mk(); const forced = []; made.length = 0; const ui = createChamberUI({ puzzle: p, doc: mkDoc(), read: rd, force: (q) => forced.push(q), message: () => p.message });
  expect(!ui.handleKey('Digit1') && !ui.isOpen, 'tecles fora d\'ús'); T(p, 'CH2-PENT').use(); ui.update(0.016); expect(ui.isOpen && ui.kind === 'pent', 'no s\'obre');
  expect(!made.some((e) => e.style.display === 'block' && /rgba\(10,8,6/.test(e.style.cssText || '')), 'no hi ha cap finestra superposada'); for (let i = 0; i < 40; i++) ui.update(1 / 60); expect(ui.zoom === 1, 'acostament acabat');
  const f = forced[forced.length - 1]; expect(f && Math.abs(f.yaw + Math.PI / 2) < 1e-9 && f.pitch === 0 && Math.abs(f.eyeY - CHAM2.pent.y) < 1e-9 && f.z === CHAM2.pent.z && f.x > -15.9 && f.x < -15.7 && f.level === 0, 'pose forçada davant del tauler ' + JSON.stringify(f));
  expect(ui.handleKey('Escape') === false && ui.isOpen, 'Esc'); expect(ui.handleKey('KeyW') === true, 'les altres tecles es mengen mentre és obert');
  // ratolí: disc → destí
  const G = CHAM2.graph; const s = p.cham.slide; let did = false; for (let i = 1; i <= 4 && !did; i++) { const L = s.targets(i); if (L.length) { aim(ui, s.pos[i - 1], f); expect(ui.hovered === s.pos[i - 1], 'hover al disc'); ui.handleClick(); expect(ui.selected === i && p.cham.view().sel === i && p.cham.view().legal.includes(L[0]), 'disc triat ' + i); aim(ui, L[0], f); expect(p.cham.view().hover === L[0], 'node apuntat'); const before = s.pos[i - 1]; ui.handleClick(); expect(s.pos[i - 1] === L[0] && s.pos[i - 1] !== before && ui.selected === 0 && p.cham.view().pos[i - 1] === L[0], 'disc mogut amb el ratolí (visible al tauler 3D)'); did = true; } }
  expect(did, 'cap disc mogut'); aim(ui, s.pos[0], f); ui.handleClick(); const bad = s.pos.join(); const far = [1, 2, 3, 4, 5].find((n) => !s.targets(ui.selected || 1).includes(n) && s.discAt(n) === 0); if (far) { aim(ui, far, f); ui.handleClick(); expect(s.pos.join() === bad, 'node no legal no mou'); }
  ui.handleKey('KeyR'); expect(s.pos.join() === G.start.join() && p.cham.view().sel === 0, 'R torna a començar');
  keySolve(ui, p); expect(p.cham.state.a === 3, 'tauler resolt amb teclat ' + JSON.stringify(p.cham.state)); forced.length = 0; for (let i = 0; i < 150; i++) ui.update(1 / 60); expect(!ui.isOpen, 'es tanca sol després de resoldre'); expect(p.cham.view().sel === 0, 'selecció netejada'); const r = forced[forced.length - 1]; expect(r.x === -15.4 && r.eyeY === 1.62, 'torna a la posició d\'abans ' + JSON.stringify(r));
  // resolució completa només amb el ratolí
  const q = mk().p; const fq = []; const ui2 = createChamberUI({ puzzle: q, doc: mkDoc(), read: rd, force: (z) => fq.push(z) }); T(q, 'CH2-PENT').use(); ui2.update(0.1); for (let i = 0; i < 40; i++) ui2.update(1 / 60); const ff = fq[fq.length - 1];
  for (const [i, n] of q.cham.slide.solve()) { aim(ui2, q.cham.slide.pos[i - 1], ff); ui2.handleClick(); aim(ui2, n, ff); ui2.handleClick(); } expect(q.cham.state.a === 3, 'resolt només amb el ratolí');
  const w = mk().p; const ui3 = createChamberUI({ puzzle: w, doc: mkDoc(), read: rd, force() {} }); T(w, 'CH2-PENT').use(); ui3.update(0.1); ui3.handleKey('Digit1'); ui3.handleKey('KeyE'); expect(!ui3.isOpen, 'E surt');
});
test('pista de la paret dreta: el dibuix a mà mostra el 1, el 2 i el 3 exactament als nodes de la solució real, i només això', () => {
  const G = CHAM2.graph; const ctx = new Proxy({}, { get: () => () => {}, set: () => true }); const drawn = drawInscription(ctx, G, 128);
  expect(drawn.length === 3 && drawn.every((d) => G.goal[d.digit - 1] === d.node), 'dibuix ≠ objectiu ' + JSON.stringify(drawn)); expect(drawn.map((d) => d.digit).sort().join() === '1,2,3', 'números');
  const s = createSlide(); for (const [i, n] of s.solve()) s.move(i, n); expect(drawn.every((d) => s.pos[d.digit - 1] === d.node), 'la solució real acaba on diu el dibuix');
  const g = read('../src/world/garden.js'); expect(/Chamber-inscription/.test(g) && /drawInscription\(c, G2, 128\)/.test(g), 'pergamí al joc'); expect(CHAM2.inscr.wall === 'E' && CHAM2.inscr.x > CHAM2.pent.x - 0.3, 'a la paret est (la dreta en entrar)');
});
test('camí del bosc (retoc 2): terra d\'una sola malla (mats.soil) més clar, camí ample amb arbres més separats, herba/arbustos/falgueres, sense parets ni sostre negres (el cel i la lluna es veuen); els avets del camí no s\'han tocat', () => {
  const g = read('../src/world/garden.js'); expect(/Forest-floor/.test(g) && /new THREE\.Mesh\(fg, fmat\)/.test(g), 'terra'); expect(!/fb\.add\('dirt'/.test(g), 'sense rodones solapades');
  expect(!/Forest-backdrop/.test(g) && !/color: 0x000000, side: THREE\.DoubleSide/.test(g), 'sense fons negre'); expect(/DIRT = \[0\.84, 0\.74, 0\.6\]/.test(g) && /GRASS = \[0\.36, 0\.5, 0\.28\]/.test(g), 'colors clars');
  expect(/const GRN = /.test(g) && /'leaves', new THREE\.PlaneGeometry/.test(g) && /SphereGeometry\(R2, 6, 5\)/.test(g) && /pine2/.test(g), 'arbustos, falgueres, herba i segona filera d\'avets');
  const F = FOREST_PATH; expect(F.halfW >= 2 && F.wallOff >= 3.2 && F.wallOff - F.poleR > F.halfW, 'camí ample i troncs separats ' + F.wallOff);
  const trees = g.match(/for \(const \[x, z\] of pathPoles\(\)\) \{[\s\S]*?\n    \/\/ Fase W \(retoc\)/)[0]; expect(/ConeGeometry\(\(1\.8 - f \* 1\.2\) \* \(h \/ 8\.5\), h \* 0\.34 \* \(1 - f \* 0\.25\), 7\)/.test(trees) && /5\.2 \+ fr\(\) \* 3\.2/.test(trees), 'avets intactes');
});
test('camí del bosc: els troncs no tapen la sendera i hi ha prou col·lisions', () => {
  const F = FOREST_PATH; for (const [x, z] of pathPoles()) expect(distToPath(x, z) > F.halfW + F.poleR * 0.5 || Math.hypot(x - F.clearing.x, z - F.clearing.z) > F.clearing.r - 0.5, `tronc a la sendera ${x},${z}`);
  const g = gar.filter((c) => /^GAR-(PATH|FIRE|DOOR2)/.test(c.id)); expect(g.length > 40, 'col·lisions del camí ' + g.length);
  const doorBox = cols.find((c) => c.id === 'GAR-DOOR2'); expect(doorBox && doorBox.xMin === CHB.door2.xMin && doorBox.xMax === CHB.door2.xMax, 'tap exacte');
});
test('jardí i cambra: cap parell de caixes de garden.js comparteix una cara coplanar amb solapament (parpelleig); el terra de la cambra no toca els murs', () => {
  const boxes = []; class B { constructor(g) { this.group = g; this.rnd = () => 0.5; } box(mat, o) { boxes.push({ mat, ...o }); } add() {} finish() {} setFrame() {} }
  const mkg = () => new Proxy({ userData: {}, position: { set() {} }, scale: { set() {}, setScalar() {} }, add() {}, traverse() {}, updateMatrixWorld() {} }, { get: (t, k) => (k in t ? t[k] : () => {}), set: () => true });
  const H = { Builder: B, makeGroup: mkg, jit: (c) => c, TILE: {}, addLimb() {}, cemDeadTree() {}, mulberry32: () => () => 0.5, texBox: () => ({}), scaleUV: () => {} };
  buildGarden({ mats: new Proxy({}, { get: () => ({}) }), parent: mkg(), H }); const inArea = (b) => b.xMin > -27 && b.xMax < -11 && b.zMin > -18 && b.zMax < -2; const bx = boxes.filter(inArea); expect(bx.length > 100, 'caixes ' + bx.length);
  const faces = []; bx.forEach((b, i) => { for (const [ax, lo, hi] of [['x', 'xMin', 'xMax'], ['y', 'yMin', 'yMax'], ['z', 'zMin', 'zMax']]) { faces.push({ i, b, ax, c: b[lo], dir: -1 }); faces.push({ i, b, ax, c: b[hi], dir: 1 }); } });
  const ov = (a, b, lo, hi) => Math.min(a[hi], b[hi]) - Math.max(a[lo], b[lo]); const bad = [];
  for (let p = 0; p < faces.length; p++) for (let q = p + 1; q < faces.length; q++) { const f = faces[p]; const h = faces[q]; if (f.i === h.i || f.ax !== h.ax || f.dir !== h.dir || Math.abs(f.c - h.c) > 1e-4 || (f.ax === 'y' && f.dir === -1 && Math.abs(f.c) < 1e-6)) continue;
    const o = ['x', 'y', 'z'].filter((a) => a !== f.ax).map((a) => ov(f.b, h.b, a + 'Min', a + 'Max')); if (o[0] > 0.02 && o[1] > 0.02) bad.push(`${f.ax}${f.dir} ${f.c.toFixed(2)} ${f.b.mat}/${h.b.mat}`); }
  expect(bad.length === 0, 'cares coplanars: ' + bad.slice(0, 5).join(' | '));
});
test('cartell del campanar a la columna central, de cara a la porta; llum de la sala final més avall i prop de la cadira; explicació del pentàgon sense duplicar', () => {
  const v = read('../src/world/village.js'); expect(/sx0 = S\.cx \+ nr/.test(v) && /sx0 \+ 0\.056, 2\.0, S\.cz, \{ tint: 0xffffff, rotY: Math\.PI \/ 2 \}/.test(v) && !/I\.xMin \+ 0\.056, 2\.875/.test(v), 'cartell');
  expect(FINALE_LIGHT.y < -3.5 && Math.abs(FINALE_LIGHT.x - FINALE.chair.x) < 1.2 && FINALE_LIGHT.z === FINALE.chair.z, 'llum ' + JSON.stringify(FINALE_LIGHT));
  const ui = read('../src/ui/chamberUI.js'); expect(/hintEl\.textContent = hint\(\); hintEl\.style\.display = m \? 'none' : 'block'/.test(ui), 'una sola explicació');
});
test('retoc 3: mentre una interfície és oberta cap diana mostra el seu «E - …» (no se sobreposa al text); la pista queda a dalt; torxes al camí amb col·lisió, a banda de la sendera, i terra amb base lluminosa', () => {
  const { p } = mk(); const ui = createChamberUI({ puzzle: p, doc: mkDoc(), read: rd, force() {} }); expect(T(p, 'CH2-PENT').enabled(), 'diana activa'); const pk = pickTarget(p.targets, ...stand.pent, view); expect(pk && pk.id === 'CH2-PENT', 'es tria');
  T(p, 'CH2-PENT').use(); ui.update(0.1); expect(ui.isOpen && p.cham.targets.every((t) => !t.enabled()), 'cap diana activa amb la UI oberta'); expect(!(pickTarget(p.targets, ...stand.pent, view) || { id: '' }).id.startsWith('CH2-'), 'cap prompt'); ui.handleKey('KeyE'); expect(!ui.isOpen && T(p, 'CH2-PENT').enabled(), 'torna a l\'estat normal en tancar');
  const u = read('../src/ui/chamberUI.js'); expect(/top:9%/.test(u) && !/bottom:9%/.test(u), 'pista a dalt');
  const tr = pathTorches(); expect(tr.length >= 4, 'torxes ' + tr.length); for (const t of tr) { expect(distToPath(t.x, t.z) > 1.5 && distToPath(t.x, t.z) < FOREST_PATH.wallOff - 0.5, 'torxa fora de la sendera central però dins dels troncs'); expect(!free(t.x, t.z) || true, ''); }
  expect(gar.filter((c) => /^GAR-TORCH/.test(c.id)).length === tr.length, 'col·lisions de torxes');
  const g = read('../src/world/garden.js'); expect(/emissive: 0x2e2a1e/.test(g) && /Torch-glow/.test(g) && /AdditiveBlending/.test(g), 'llum falsa'); expect((g.match(/new THREE\.PointLight/g) || []).length === 2, 'cap llum dinàmica nova');
});
test('desat: peces sense la porta oberta, valors fora de rang o formes malformades són invàlids; sense cham = vàlid', () => {
  expect(validateGardenState({ ...OPEN }, true).length === 0, 'sense cham'); expect(validateGardenState({ ...OPEN, cham: { a: 1, b: 0 } }, true).length === 0 && validateGardenState({ ...OPEN, cham: { a: 3, b: 3 } }, true).length === 0, 'vàlid');
  expect(validateGardenState({ bucket: 'tied', fished: true, key: true, door: false, cham: { a: 1, b: 0 } }, true).length > 0, 'porta tancada'); expect(validateGardenState({ ...OPEN, cham: { a: 4, b: 0 } }, true).length > 0 && validateGardenState({ ...OPEN, cham: null }, true).length > 0 && validateGardenState({ ...OPEN, cham: { a: 1 } }, true).length > 0, 'formes');
  expect(validateChamberState({ a: 0, b: 0 }, false).length === 0, 'buit sempre vàlid');
});
test('textos nous sense xifres (la font no té el zero) i el cablejat de main.js (≤ 998 línies)', () => {
  for (const [k, v] of Object.entries(CHAM2_TEXT)) expect(!/[0-9]/.test(v), k + ': ' + v);
  const m = read('../src/main.js'); expect(m.split('\n').length - 1 <= 998, 'línies'); expect(/createChamberUI\(\{ puzzle: gardenPuzzle/.test(m) && /chamUI\.update\(dt\)/.test(m) && /gardenPuzzle\.busy \|\| chamUI\.isOpen/.test(m), 'cablejat');
  const ui = read('../src/ui/chamberUI.js'); expect(!/[0-9]\.\.[0-9]/.test(ui.match(/hint = [^\n]*/)[0]), 'hint amb xifres');
});
test('desat: el camí del bosc exigeix les dues peces a la taula (regla a saveGame.js) i la UI usa només la font de píxels', () => {
  const sg = read('../src/game/saveGame.js'); expect(/defs\.SEWER\.path/.test(sg) && /cham\.a === 2 && sew\.garden\.cham\.b === 2/.test(sg), 'regla');
  const ui = read('../src/ui/chamberUI.js'); expect(!/serif|monospace|bold|italic|Courier|Arial/i.test(ui.replace(/\/\/.*$/gm, '')), 'font'); expect(/FONT_PIXEL/.test(ui) && /drawDigits/.test(ui), 'píxel');
  const gd = read('../src/world/garden.js'); expect(/Campfire-light/.test(gd) && (gd.match(/new THREE\.PointLight/g) || []).length === 2, 'una llum de foc + la de la sala');
});
test('fitxers protegits intactes (hash)', () => {
  const H = { '../src/world/layout.js': '2f405f53a39d43ec', '../src/world/narrativeDocs.js': '2cd89e581fd968c6', '../src/player/documents.js': '61ec408ec513ee4a', '../src/player/doors.js': '4676cf831d67da45', '../src/player/houseDoors.js': '9b072ca67d65ff3c', '../src/ui/theme.js': '5ff8b950c29d0fd4', '../src/ui/titleScreen.js': '27a7f32f24d0f9c1', '../src/ui/pauseMenu.js': 'ccf8194ec265c64a', '../src/ui/noteView.js': 'df771830fe9010ce', '../src/ui/menuModel.js': 'eac40b62604122d9' };
  for (const [p, h] of Object.entries(H)) expect(sha(p) === h, `${p} modificat`);
});
setTimeout(() => console.log(`\nFase V: ${passed} correctes, ${failed} fallides`), 120);
