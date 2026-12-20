// =====================================================================
// THE FORGOTTEN VILLAGE — EL POU I EL JARDÍ POSTERIOR (Fase T): GEOMETRIA
// =====================================================================
// Només dibuixa (les dades són a gardenData.js; la seqüència, a src/player/finale.js). Tot FORA de `root` del poble (grups propis a `scene`), amb els
// mateixos materials, la mateixa tècnica de Builder (peces fusionades per material) i el mateix estil low-poly / píxel-art que la resta.
//   · Jardí: clos de 14 × 8,6 m (terra irregular amb herba, mates altes, mates seques, males herbes, 2 arbres morts, gronxador, pou de pedra, atrezzo).
//   · Pou: anell de pedra + pas intern (pedra gastada) fins a y −4,7 amb l'escala de ferro a la paret sud; el pla del terra hi té un forat (WELL_HOLE, a main.js) i es veu el fons.
//   · Fase Y: TAPA DE CLAVEGUERA al racó sud-est (MANHOLE): anell de ferro, pas i escala; la pujada de les clavegueres surt per aquí (tapa oberta a terra després). El pou és només del puzle.
//   · Sala final (clavegueres): cadira, monjo (esquena), escala de ferro i forat fosc al sostre. La seqüència els mostra/amaga (setFinale).
// `H` = ajudes de village.js (Builder, makeGroup, jit, texBox, TILE, addLimb, cemDeadTree, mulberry32): s'injecten per no crear una importació circular.
// =====================================================================
import * as THREE from 'three';
import { drawDigits, digitsWidth } from '../ui/pixelDigits.js';
import { GARDEN, WELL, MANHOLE, GARDEN_TREES, SWING, FINALE, GARDEN_CRATE, FINALE_LIGHT, CHAMBER, PUZZLE, CHAM2, FOREST_PATH, GROUND_OUTER_HOLES, FOREST_ENCLOSURE, EASTER_EGG, enclosurePoles, forestTrees, inEnclosure, pathSamples, pathPoles, pathBushes, pathTorches, distToPath } from './gardenData.js';

const pick = (a, r) => a[Math.floor(r() * a.length)];
const DRY = [0xc8b884, 0xb8a874, 0xd0c090, 0xa89a6c];       // herba seca (multiplica el verd de la textura)
const WET = [0x8a9a64, 0x7c8c5a, 0x96a070];                  // herba humida i fosca
const smoothstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Taca de herba (0 = terra nua, 1 = herba alta): soroll suau determinista a partir de la posició.
export const grassField = (x, z) => 0.5 + 0.28 * Math.sin(x * 0.61 + 1.7) * Math.cos(z * 0.83 - 0.4) + 0.22 * Math.sin((x + z) * 0.37 + 2.1);

// Cilindre buit amb les cares MIRANT CAP A DINS (per veure's des de dins del pou). Sense índex (es fusiona amb el Builder).
export function innerTubeGeometry(cx, cz, rad, y0, y1, seg, tile) {
  const pos = []; const nor = []; const uv = []; const circ = (2 * Math.PI * rad) / tile; const hv = (y1 - y0) / tile;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2; const a1 = ((i + 1) / seg) * Math.PI * 2;
    const P = (a, y) => [cx + rad * Math.cos(a), y, cz + rad * Math.sin(a)];
    const N = (a) => [-Math.cos(a), 0, -Math.sin(a)];
    const B0 = P(a0, y0); const B1 = P(a1, y0); const T0 = P(a0, y1); const T1 = P(a1, y1);
    const u0 = (i / seg) * circ; const u1 = ((i + 1) / seg) * circ;
    for (const [p, n, u, v] of [[B0, N(a0), u0, 0], [B1, N(a1), u1, 0], [T0, N(a0), u0, hv], [B1, N(a1), u1, 0], [T1, N(a1), u1, hv], [T0, N(a0), u0, hv]]) { pos.push(...p); nor.push(...n); uv.push(u, v); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// Terra del jardí: UNA malla plana amb color per vèrtex (terra nua ↔ herba humida), amb forat sota el pou (l'anell de pedra el tapa).
export function gardenSoilGeometry(rnd, cell = 0.25) {
  const C = GARDEN.clos; const x0 = C.xMin - 0.4; const x1 = C.xMax + 0.05; const z0 = C.zMin - 0.4; const z1 = C.zMax + 0.4;
  const nx = Math.round((x1 - x0) / cell); const nz = Math.round((z1 - z0) / cell); const sx = (x1 - x0) / nx; const sz = (z1 - z0) / nz;
  const pos = []; const uv = []; const col = []; const idx = []; const ids = new Map();
  const DIRT = [0.46, 0.42, 0.36]; const GRASS = [0.3, 0.36, 0.22];
  const vert = (i, j) => {
    const key = `${i},${j}`; if (ids.has(key)) return ids.get(key);
    const x = x0 + i * sx; const z = z0 + j * sz; const g = smoothstep(0.38, 0.78, grassField(x, z)); const f = 0.8 + 0.2 * rnd();
    const wall = Math.min(x - C.xMin, C.xMax - x, z - C.zMin, C.zMax - z); const dark = wall < 1 ? 0.78 + 0.22 * Math.max(0, wall) : 1;   // més brut vora els murs
    col.push(...DIRT.map((d, q) => (d * (1 - g) + GRASS[q] * g) * f * dark));
    pos.push(x, 0, z); uv.push(x / 2, z / 2); ids.set(key, pos.length / 3 - 1); return ids.get(key);
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const cx = x0 + (i + 0.5) * sx; const cz = z0 + (j + 0.5) * sz;
    const far = Math.hypot(Math.abs(cx - WELL.x) + sx / 2, Math.abs(cz - WELL.z) + sz / 2);
    const farM = Math.hypot(Math.abs(cx - MANHOLE.x) + sx / 2, Math.abs(cz - MANHOLE.z) + sz / 2);   // Fase Y: forat de la tapa de claveguera
    if (far <= WELL.rOuter - 0.04 || farM <= MANHOLE.rOuter - 0.04) continue;                         // cap cel·la no pot tapar l'obertura (r < 0,85): amb cel·les de 0,25 m la diagonal és 0,35
    const a = vert(i, j); const b = vert(i + 1, j); const c = vert(i, j + 1); const d = vert(i + 1, j + 1);
    idx.push(a, c, b, b, c, d);                                        // cap amunt (+Y)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const nor = new Float32Array(pos.length); for (let q = 1; q < nor.length; q += 3) nor[q] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}

// Fase W: el dibuix antic de la pista (pergamí amb tinta): el mateix pentàgon que el tauler (mateixos nodes i carrils) i, a cada node de la solució, el número del disc (1, 2, 3).
// Només dibuixa, i retorna [{digit, node}] per poder comprovar que coincideix amb CHAM2.graph.goal. `c` és un context 2D; S la mida en píxels.
export function drawInscription(c, G, S = 128) {
  const hand = (k) => Math.sin(k * 12.9898) * 43758.5453 % 1;      // soroll determinista (traç tremolós)
  const j = (k, a) => hand(k) * a;
  c.fillStyle = '#b6a174'; c.fillRect(0, 0, S, S);
  for (let k = 0; k < 160; k++) { const v = (k * 37) % 255; c.fillStyle = k % 3 ? `rgba(120,92,52,0.10)` : `rgba(226,208,160,0.12)`; c.fillRect((k * 53) % S, (k * 31) % S, 6 + (k % 7) * 3, 3 + (k % 4) * 2); void v; }
  c.fillStyle = 'rgba(70,46,22,0.30)'; for (const [x, y, r] of [[8, 10, 14], [S - 12, S - 14, 18], [S - 8, 12, 9], [14, S - 10, 10]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.strokeStyle = '#3a2814'; c.lineWidth = 2; c.beginPath(); c.rect(5 + j(1, 1), 5 + j(2, 1), S - 10, S - 10); c.stroke();
  const M = S * 0.17; const W = S - 2 * M; const Q = (n) => [M + G.nodes[n][0] * W, M + G.nodes[n][1] * W];
  const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`); const blocked = (a, b) => G.blocked.some(([x, y]) => key(x, y) === key(a, b));
  const wob = (pts, seed) => { c.beginPath(); pts.forEach(([x, y], i) => { const px = x + j(seed + i * 3, 1.3); const py = y + j(seed + i * 3 + 1, 1.3); if (i) c.lineTo(px, py); else c.moveTo(px, py); }); c.stroke(); };
  c.strokeStyle = '#2a1b0e'; c.lineWidth = 3; c.lineCap = 'round';
  G.edges.forEach(([a, b], e) => { const via = ((G.via && G.via[key(a, b)]) || []).map(([u, v]) => [M + u * W, M + v * W]); const A = Q(a); const B = Q(b); const pts = [A, ...via, B]; const seg = []; for (let q = 0; q < pts.length - 1; q++) { for (let t = 0; t <= 3; t++) seg.push([pts[q][0] + (pts[q + 1][0] - pts[q][0]) * t / 3, pts[q][1] + (pts[q + 1][1] - pts[q][1]) * t / 3]); } wob(seg, 10 + e * 17);
    if (blocked(a, b)) { const mx = (A[0] + B[0]) / 2; const my = (A[1] + B[1]) / 2; const nx = -(B[1] - A[1]); const ny = B[0] - A[0]; const nl = Math.hypot(nx, ny) || 1; c.lineWidth = 4; c.beginPath(); c.moveTo(mx - nx / nl * 6, my - ny / nl * 6); c.lineTo(mx + nx / nl * 6, my + ny / nl * 6); c.stroke(); c.lineWidth = 3; } });
  const drawn = [];
  for (const n of Object.keys(G.nodes).map(Number)) { const [x, y] = Q(n); const num = G.goal.indexOf(n); const r = num >= 0 ? 12 : 6; c.fillStyle = '#b6a174'; c.beginPath(); c.arc(x, y, r + 1, 0, 7); c.fill();
    c.strokeStyle = '#2a1b0e'; c.lineWidth = 3; c.beginPath(); for (let a = 0; a <= 12; a++) { const t = (a / 12) * Math.PI * 2; const rr = r + j(n * 7 + a, 0.8); if (a) c.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); else c.moveTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); } c.stroke();
    if (num >= 0) { drawDigits(c, String(num + 1), Math.round(x - 4.5), Math.round(y - 7.5), 3, '#2a1b0e'); drawn.push({ digit: num + 1, node: n }); } }
  return drawn;
}

export function buildGarden({ mats, parent, H }) {
  const { Builder, makeGroup, jit, TILE, addLimb, cemDeadTree } = H;
  const C = GARDEN.clos;
  const root = makeGroup('Garden', GARDEN.id); const disposables = [];

  // ---------------------------------------------------------------- terra, camins de herba, mates
  const soil = new THREE.Mesh(gardenSoilGeometry(H.mulberry32(7301)), mats.soil); soil.name = 'Garden-soil'; soil.position.y = 0.02; soil.receiveShadow = true; root.add(soil);

  const props = makeGroup('GardenProps'); const b = new Builder(props, mats, 7310); const r = b.rnd;
  const free = (x, z, m) => x > C.xMin + m && x < C.xMax - m && z > C.zMin + m && z < C.zMax - m && Math.hypot(x - WELL.x, z - WELL.z) > WELL.rOuter + m && Math.hypot(x - MANHOLE.x, z - MANHOLE.z) > MANHOLE.rOuter + m
    && !GARDEN_TREES.some((t) => Math.hypot(x - t.visual.center.x, z - t.visual.center.z) < t.visual.trunkRadius + m)
    && !(x > SWING.x - SWING.halfW - 0.3 && x < SWING.x + SWING.halfW + 0.3 && Math.abs(z - SWING.z) < 0.8);   // sota el gronxador no hi creix res
  const card = (x, z, s, tint) => { b.add('grass', new THREE.PlaneGeometry(s, s * 0.9), x, s * 0.45, z, { tint, rotY: r() * 1.5 }); b.add('grass', new THREE.PlaneGeometry(s, s * 0.9), x, s * 0.45, z, { tint, rotY: Math.PI / 2 + r() * 1.5 }); };
  let tufts = 0; let tall = 0; let weeds = 0; let patches = 0;
  for (let k = 0; k < 1800 && tufts < 150; k++) {                    // herba baixa escampada: més densa on el camp d'herba és alt
    const x = C.xMin + 0.3 + r() * (C.xMax - C.xMin - 0.6); const z = C.zMin + 0.3 + r() * (C.zMax - C.zMin - 0.6); const g = grassField(x, z);
    if (!free(x, z, 0.3) || r() > smoothstep(0.3, 0.8, g)) continue;
    const s = 0.34 + r() * 0.3; card(x, z, s, jit(pick(g > 0.62 ? WET : DRY, r), 0.1, r)); tufts += 1;
  }
  for (let k = 0; k < 1200 && tall < 40; k++) {                      // mates d'herba ALTA (≈1 m) només on la taca d'herba és forta; la resta queda de terra nua
    const x = C.xMin + 0.5 + r() * (C.xMax - C.xMin - 1); const z = C.zMin + 0.5 + r() * (C.zMax - C.zMin - 1);
    if (!free(x, z, 0.5) || grassField(x, z) < 0.74) continue;
    for (let q = 0; q < 3; q++) card(x + (r() - 0.5) * 0.5, z + (r() - 0.5) * 0.5, 0.75 + r() * 0.45, jit(pick(DRY, r), 0.1, r));
    tall += 1;
  }
  for (let k = 0; k < 900 && weeds < 60; k++) {                      // males herbes als racons i vora els murs
    const x = C.xMin + 0.2 + r() * (C.xMax - C.xMin - 0.4); const z = C.zMin + 0.2 + r() * (C.zMax - C.zMin - 0.4);
    const corner = Math.min(x - C.xMin, C.xMax - x) < 1.3 && Math.min(z - C.zMin, C.zMax - z) < 1.3;
    if (!free(x, z, 0.25) || !(corner || Math.min(x - C.xMin, z - C.zMin, C.zMax - z) < 0.5) || r() > 0.7) continue;
    card(x, z, 0.5 + r() * 0.5, jit(pick(DRY, r), 0.12, r)); weeds += 1;
  }
  const BUSHES = [[-24.6, -7.4], [-19.4, -10.6], [-13.6, -11.2], [-21.4, -4.3], [-25, -4.2], [-13.2, -6.9]];   // matolls secs: branquetes fosques + cartes seques
  for (const [x, z] of BUSHES) {
    for (let q = 0; q < 5; q++) { const a = r() * Math.PI * 2; const L = 0.45 + r() * 0.35; addLimb(b, 'bark', [x, 0.02, z], [x + Math.cos(a) * L * 0.6, 0.5 + r() * 0.4, z + Math.sin(a) * L * 0.6], 0.03, 0.012, 4, jit(0x8a8070, 0.1, r)); }
    for (let q = 0; q < 3; q++) card(x + (r() - 0.5) * 0.3, z + (r() - 0.5) * 0.3, 0.7 + r() * 0.3, jit(0xa89868, 0.1, r));
  }
  for (let k = 0; k < 600 && patches < 34; k++) {                    // taques fosques de terra humida
    const x = C.xMin + 0.5 + r() * (C.xMax - C.xMin - 1); const z = C.zMin + 0.5 + r() * (C.zMax - C.zMin - 1);
    if (!free(x, z, 0.5) || grassField(x, z) > 0.62) continue;
    b.add('patch', new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2), x, 0.034, z, { rotY: r() * Math.PI, tint: jit(pick([0x4b4a3e, 0x434a38, 0x3f4535, 0x40382e], r), 0.08, r) }); patches += 1;
  }

  // ---------------------------------------------------------------- parets (mateix tipus de pedra que els murs del poble; alçada i corona irregulars)
  for (const w of GARDEN.walls) {
    const alongX = w.xMax - w.xMin > w.zMax - w.zMin; const t0 = alongX ? 0 : (w.zMin === -12.4 ? 0.4 : 0); const t1 = alongX ? 0 : (w.zMax === -3 ? 0.4 : 0);   // Fase W: els murs N–S no repeteixen el bloc de cantonada (cares coplanars que parpellejaven)
    const len = (alongX ? w.xMax - w.xMin : w.zMax - w.zMin) - t0 - t1; const n = Math.max(1, Math.round(len / 1.3)); const step = len / n;
    for (let i = 0; i < n; i++) {
      const nearCh = alongX && w.zMin < CHAMBER.outer.zMax && (w.xMin + i * step) < CHAMBER.outer.xMax && (w.xMin + (i + 1) * step) > CHAMBER.outer.xMin;   // Fase U: els trams que fan de paret sud de la cambra arriben al seu sostre
      const h = nearCh ? CHAMBER.height : GARDEN.wallHeight * (0.84 + 0.16 * r());           // ruïnosa: no tots els trams són igual d'alts
      const a0 = (alongX ? w.xMin : w.zMin + t0) + i * step; const a1 = a0 + step + 0.002;
      b.box('stone', alongX ? { xMin: a0, xMax: a1, yMin: 0, yMax: h, zMin: w.zMin, zMax: w.zMax } : { xMin: w.xMin, xMax: w.xMax, yMin: 0, yMax: h, zMin: a0, zMax: a1 }, jit(0x8c8e96, 0.1, r));
      if (r() > 0.5) b.box('stone', alongX ? { xMin: a0 + 0.1, xMax: a1 - 0.1, yMin: h, yMax: h + 0.12 + r() * 0.1, zMin: w.zMin - 0.03, zMax: w.zMax + 0.03 } : { xMin: w.xMin - 0.03, xMax: w.xMax + 0.03, yMin: h, yMax: h + 0.12 + r() * 0.1, zMin: a0 + 0.1, zMax: a1 - 0.1 }, jit(0x7c7e88, 0.1, r));   // pedra de corona
    }
  }

  // ---------------------------------------------------------------- arbres morts
  for (const t of GARDEN_TREES) cemDeadTree(b, t);

  // ---------------------------------------------------------------- el pou
  {
    const ringN = 14; const rm = (WELL.rInner + WELL.rOuter) / 2; const bw = (2 * Math.PI * rm) / ringN + 0.08; const bt = WELL.rOuter - WELL.rInner;
    for (let i = 0; i < ringN; i++) {                                // anell de blocs de pedra
      const a = (i / ringN) * Math.PI * 2 + (r() - 0.5) * 0.04; const hh = WELL.rimY * (0.9 + 0.1 * r());
      b.add('stone', H.texBox(bt, hh, bw, TILE.stone, r), WELL.x + Math.cos(a) * rm, hh / 2, WELL.z + Math.sin(a) * rm, { rotY: -a, tint: jit(0x80838c, 0.1, r) });
    }
    b.add('stoneWorn', innerTubeGeometry(WELL.x, WELL.z, WELL.rInner - 0.02, WELL.shaftBottom, 0.02, 14, TILE.stoneWorn), 0, 0, 0, { tint: jit(0x5a5e68, 0.04, r) });   // paret del pas, per dins
    b.add('stoneWorn', new THREE.CircleGeometry(WELL.rInner, 14).rotateX(-Math.PI / 2), WELL.x, WELL.shaftBottom + 0.01, WELL.z, { tint: 0x30333a });           // fons
    // escala de ferro dins el pas (paret sud), de baix fins una mica per sobre de l'anell
    const lz = WELL.z + WELL.rInner - 0.05; const y0 = WELL.shaftBottom + 0.05; const y1 = WELL.rimY + 0.35;
    for (const sx of [-0.27, 0.27]) b.box('plainD', { xMin: WELL.x + sx - 0.025, xMax: WELL.x + sx + 0.025, yMin: y0, yMax: y1, zMin: lz - 0.05, zMax: lz }, 0x4a4540);
    for (let y = y0 + 0.2; y < y1 - 0.05; y += 0.3) b.box('plainD', { xMin: WELL.x - 0.27, xMax: WELL.x + 0.27, yMin: y, yMax: y + 0.03, zMin: lz - 0.07, zMax: lz - 0.03 }, jit(0x5a4a3e, 0.08, r));
    // bastiment del pou: dos muntants, travesser, politja rovellada i una corda que penja (sense galleda)
    for (const sx of [-1.5, 1.5]) b.box('wood', { xMin: WELL.x + sx - 0.07, xMax: WELL.x + sx + 0.07, yMin: 0, yMax: 2.15, zMin: WELL.z - 0.07, zMax: WELL.z + 0.07 }, jit(0x5c4a3a, 0.1, r));
    b.box('wood', { xMin: WELL.x - 1.65, xMax: WELL.x + 1.65, yMin: 2.1, yMax: 2.24, zMin: WELL.z - 0.075, zMax: WELL.z + 0.075 }, jit(0x54443a, 0.1, r));
    b.add('plainD', new THREE.CylinderGeometry(0.16, 0.16, 0.06, 8).rotateZ(Math.PI / 2), WELL.x, 1.96, WELL.z, { tint: 0x4a4038 });
  }

  // ---------------------------------------------------------------- Fase Y: la tapa de claveguera (racó sud-est)
  // Anell de ferro rasant (amb el pas fosc per dins i l'escala a la paret sud) i la tapa en dos estats: tancada sobre el forat / oberta, a terra, al costat.
  const lidClosed = makeGroup('ManholeLidClosed'); const lidOpen = makeGroup('ManholeLidOpen'); lidClosed.userData.dynamic = true; lidOpen.userData.dynamic = true;
  {
    const M = MANHOLE;
    b.add('plainD', new THREE.RingGeometry(M.rInner - 0.02, M.rOuter, 16).rotateX(-Math.PI / 2), M.x, 0.035, M.z, { tint: 0x4a4540 });                 // marc de ferro rasant
    b.add('stoneWorn', innerTubeGeometry(M.x, M.z, M.rInner - 0.02, M.shaftBottom, 0.03, 12, TILE.stoneWorn), 0, 0, 0, { tint: jit(0x4e525c, 0.04, r) });   // paret del pas
    b.add('stoneWorn', new THREE.CircleGeometry(M.rInner, 12).rotateX(-Math.PI / 2), M.x, M.shaftBottom + 0.01, M.z, { tint: 0x2a2c32 });                // fons
    const lz = M.z + M.rInner - 0.05; const y0 = M.shaftBottom + 0.05; const y1 = 0.9;
    for (const sx of [-0.2, 0.2]) b.box('plainD', { xMin: M.x + sx - 0.025, xMax: M.x + sx + 0.025, yMin: y0, yMax: y1, zMin: lz - 0.05, zMax: lz }, 0x4a4540);
    for (let y = y0 + 0.2; y < y1 - 0.05; y += 0.3) b.box('plainD', { xMin: M.x - 0.2, xMax: M.x + 0.2, yMin: y, yMax: y + 0.03, zMin: lz - 0.07, zMax: lz - 0.03 }, jit(0x5a4a3e, 0.08, r));
    const lidGeo = () => new THREE.CylinderGeometry(M.lidR, M.lidR, 0.05, 16);
    const lb = new Builder(lidClosed, mats, 7377); lb.add('metal', lidGeo(), M.x, 0.05, M.z, { tint: 0x5a5650 }); lb.add('plainD', new THREE.RingGeometry(0.18, 0.3, 12).rotateX(-Math.PI / 2), M.x, 0.077, M.z, { tint: 0x3a3632 }); lb.finish();
    const ob = new Builder(lidOpen, mats, 7378); ob.add('metal', lidGeo(), M.lidOpen.x, 0.045, M.lidOpen.z, { tint: 0x5a5650 }); ob.add('plainD', new THREE.RingGeometry(0.18, 0.3, 12).rotateX(-Math.PI / 2), M.lidOpen.x, 0.072, M.lidOpen.z, { tint: 0x3a3632 }); ob.finish();
    lidOpen.visible = false; root.add(lidClosed); root.add(lidOpen);
  }

  // ---------------------------------------------------------------- atrezzo inventat (només visual, tret de la caixa)
  b.box('wood', { xMin: GARDEN_CRATE.xMin, xMax: GARDEN_CRATE.xMax, yMin: 0, yMax: 0.55, zMin: GARDEN_CRATE.zMin, zMax: GARDEN_CRATE.zMax }, jit(0x5a4a3a, 0.1, r));    // caixa podrida
  b.box('wood', { xMin: GARDEN_CRATE.xMin - 0.1, xMax: GARDEN_CRATE.xMin + 0.5, yMin: 0.5, yMax: 0.56, zMin: GARDEN_CRATE.zMin - 0.05, zMax: GARDEN_CRATE.zMin + 0.25 }, jit(0x4a3c30, 0.1, r));   // post trencat al damunt
  addLimb(b, 'wood', [-15.15, 0, -11.85], [-15.35, 1.5, -12.02], 0.022, 0.02, 4, 0x6a5a48);                                                                        // rasclet recolzat a la paret nord
  b.box('plainD', { xMin: -17.2, xMax: -16.6, yMin: 0.02, yMax: 0.06, zMin: -11.9, zMax: -11.8 }, 0x4a4036);
  for (const [x, z, s] of [[-14.6, -4.3, 0.28], [-24.2, -8.9, 0.22], [-20.4, -11.3, 0.3]]) b.add('stone', new THREE.SphereGeometry(s, 5, 4), x, s * 0.45, z, { tint: jit(0x7a7c84, 0.1, r), sy: 0.7 });   // pedres soltes
  b.add('earth', new THREE.ConeGeometry(0.18, 0.26, 7), -13.4, 0.12, -8.3, { tint: jit(0x6a4a38, 0.1, r), rotY: 0.3, sz: 1 });                                       // test de fang trencat


  // ---------------------------------------------------------------- Fase U: la CAMBRA DEL JARDINER (darrere el mur nord), la pedra solta i el pany
  const CH = CHAMBER; const D = CH.door; const O = CH.outer; const I = CH.interior;
  {
    const stoneT = () => jit(0x7a7d86, 0.08, r);
    b.box('stoneWorn', { xMin: I.xMin, xMax: I.xMax, yMin: 0, yMax: 0.03, zMin: I.zMin, zMax: I.zMax }, jit(0x5a5c62, 0.06, r)); b.box('stoneWorn', { xMin: D.xMin + 0.02, xMax: D.xMax - 0.02, yMin: 0, yMax: 0.03, zMin: I.zMax - 0.01, zMax: D.zMax - 0.003 }, jit(0x5a5c62, 0.06, r));   // Fase W: el terra no comparteix cara (z = −12) amb els murs del jardí: només la banda de la porta arriba a fora   // Fase V: el terra arriba fins a la banda de fora de la porta (sense graó)                         // terra de la cambra
    for (const w of CH.walls) b.box('stone', { xMin: w.xMin, xMax: w.xMax, yMin: 0, yMax: CH.height, zMin: w.zMin, zMax: w.zMax }, stoneT());
    b.box('stone', { xMin: O.xMin - 0.05, xMax: O.xMax + 0.05, yMin: CH.height, yMax: CH.height + 0.25, zMin: O.zMin - 0.05, zMax: D.zMax }, jit(0x6c6e76, 0.06, r));       // sostre
    b.box('stone', { xMin: D.xMin, xMax: D.xMax, yMin: D.h, yMax: CH.height, zMin: D.zMin, zMax: D.zMax }, stoneT());                                  // llinda damunt la porta
    const T = CH.table; const th = T.h;
    b.box('wood', { xMin: T.xMin, xMax: T.xMax, yMin: th - 0.06, yMax: th, zMin: T.zMin, zMax: T.zMax }, jit(0x5a4a3a, 0.08, r));                       // taula
    for (const [x, z] of [[T.xMin + 0.06, T.zMin + 0.06], [T.xMax - 0.06, T.zMin + 0.06], [T.xMin + 0.06, T.zMax - 0.06], [T.xMax - 0.06, T.zMax - 0.06]]) b.box('wood', { xMin: x - 0.04, xMax: x + 0.04, yMin: 0, yMax: th - 0.06, zMin: z - 0.04, zMax: z + 0.04 }, jit(0x4a3c30, 0.08, r));
    b.add('plain', new THREE.CylinderGeometry(0.035, 0.04, 0.16, 6), T.xMax - 0.25, th + 0.08, T.zMin + 0.3, { tint: 0xd8cfae });                         // espelma
    const sh = CH.shelf;
    for (const y of [0.5, 1.0, 1.5]) b.box('wood', { xMin: sh.xMin, xMax: sh.xMax, yMin: y, yMax: y + 0.04, zMin: sh.zMin, zMax: sh.zMax }, jit(0x54443a, 0.08, r));
    for (const z of [sh.zMin + 0.03, sh.zMax - 0.03]) b.box('wood', { xMin: sh.xMin + 0.004, xMax: sh.xMax - 0.004, yMin: 0, yMax: sh.h, zMin: z - 0.034, zMax: z + 0.034 }, jit(0x4a3c30, 0.08, r));
    for (let k = 0; k < 7; k++) { const y = [0.54, 1.04, 1.54][k % 3]; const z = sh.zMin + 0.2 + (k * 0.27) % (sh.zMax - sh.zMin - 0.3); b.add('earth', new THREE.CylinderGeometry(0.07, 0.08, 0.2, 6), (sh.xMin + sh.xMax) / 2, y + 0.1, z, { tint: jit(0x6a5a48, 0.12, r) }); }   // pots
    for (const [dx, dz, sc] of [[0, 0, 1], [0.5, 0.25, 0.85], [-0.1, 0.7, 0.9]]) b.add('plain', new THREE.SphereGeometry(0.34, 7, 5), CH.sacks.x + dx, 0.24 * sc, CH.sacks.z + dz, { tint: jit(0x8a7a5a, 0.1, r), sy: 0.75 * sc, sx: sc, sz: sc });   // sacs

    // Fase V: forats de la taula (pentàgon i rodó), com a rebaixos foscos a la tapa
    for (const k of ['a', 'b']) { const S = CHAM2.slots[k]; const g = k === 'a' ? new THREE.CylinderGeometry(S.r + 0.015, S.r + 0.015, 0.012, 5) : new THREE.CylinderGeometry(S.r + 0.015, S.r + 0.015, 0.012, 14); b.add('plainD', g, S.x, CH.table.h + 0.004, S.z, { tint: 0x0c0a09 }); }
    b.box('wood', { xMin: CH.table.xMin + 0.05, xMax: CH.table.xMax - 0.05, yMin: CH.table.h - 0.012, yMax: CH.table.h + 0.003, zMin: CH.table.zMin + 0.62, zMax: CH.table.zMax - 0.05 }, jit(0x4a3c30, 0.05, r));   // el costat de la tapa amagada (només un ressalt)
    // Fase V: tauler dels carrils (paret est): fusta, carrils daurats, cinc botons de bronze i dues plaques de ferro damunt dos carrils
    { const P = CHAM2.pent; const hs = P.size / 2; const px = P.x - 0.075; const pos = (n) => { const [u, v] = CHAM2.graph.nodes[n]; return [px, P.y + hs - v * P.size + 0.0, P.z + hs * 0 + (u - 0.5) * P.size]; };
      b.box('wood', { xMin: P.x - 0.06, xMax: P.x, yMin: P.y - hs - 0.06, yMax: P.y + hs + 0.06, zMin: P.z - hs - 0.06, zMax: P.z + hs + 0.06 }, jit(0x3a2c22, 0.05, r));
      const via = CHAM2.graph.via; const rail = (A, B, thick, mat, tint) => addLimb(b, mat, A, B, thick, thick, 4, tint);
      for (const [e1, e2] of CHAM2.graph.edges) { const k = e1 < e2 ? `${e1}-${e2}` : `${e2}-${e1}`; const pts = [pos(e1), ...((via[k] || []).map(([u, v]) => [px, P.y + hs - v * P.size, P.z + (u - 0.5) * P.size])), pos(e2)]; for (let q = 0; q < pts.length - 1; q++) rail(pts[q], pts[q + 1], 0.011, 'metal', 0xb8903c); }
      for (const n of Object.keys(CHAM2.graph.nodes).map(Number)) { const [x, y, z] = pos(n); b.add('plainD', new THREE.CylinderGeometry(0.058, 0.058, 0.012, 10).rotateZ(Math.PI / 2), x - 0.002, y, z, { tint: 0x120c08 }); }
      for (const [e1, e2] of CHAM2.graph.blocked) { const a = pos(e1); const c = pos(e2); const m = [a[0] - 0.005, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]; const d = [(c[0] - a[0]) * 0.17, (c[1] - a[1]) * 0.17, (c[2] - a[2]) * 0.17]; addLimb(b, 'plainD', [m[0] - d[0], m[1] - d[1], m[2] - d[2]], [m[0] + d[0], m[1] + d[1], m[2] + d[2]], 0.03, 0.03, 4, 0x4a4540); }
    }
    // Fase W: llinda i terra de la 2a porta secreta, placa de la inscripció i els dos nínxols (marcs de pedra + fons fosc)
    { const E2 = CH.door2; b.box('stone', { xMin: E2.xMin, xMax: E2.xMax, yMin: E2.h, yMax: CH.height, zMin: E2.zMin, zMax: E2.zMax }, stoneT());
      b.box('stoneWorn', { xMin: E2.xMin, xMax: E2.xMax, yMin: 0, yMax: 0.03, zMin: E2.zMin, zMax: I.zMin + 0.02 }, jit(0x5a5c62, 0.06, r));
      const IN = CHAM2.inscr; for (const [dy, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box('plainD', { xMin: IN.x - 0.02, xMax: IN.x, yMin: IN.y + dy * IN.size * 0.46 - 0.012, yMax: IN.y + dy * IN.size * 0.46 + 0.012, zMin: IN.z + dz * IN.size * 0.46 - 0.012, zMax: IN.z + dz * IN.size * 0.46 + 0.012 }, 0x3a3835);   // quatre claus de ferro que subjecten el pergamí
      const nf = (N, east) => { const t = 0.045; const w = N.w / 2; const h = N.h / 2; const bar = (a, c, d, e) => (east ? b.box('stone', { xMin: N.x - 0.05, xMax: N.x, yMin: N.y + c, yMax: N.y + e, zMin: N.z + a, zMax: N.z + d }, jit(0x6a6c74, 0.05, r)) : b.box('stone', { xMin: N.x + a, xMax: N.x + d, yMin: N.y + c, yMax: N.y + e, zMin: N.z, zMax: N.z + 0.05 }, jit(0x6a6c74, 0.05, r)));
        bar(-w - t, h, w + t, h + t); bar(-w - t, -h - t, w + t, -h); bar(-w - t, -h, -w, h); bar(w, -h, w + t, h);
        if (east) b.box('plainD', { xMin: N.x - 0.012, xMax: N.x - 0.004, yMin: N.y - h, yMax: N.y + h, zMin: N.z - w, zMax: N.z + w }, 0x0a0806); else b.box('plainD', { xMin: N.x - w, xMax: N.x + w, yMin: N.y - h, yMax: N.y + h, zMin: N.z + 0.004, zMax: N.z + 0.012 }, 0x0a0806); };
      nf(CHAM2.niche.a, true); nf(CHAM2.niche.b, false); }
    // la pedra solta que "balla" (banda del jardí) i el forat del pany
    const SP = PUZZLE.stone;
    b.box('stone', { xMin: SP.x - 0.28, xMax: SP.x + 0.28, yMin: 0.86, yMax: 1.2, zMin: -11.99, zMax: -11.83 }, jit(0x9a9ca4, 0.04, r));
    b.box('plainD', { xMin: SP.x - 0.04, xMax: SP.x + 0.04, yMin: 1.0, yMax: 1.1, zMin: -11.84, zMax: -11.825 }, 0x1a1816);
    b.box('plainD', { xMin: SP.x - 0.012, xMax: SP.x + 0.012, yMin: 0.93, yMax: 1.0, zMin: -11.84, zMax: -11.825 }, 0x1a1816);
  }

  // ---------------------------------------------------------------- gronxador (bastiment estàtic) — el seient mòbil va a un grup a part
  {
    const S = SWING;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) addLimb(b, 'wood', [S.x + sx * (S.halfW + 0.1), 0, S.z + sz * 0.6 + (sx > 0 && sz < 0 ? 0.08 : 0)], [S.x + sx * S.halfW, S.beamY, S.z], 0.06, 0.05, 5, jit(0x5a4838, 0.1, r));
    b.box('wood', { xMin: S.x - S.halfW - 0.2, xMax: S.x + S.halfW + 0.2, yMin: S.beamY - 0.06, yMax: S.beamY + 0.06, zMin: S.z - 0.06, zMax: S.z + 0.06 }, jit(0x54443a, 0.1, r));
    b.box('wood', { xMin: S.x - S.halfW - 0.1, xMax: S.x + S.halfW + 0.1, yMin: 1.0, yMax: 1.05, zMin: S.z - 0.03, zMax: S.z + 0.03 }, jit(0x4a3c30, 0.1, r));      // travessa de reforç
  }
  b.finish(); root.add(props);

  const swingPivot = makeGroup('GardenSwingPivot'); swingPivot.position.set(SWING.x, SWING.beamY, SWING.z); swingPivot.userData.dynamic = true;
  {
    const sb = new Builder(makeGroup('GardenSwingSeat'), mats, 7330); const q = sb.rnd; const S = SWING;
    for (const sx of [-0.26, 0.26]) sb.box('plain', { xMin: sx - 0.012, xMax: sx + 0.012, yMin: -S.ropeLen, yMax: 0, zMin: -0.012, zMax: 0.012 }, jit(0x6a5a44, 0.06, q));    // cordes
    sb.box('wood', { xMin: -S.seatW / 2, xMax: S.seatW / 2, yMin: -S.ropeLen - 0.04, yMax: -S.ropeLen, zMin: -S.seatD / 2, zMax: S.seatD / 2 }, jit(0x5a4838, 0.08, q));      // seient
    sb.finish(); swingPivot.add(sb.group);
    sb.group.rotation.z = 0.05;                                                 // el seient queda una mica de biaix (una corda més llarga)
  }
  root.add(swingPivot);
  // el tros de mur que baixa (grup dinàmic: s'enfonsa sota el terra), amb dues bandes de ferro
  const doorGroup = makeGroup('GardenSecretDoor', 'GAR-SD'); doorGroup.userData.dynamic = true;
  { const db = new Builder(doorGroup, mats, 7345); const q = db.rnd;
    db.box('stone', { xMin: D.xMin + 0.01, xMax: D.xMax - 0.01, yMin: 0, yMax: D.h, zMin: D.zMin + 0.02, zMax: D.zMax - 0.02 }, jit(0x7d8088, 0.06, q));
    for (const y of [0.5, 1.7]) db.box('plainD', { xMin: D.xMin + 0.014, xMax: D.xMax - 0.014, yMin: y, yMax: y + 0.08, zMin: D.zMin - 0.01, zMax: D.zMax + 0.01 }, 0x4a4540);
    db.finish(); root.add(doorGroup); }
  // galleda (a terra o penjant al pou) + clau dins + corda (escalada)
  const bucketGroup = makeGroup('GardenBucket', 'GAR-BK'); bucketGroup.userData.dynamic = true; const keyGroup = makeGroup('GardenKey', 'GAR-KEY'); keyGroup.userData.dynamic = true;
  { const bb = new Builder(bucketGroup, mats, 7346); const q = bb.rnd;   // Fase W: galleda opaca (doble cara), interior fosc, fons, cèrcols de ferro i vora
    bb.add('plainD', new THREE.CylinderGeometry(0.22, 0.18, 0.34, 8, 1, true), 0, 0.17, 0, { tint: jit(0x6a5440, 0.06, q) });
    bb.add('plainD', new THREE.CylinderGeometry(0.205, 0.168, 0.33, 8, 1, true), 0, 0.175, 0, { tint: 0x1a140e });
    bb.add('plainD', new THREE.CircleGeometry(0.17, 8).rotateX(-Math.PI / 2), 0, 0.045, 0, { tint: 0x0c0906 });
    bb.add('plainD', new THREE.CircleGeometry(0.18, 8).rotateX(-Math.PI / 2), 0, 0.012, 0, { tint: 0x2a2018 });
    for (const [y, rr] of [[0.08, 0.194], [0.26, 0.218]]) bb.add('metal', new THREE.TorusGeometry(rr, 0.013, 4, 8).rotateX(Math.PI / 2), 0, y, 0, { tint: 0x4a4540 });
    bb.add('metal', new THREE.TorusGeometry(0.213, 0.016, 4, 8).rotateX(Math.PI / 2), 0, 0.338, 0, { tint: 0x5a544c });
    bb.add('plainD', new THREE.TorusGeometry(0.2, 0.012, 4, 8, Math.PI), 0, 0.34, 0, { tint: 0x4a4540 });
    bb.finish();
    const kb = new Builder(keyGroup, mats, 7347); kb.box('metal', { xMin: -0.01, xMax: 0.01, yMin: 0.04, yMax: 0.05, zMin: -0.12, zMax: 0.08 }, 0x5f8a6a); kb.add('metal', new THREE.TorusGeometry(0.03, 0.01, 4, 6).rotateX(Math.PI / 2), 0, 0.045, 0.11, { tint: 0x5f8a6a }); kb.finish();
    bucketGroup.add(keyGroup); root.add(bucketGroup); }
  const ropeGroup = makeGroup('GardenRope', 'GAR-RP'); ropeGroup.userData.dynamic = true;
  { const rb = new Builder(ropeGroup, mats, 7348); rb.box('plain', { xMin: -0.012, xMax: 0.012, yMin: 0, yMax: 1, zMin: -0.012, zMax: 0.012 }, 0x6a5a44); rb.finish(); ropeGroup.position.set(WELL.x, PUZZLE.ropeCutY, WELL.z); ropeGroup.scale.y = PUZZLE.ropeTopY - PUZZLE.ropeCutY; root.add(ropeGroup); }

  // Fase V: tauler de les xifres (paret nord): pedra fosca amb xifres rascades en guix pàl·lid i una taca de rovell que tapa la que falta
  { const N = CHAM2.numbers; const Nn = CHAM2.nums; let tex = null;
    if (typeof document !== 'undefined' && document.createElement) {
      try {
        const cv = document.createElement('canvas'); cv.width = 192; cv.height = 72; const g = cv.getContext('2d');
        g.fillStyle = '#23262b'; g.fillRect(0, 0, 192, 72); for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(${40 + (k * 37) % 30},${42 + (k * 17) % 28},${46 + (k * 29) % 26},0.5)`; g.fillRect((k * 53) % 192, (k * 31) % 72, 2 + (k % 3), 1 + (k % 2)); }
        g.strokeStyle = '#0e0f12'; g.lineWidth = 2; g.strokeRect(2, 2, 188, 68);
        N.seq.forEach((n, i) => { const cx = 18 + i * 31.2; if (n === '??') { g.fillStyle = '#5a2c1a'; g.beginPath(); g.ellipse(cx, 36, 17, 21, 0.3, 0, 7); g.fill(); g.fillStyle = '#7a4326'; for (let q = 0; q < 14; q++) g.fillRect(cx - 13 + (q * 7) % 26, 18 + (q * 11) % 36, 3, 2); return; }
          drawDigits(g, n, cx - digitsWidth(n, 4) / 2, 26, 4, 'rgba(214,208,184,0.9)'); });
        g.fillStyle = 'rgba(170,164,140,0.55)'; for (let i = 1; i < 6; i++) g.fillRect(i * 31.2 - 1 + 2, 10, 1, 52);
        tex = new THREE.CanvasTexture(cv); if (THREE.NearestFilter) { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; }
      } catch (e) { tex = null; }
    }
    const nm = new THREE.MeshLambertMaterial(tex ? { map: tex } : { color: 0x2a2d32 }); disposables.push(nm); if (tex) disposables.push(tex);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(Nn.w, Nn.h), nm); plane.position.set(Nn.x, Nn.y, Nn.z + 0.012); plane.name = 'Chamber-numbers'; root.add(plane);
  }
  // Fase V: les dues peces de la taula (bronze pentagonal i disc de ferro), el diari amagat que s'enlaira i la lluïssor del tauler
  const pieceA = makeGroup('ChamberPieceA', 'GAR-PA'); const pieceB = makeGroup('ChamberPieceB', 'GAR-PB'); const diaryG = makeGroup('ChamberDiary', 'GAR-DY');
  for (const g of [pieceA, pieceB, diaryG]) { g.userData.dynamic = true; g.visible = false; }
  { const th = CH.table.h; const SA = CHAM2.slots.a; const SB = CHAM2.slots.b;
    const ba = new Builder(pieceA, mats, 7350); ba.add('metal', new THREE.CylinderGeometry(SA.r, SA.r, 0.014, 5), 0, 0, 0, { tint: 0xa8743c }); ba.finish(); pieceA.position.set(SA.x, th + 0.008, SA.z);
    const bb = new Builder(pieceB, mats, 7351); bb.add('metal', new THREE.CylinderGeometry(SB.r, SB.r, 0.014, 14), 0, 0, 0, { tint: 0x5a5e66 }); bb.finish(); pieceB.position.set(SB.x, th + 0.008, SB.z);
    const db = new Builder(diaryG, mats, 7352); db.box('plain', { xMin: -0.17, xMax: 0.17, yMin: 0, yMax: 0.05, zMin: -0.12, zMax: 0.12 }, 0x6a3a30); db.box('plain', { xMin: -0.15, xMax: 0.15, yMin: 0.05, yMax: 0.065, zMin: -0.1, zMax: 0.1 }, 0xcbbf9c); db.finish();
    diaryG.position.set((CH.table.xMin + CH.table.xMax) / 2, th - 0.2, CH.table.zMax - 0.15);
    root.add(pieceA); root.add(pieceB); root.add(diaryG);
  }
  // Fase W: els quatre discs numerats del tauler (dinàmics), la inscripció, els nínxols amb tapa i peça, la 2a porta i el camí del bosc amb la foguera
  const P2 = CHAM2.pent; const G2 = CHAM2.graph; const nodeW = (n) => { const [u, v] = G2.nodes[n]; return [P2.x - 0.075 - 0.02, P2.y + P2.size / 2 - v * P2.size, P2.z + (u - 0.5) * P2.size]; };
  const mkTex = (w, h, draw) => { if (typeof document === 'undefined' || !document.createElement) return null; try { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g); const t = new THREE.CanvasTexture(cv); if (THREE.NearestFilter) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; } disposables.push(t); return t; } catch (e) { return null; } };
  const discGs = [];
  for (let i = 1; i <= 4; i++) {
    const g = makeGroup(`ChamberDisc${i}`, `GAR-D${i}`); g.userData.dynamic = true;
    const cb = new Builder(g, mats, 7360 + i); cb.add('metal', new THREE.CylinderGeometry(0.062, 0.062, 0.028, 12).rotateZ(Math.PI / 2), 0, 0, 0, { tint: 0xa8743c }); cb.add('metal', new THREE.TorusGeometry(0.05, 0.006, 4, 12).rotateY(Math.PI / 2), -0.014, 0, 0, { tint: 0x7a4e26 }); cb.finish();
    const tx = mkTex(16, 16, (c) => { drawDigits(c, String(i), 6, 5, 2, '#24170b'); });
    const dm = new THREE.MeshBasicMaterial(tx ? { map: tx, transparent: true } : { color: 0x24170b }); disposables.push(dm);
    const dp = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09).rotateY(-Math.PI / 2), dm); dp.position.set(-0.0145, 0, 0); dp.userData.dynamic = true; dp.name = `Chamber-disc-digit-${i}`; g.add(dp);
    const [x, y, z] = nodeW(G2.start[i - 1]); g.position.set(x, y, z); root.add(g); discGs.push(g);
  }
  { const IN = CHAM2.inscr; const gt = mkTex(128, 128, (c) => { drawInscription(c, G2, 128); });   // Fase W: dibuix antic a mà (pergamí clavat a la paret est)
    const gm = new THREE.MeshLambertMaterial(gt ? { map: gt } : { color: 0xb9a47a }); disposables.push(gm);
    const ip = new THREE.Mesh(new THREE.PlaneGeometry(IN.size, IN.size).rotateY(-Math.PI / 2), gm); ip.position.set(IN.x - 0.006, IN.y, IN.z); ip.name = 'Chamber-inscription'; root.add(ip); }
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.85, fog: false }); disposables.push(ringMat); const rings = {};
  for (const n of Object.keys(G2.nodes).map(Number)) { const rg = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.007, 4, 16).rotateY(Math.PI / 2), ringMat); const [x, y, z] = nodeW(n); rg.position.set(x - 0.014, y, z); rg.visible = false; rg.userData.dynamic = true; rg.name = `Chamber-ring-${n}`; root.add(rg); rings[n] = rg; }
  const discCur = [null, null, null, null]; let lastT = 0;
  const nicheCover = []; const nichePiece = [];
  for (const k of ['a', 'b']) {
    const N = CHAM2.niche[k]; const east = k === 'a'; const cg = makeGroup(`ChamberNicheCover${k}`, `GAR-NC${k}`); const pg = makeGroup(`ChamberNichePiece${k}`, `GAR-NP${k}`); cg.userData.dynamic = true; pg.userData.dynamic = true;
    const cb = new Builder(cg, mats, 7370 + (east ? 0 : 1)); const w = N.w / 2; const h = N.h / 2;
    if (east) cb.box('stone', { xMin: -0.045, xMax: 0, yMin: -h, yMax: h, zMin: -w, zMax: w }, 0x7d8088); else cb.box('stone', { xMin: -w, xMax: w, yMin: -h, yMax: h, zMin: 0, zMax: 0.045 }, 0x7d8088);
    cb.finish(); cg.position.set(N.x, N.y, N.z); const pb = new Builder(pg, mats, 7372 + (east ? 0 : 1)); const SA = CHAM2.slots[k];
    pb.add('metal', new THREE.CylinderGeometry(SA.r, SA.r, 0.016, east ? 5 : 14).rotateZ(east ? Math.PI / 2 : 0).rotateX(east ? 0 : Math.PI / 2), 0, -0.02, 0, { tint: east ? 0xa8743c : 0x5a5e66 }); pb.finish();
    pg.position.set(east ? N.x - 0.02 : N.x, N.y, east ? N.z : N.z + 0.02); cg.visible = true; pg.visible = false; root.add(cg); root.add(pg); nicheCover.push(cg); nichePiece.push(pg); }
  const door2Group = makeGroup('GardenSecretDoor2', 'GAR-SD2'); door2Group.userData.dynamic = true;
  { const E2 = CH.door2; const db = new Builder(door2Group, mats, 7380); const q = db.rnd;
    db.box('stone', { xMin: E2.xMin + 0.01, xMax: E2.xMax - 0.01, yMin: 0, yMax: E2.h, zMin: E2.zMin + 0.02, zMax: E2.zMax - 0.02 }, jit(0x7d8088, 0.06, q));
    for (const y of [0.5, 1.7]) db.box('plainD', { xMin: E2.xMin + 0.014, xMax: E2.xMax - 0.014, yMin: y, yMax: y + 0.08, zMin: E2.zMin - 0.01, zMax: E2.zMax + 0.01 }, 0x4a4540);
    db.finish(); root.add(door2Group); }
  // el camí del bosc: sendera de terra, avets als dos costats (sobre els troncs de col·lisió) i la clariana amb la foguera
  const FP = FOREST_PATH; const FC = FP.clearing; const FF = FP.fire;
  { const forest = makeGroup('GardenForestPath', 'GAR-FP'); const fb = new Builder(forest, mats, 7390); const fr = fb.rnd;
    // Fase W (retoc): terra estable i sense solapaments: UNA malla de quadrícula (sense cap triangle superposat) amb la mateixa textura de terra que el cementiri i el jardí (mats.soil, color per vèrtex):
    // sendera i clariana de terra, i herba fosca sota els avets. Cobreix tota la zona (no queden forats).
    { const x0 = -62; const x1 = -0.5; const z0 = -93; const z1 = -17.2; const cell = 0.75;   // Fase Z: terra del bosc a tot el tancat (polígon irregular, vegeu inEnclosure)
       const nx = Math.round((x1 - x0) / cell); const nz = Math.round((z1 - z0) / cell); const pos = []; const uv = []; const col = []; const idx = [];
      const DIRT = [0.84, 0.74, 0.6]; const GRASS = [0.36, 0.5, 0.28];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * cell; const z = z0 + j * cell; const dp = Math.min(distToPath(x, z), Math.hypot(x - FC.x, z - FC.z) - FC.r * 0.72); const t = Math.max(0, Math.min(1, (dp - FP.halfW) / 1.3)); const gs = t * t * (3 - 2 * t); const f = 0.82 + 0.18 * Math.abs(Math.sin(x * 12.9898 + z * 78.233)); const edge = inEnclosure(x, z, 2) ? 1 : inEnclosure(x, z, 0) ? 0.85 : 0.7;
        pos.push(x, 0.035, z); uv.push(x / 2, z / 2); col.push(...DIRT.map((d, q) => (d * (1 - gs) + GRASS[q] * gs) * f * edge)); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const cxq = x0 + (i + 0.5) * cell; const czq = z0 + (j + 0.5) * cell; if (!inEnclosure(cxq, czq, -2.2) || (cxq > -4.5 && czq > -22)) continue;   // només dins el tancat (i mai sota l'església)
        const a2 = j * (nx + 1) + i; idx.push(a2, a2 + nx + 1, a2 + 1, a2 + 1, a2 + nx + 1, a2 + nx + 2); }
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); fg.setIndex(idx);
      const fmat = new THREE.MeshLambertMaterial({ map: mats.soil.map, vertexColors: true, emissive: 0x2e2a1e, emissiveMap: mats.soil.map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); disposables.push(fmat);   // Fase W: base lluminosa (llum de lluna) perquè el camí no quedi negre
      const fm = new THREE.Mesh(fg, fmat); fm.name = 'Forest-floor'; fm.receiveShadow = true; forest.add(fm);
      // Fase Z: terra EXTERIOR — tot el que hi ha fora del poble (i es veu entre els arbres del bosc o per sobre del tancat) té el color i la textura del bosc, no el terra blau de base.
      // Anell pla (200×200 + marge) amb un forat rectangular que cobreix el poble, el cementiri i el jardí; una mica per sobre del terra base (y 0,012) i per sota del terra del bosc (0,035).
      { const sh = new THREE.Shape(); const H = 130; sh.moveTo(-H, -H); sh.lineTo(H, -H); sh.lineTo(H, H); sh.lineTo(-H, H); sh.lineTo(-H, -H);
        for (const poly of GROUND_OUTER_HOLES) { const hp = new THREE.Path(); poly.forEach(([hx, hz], q) => { if (q === 0) hp.moveTo(hx, -hz); else hp.lineTo(hx, -hz); }); hp.closePath(); sh.holes.push(hp); }
        const og = new THREE.ShapeGeometry(sh); og.rotateX(-Math.PI / 2); const op = og.attributes.position; const ouv = []; const ocol = [];
        for (let k = 0; k < op.count; k++) { op.setY(k, 0.012); ouv.push(op.getX(k) / 2, op.getZ(k) / 2); ocol.push(0.3, 0.42, 0.24); }
        og.setAttribute('uv', new THREE.Float32BufferAttribute(ouv, 2)); og.setAttribute('color', new THREE.Float32BufferAttribute(ocol, 3)); disposables.push(og);
        const omat = fmat.clone(); omat.polygonOffset = false; omat.receiveShadow = false; disposables.push(omat);   // Z2: material propi, empès cap enrere perquè mai tapi el terra del bosc
        const om = new THREE.Mesh(og, omat); om.name = 'Forest-outer-ground'; om.receiveShadow = false; forest.add(om); } }
    for (const [x, z] of pathBushes()) { const R2 = 0.42 + fr() * 0.3; const g1 = [0x5a7a48, 0x4e6e3e, 0x66804c, 0x587040][Math.floor(fr() * 4)];   // Fase Z3: arbust baix trepitjable (sense col·lisió) entre dos avets
      fb.add('pine', new THREE.SphereGeometry(R2, 6, 5), x, R2 * 0.55, z, { tint: jit(g1, 0.12, fr), sy: 0.7 }); fb.add('pine', new THREE.SphereGeometry(R2 * 0.7, 6, 5), x + (fr() - 0.5) * 0.5, R2 * 0.42, z + (fr() - 0.5) * 0.5, { tint: jit(g1, 0.12, fr), sy: 0.75 });
      for (let c = 0; c < 2; c++) fb.add('grass', new THREE.PlaneGeometry(0.7, 0.55), x + (fr() - 0.5) * 0.6, 0.28, z + (fr() - 0.5) * 0.6, { tint: jit(g1, 0.1, fr), rotY: c * Math.PI / 2 + fr() * 1.5 }); }
    for (const [x, z] of pathPoles()) { const h = 5.2 + fr() * 3.2; const t = (c) => jit(c, 0.16, fr);
      fb.add('bark', new THREE.CylinderGeometry(0.22, 0.32, h * 0.55, 6), x, h * 0.275, z, { tint: t(0x6a5a50) });
      for (let c = 0; c < 4; c++) { const f = c / 3; fb.add('pine', new THREE.ConeGeometry((1.8 - f * 1.2) * (h / 8.5), h * 0.34 * (1 - f * 0.25), 7), x + (fr() - 0.5) * 0.15, h * 0.3 + f * h * 0.5, z + (fr() - 0.5) * 0.15, { tint: t(0x6a7a72), rotY: fr() * 6 }); } }
    // Fase W (retoc): bosc més ric al voltant del camí ample — una segona filera d'avets més enllà dels troncs (el fons deixa de ser buit), arbustos, falgueres, herba alta i algunes pedres
    { const pine2 = (x, z) => { const h = 6 + fr() * 4; const t = (c) => jit(c, 0.16, fr); fb.add('bark', new THREE.CylinderGeometry(0.22, 0.32, h * 0.55, 5), x, h * 0.275, z, { tint: t(0x6a5a50) });
        for (let c = 0; c < 3; c++) { const f = c / 2; fb.add('pine', new THREE.ConeGeometry((1.8 - f * 1.2) * (h / 8.5), h * 0.4 * (1 - f * 0.25), 6), x + (fr() - 0.5) * 0.15, h * 0.3 + f * h * 0.5, z + (fr() - 0.5) * 0.15, { tint: t(0x6a7a72), rotY: fr() * 6 }); } };
      const GRN = [0x5a7a48, 0x4e6e3e, 0x66804c, 0x587040]; const gp = (a) => a[Math.floor(fr() * a.length)];
      for (const [x, z] of forestTrees()) pine2(x, z);   // Fase Z: el bosc interior (laterals, clariana i fins a la renglera): arbres escampats amb col·lisió de tronc (GAR-FT-i) i espais entre mig
      for (const q of pathSamples(1.1)) for (const sd of [-1, 1]) { const u = FP.halfW + 0.2 + fr() * (FP.wallOff - FP.halfW + 1.8); const x = q.x + q.nx * sd * u; const z = q.z + q.nz * sd * u; const k = fr();
        if (k < 0.34) { for (let c = 0; c < 2; c++) fb.add('grass', new THREE.PlaneGeometry(0.8, 0.72), x, 0.36, z, { tint: jit(gp(GRN), 0.1, fr), rotY: c * Math.PI / 2 + fr() * 1.5 }); }
        else if (k < 0.5) { const s2 = 0.9 + fr() * 0.5; for (let c = 0; c < 3; c++) fb.add('leaves', new THREE.PlaneGeometry(s2, s2 * 0.8), x, s2 * 0.4, z, { tint: jit(0x3e5e34, 0.12, fr), rotY: c * Math.PI / 3 + fr() * 0.6 }); }
        else if (k < 0.58 && distToPath(x, z) > FP.halfW + 0.5) { const R2 = 0.4 + fr() * 0.35; fb.add('pine', new THREE.SphereGeometry(R2, 6, 5), x, R2 * 0.6, z, { tint: jit(gp(GRN), 0.12, fr), sy: 0.75 }); fb.add('pine', new THREE.SphereGeometry(R2 * 0.7, 6, 5), x + (fr() - 0.5) * 0.5, R2 * 0.45, z + (fr() - 0.5) * 0.5, { tint: jit(gp(GRN), 0.12, fr), sy: 0.8 }); }
        else if (k < 0.62) fb.add('stone', new THREE.DodecahedronGeometry(0.2 + fr() * 0.18, 0), x, 0.1, z, { tint: jit(0x70747c, 0.1, fr), sy: 0.65, rotY: fr() * 6 }); }
      for (let k = 0; k < 40; k++) { const a = fr() * Math.PI * 2; const R = 1 + fr() * (FC.r + 2); const x = FC.x + Math.cos(a) * R; const z = FC.z + Math.sin(a) * R; if (Math.hypot(x - FF.x, z - FF.z) < 1.3 || (R < FC.r - 0.6 && fr() < 0.55)) continue; fb.add('grass', new THREE.PlaneGeometry(0.7, 0.63), x, 0.32, z, { tint: jit(gp(GRN), 0.1, fr), rotY: fr() * 3 }); } }
    // Fase Y: el tancat — mur contigu d'avets alts (el tronc i tres cons, 6 cares) que envolta el bosc; el seu collider (GAR-ENC-i) no deixa passar. Més enllà no hi ha terra de bosc.
    for (const [x, z] of enclosurePoles()) { const h = 8 + fr() * 3.5; const t = (c) => jit(c, 0.16, fr); const nearCh = z > -19.5 && x > -23.5 && x < -11.5;   // Fase Z: els dos arbres vora la cambra no li entren a dins amb la copa
      fb.add('bark', new THREE.CylinderGeometry(0.24, 0.34, h * 0.5, 5), x, h * 0.25, z, { tint: t(0x5a4c44) });
      for (let c = 0; c < 3; c++) { const f = c / 2; fb.add('pine', new THREE.ConeGeometry((2.1 - f * 1.2) * (h / 9) * (nearCh ? 0.3 : 1), h * 0.4 * (1 - f * 0.2), 6), x + (fr() - 0.5) * 0.2, h * 0.28 + f * h * 0.42, z + (fr() - 0.5) * 0.2, { tint: t(0x5e6e66), rotY: fr() * 6 }); } }
    // Fase Y: el niu de l'ou d'estruç (easter egg): un petit cercle de terra nua amb pedres, herba seca i l'ou gros, clar.
    { const E = EASTER_EGG; fb.add('earth', new THREE.CircleGeometry(0.9, 10).rotateX(-Math.PI / 2), E.x, 0.045, E.z, { tint: 0x8a7a5e });
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + fr() * 0.4; fb.add('stone', new THREE.DodecahedronGeometry(0.1 + fr() * 0.07, 0), E.x + Math.cos(a) * 0.62, 0.06, E.z + Math.sin(a) * 0.62, { tint: jit(0x70747c, 0.1, fr), sy: 0.7 }); }
      for (let k = 0; k < 6; k++) { const a = fr() * Math.PI * 2; fb.add('grass', new THREE.PlaneGeometry(0.4, 0.3), E.x + Math.cos(a) * 0.35, 0.15, E.z + Math.sin(a) * 0.35, { tint: 0x8a7e52, rotY: fr() * 3 }); }
      fb.add('plain', new THREE.SphereGeometry(0.2, 10, 8), E.x, 0.27, E.z, { tint: 0xeee4c8, sy: 1.3 }); }
    for (const t of pathTorches()) { fb.add('bark', new THREE.CylinderGeometry(0.045, 0.06, 1.7, 6), t.x, 0.85, t.z, { tint: 0x5a4838 }); fb.add('plainD', new THREE.CylinderGeometry(0.13, 0.07, 0.16, 7), t.x, 1.75, t.z, { tint: 0x3a3835 }); fb.add('plainD', new THREE.CylinderGeometry(0.1, 0.1, 0.03, 7), t.x, 1.83, t.z, { tint: 0x1a110c }); }   // Fase W: torxes del camí
    // foguera: anell de pedres, troncs creuats i brases (les flames són dinàmiques)
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; fb.add('stone', new THREE.BoxGeometry(0.22, 0.16, 0.18), FF.x + Math.cos(a) * 0.62, 0.08, FF.z + Math.sin(a) * 0.62, { tint: jit(0x7a7d86, 0.1, fr), rotY: a }); }
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI + 0.4; addLimb(fb, 'bark', [FF.x - Math.cos(a) * 0.5, 0.1, FF.z - Math.sin(a) * 0.5], [FF.x + Math.cos(a) * 0.5, 0.3, FF.z + Math.sin(a) * 0.5], 0.065, 0.06, 5, jit(0x4a3a2c, 0.1, fr)); }
    fb.add('plainD', new THREE.CircleGeometry(0.5, 10).rotateX(-Math.PI / 2), FF.x, 0.07, FF.z, { tint: 0x1a110c });
    fb.finish(); root.add(forest); }
  const glowTex = mkTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,170,80,0.85)'); gr.addColorStop(0.35, 'rgba(255,120,40,0.4)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  const glowMat = new THREE.MeshBasicMaterial(glowTex ? { map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false } : { color: 0x5a3010, transparent: true, opacity: 0.4, depthWrite: false, fog: false }); disposables.push(glowMat);
  const torchFlames = []; const torchFlameMat = new THREE.MeshBasicMaterial({ color: 0xffa030, fog: false }); disposables.push(torchFlameMat);
  for (const t of pathTorches()) { const fg2 = makeGroup('TorchFlame'); fg2.userData.dynamic = true; fg2.position.set(t.x, 1.83, t.z); const fl = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 5), torchFlameMat); fl.position.y = 0.2; fl.userData.dynamic = true; fg2.add(fl); root.add(fg2); torchFlames.push(fg2);
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.5).rotateX(-Math.PI / 2), glowMat); gp.position.set(t.x, 0.09, t.z); gp.name = 'Torch-glow'; gp.renderOrder = 2; root.add(gp);
  }
  const flameMats = [new THREE.MeshBasicMaterial({ color: 0xff7a1c, fog: false }), new THREE.MeshBasicMaterial({ color: 0xffd060, fog: false })]; disposables.push(...flameMats);
  const flameG = makeGroup('CampfireFlames'); flameG.userData.dynamic = true; flameG.visible = false; flameG.position.set(FF.x, 0.18, FF.z);
  // Fase X: foc més real. Llengües de flama = plànols creuats amb una textura de flama (degradat blanc-groc → taronja → vermell transparent) i
  // barreja additiva; cada llengua té el seu ritme i es balanceja. A sobre, guspires que pugen i s'apaguen, i una brasa que il·lumina el terra.
  // Cap llum nova: tot són malles (la PointLight de la foguera és la mateixa de sempre). Sense textura (proves a Node) es manté el con de sempre.
  const flameTex = mkTex(64, 128, (c) => {
    const g = c.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, 'rgba(255,236,160,1)'); g.addColorStop(0.3, 'rgba(255,150,40,0.95)'); g.addColorStop(0.7, 'rgba(220,70,15,0.6)'); g.addColorStop(1, 'rgba(150,30,10,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(32, 0); c.bezierCurveTo(44, 40, 62, 70, 50, 105); c.quadraticCurveTo(32, 132, 14, 105); c.bezierCurveTo(2, 70, 20, 40, 32, 0); c.fill();
    const r = c.createRadialGradient(32, 100, 2, 32, 100, 28); r.addColorStop(0, 'rgba(255,250,210,0.9)'); r.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = r; c.fillRect(0, 40, 64, 88);
  });
  const tongues = []; const embers = [];
  if (flameTex) {
    const tm = new THREE.MeshBasicMaterial({ map: flameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); disposables.push(tm);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + 0.3; const rr = k === 0 ? 0 : 0.16 + (k % 2) * 0.06; const h = k === 0 ? 1.15 : 0.6 + ((k * 37) % 5) * 0.09; const w = k === 0 ? 0.6 : 0.36 + ((k * 13) % 4) * 0.04;
      const tg = makeGroup('Campfire-tongue'); tg.userData.dynamic = true; tg.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); tg.rotation.y = a;
      for (let q = 0; q < 2; q++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), tm); pl.rotation.y = q * Math.PI / 2; pl.userData.dynamic = true; pl.name = 'Campfire-flame'; tg.add(pl); }
      flameG.add(tg); tongues.push({ g: tg, ph: k * 1.7, f1: 7 + k * 1.3, f2: 4.1 + k * 0.9, base: 1, a });
    }
    const em = new THREE.MeshBasicMaterial({ color: 0xffb050, fog: false }); disposables.push(em);
    for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.028), em); m.userData.dynamic = true; m.name = 'Campfire-ember'; flameG.add(m); embers.push({ m, ph: (k * 0.6180339) % 1, sp: 0.22 + ((k * 7) % 5) * 0.05, ox: Math.cos(k * 2.4) * 0.2, oz: Math.sin(k * 2.4) * 0.2, dr: 0.25 + (k % 3) * 0.12 }); }
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2), glowMat); bed.position.y = -0.06; bed.name = 'Campfire-glow'; bed.renderOrder = 2; flameG.add(bed);
  } else {
    for (const [m, rr, hh, ox, oz] of [[0, 0.3, 0.95, 0, 0], [0, 0.2, 0.7, 0.2, 0.1], [0, 0.18, 0.62, -0.18, -0.12], [1, 0.16, 0.55, 0, 0.02]]) { const fm = new THREE.Mesh(new THREE.ConeGeometry(rr, hh, 6), flameMats[m]); fm.position.set(ox, hh / 2, oz); fm.userData.dynamic = true; fm.name = 'Campfire-flame'; flameG.add(fm); }
  }
  root.add(flameG);
  const fireLight = new THREE.PointLight(0xff8a3c, 0, FP.lightRange, 1.6); fireLight.position.set(FF.x, 1.0, FF.z); fireLight.name = 'Campfire-light'; root.add(fireLight);   // sempre present (intensitat 0 fins que s'obre la porta): així el shader no es recompila
  const candleMat = new THREE.MeshBasicMaterial({ color: 0xffc070 }); disposables.push(candleMat);
  { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), candleMat); fl.scale.set(1, 1.6, 1); fl.position.set(CH.table.xMax - 0.25, CH.table.h + 0.2, CH.table.zMin + 0.3); fl.name = 'Chamber-flame'; root.add(fl); }

  root.updateMatrixWorld(true);
  root.traverse((o) => { o.matrixAutoUpdate = !!o.userData.dynamic; });
  parent.add(root);

  // =============================================================== SALA FINAL (clavegueres): cadira, monjo, escala, forat al sostre
  const room = makeGroup('FinaleRoom', 'FIN');
  const chair = makeGroup('FinaleChair'); const monk = makeGroup('FinaleMonk'); const ladder = makeGroup('FinaleLadder');
  {
    const F = FINALE; const fy = F.floorY; const cx = F.chair.x; const cz = F.chair.z;
    const cb = new Builder(chair, mats, 7401); const q = cb.rnd; const wood = () => jit(0x4a3a2c, 0.1, q);
    cb.box('wood', { xMin: cx - 0.25, xMax: cx + 0.25, yMin: fy + 0.44, yMax: fy + 0.49, zMin: cz - 0.25, zMax: cz + 0.25 }, wood());                   // seient
    for (const [dx, dz] of [[-0.22, -0.22], [-0.22, 0.22], [0.22, -0.22], [0.22, 0.22]]) cb.box('wood', { xMin: cx + dx - 0.025, xMax: cx + dx + 0.025, yMin: fy, yMax: fy + 0.44, zMin: cz + dz - 0.025, zMax: cz + dz + 0.025 }, wood());   // potes
    for (const dz of [-0.22, 0.22]) cb.box('wood', { xMin: cx + 0.2, xMax: cx + 0.25, yMin: fy + 0.49, yMax: fy + 1.0, zMin: cz + dz - 0.03, zMax: cz + dz + 0.03 }, wood());   // muntants del respatller (a la banda est: el jugador la veu per darrere)
    for (const y of [0.74, 0.94]) cb.box('wood', { xMin: cx + 0.2, xMax: cx + 0.25, yMin: fy + y, yMax: fy + y + 0.05, zMin: cz - 0.25, zMax: cz + 0.25 }, wood());     // travessers
    for (const dz of [-0.11, 0, 0.11]) cb.box('wood', { xMin: cx + 0.21, xMax: cx + 0.24, yMin: fy + 0.55, yMax: fy + 0.74, zMin: cz + dz - 0.012, zMax: cz + dz + 0.012 }, wood());   // barrots
    cb.finish();
    // Fase W (retoc): monjo més orgànic — túnica de tors cònic lleugerament inclinat cap endavant, espatlles arrodonides, caputxa recollida, mànigues amples, plecs a l'esquena i cordó a la cintura. Mateixa posició, orientació i seient (esquena cap a la banda est, mirant a l'oest).
    const mb = new Builder(monk, mats, 7402); const m = mb.rnd; const cloth = (k = 0.07) => jit(0x1c1813, k, m); const mx = cx - 0.02; const sy = fy + 0.49; const skin = () => jit(0x8f806f, 0.04, m);
    const cyl = (r0, r1, h, seg, lean = 0) => new THREE.CylinderGeometry(r0, r1, h, seg).rotateZ(lean);                                              // lean > 0: la part alta s'inclina cap a l'oest (endavant)
    mb.add('plain', cyl(0.25, 0.3, 0.2, 10), mx - 0.02, sy + 0.1, cz, { tint: cloth(), sx: 0.8, sz: 1.0 });                                          // faldilla de la túnica sobre el seient
    mb.add('plain', cyl(0.215, 0.27, 0.3, 10, 0.05), mx, sy + 0.32, cz, { tint: cloth(), sx: 0.78, sz: 1.12 });                                       // maluc i cintura
    mb.add('plain', cyl(0.18, 0.22, 0.3, 10, 0.1), mx - 0.02, sy + 0.58, cz, { tint: cloth(), sx: 0.76, sz: 1.2 });                                   // esquena
    mb.add('plain', new THREE.SphereGeometry(0.2, 9, 6), mx - 0.025, sy + 0.73, cz, { tint: cloth(), sx: 0.72, sy: 0.5, sz: 1.3 });                    // coll de les espatlles (ioga)
    for (const sd of [-1, 1]) {
      mb.add('plain', new THREE.SphereGeometry(0.1, 8, 6), mx - 0.02, sy + 0.7, cz + sd * 0.235, { tint: cloth(), sx: 0.95, sy: 0.85, sz: 0.95 });                  // cap de l'espatlla
      addLimb(mb, 'plain', [mx - 0.03, sy + 0.68, cz + sd * 0.24], [mx - 0.14, sy + 0.34, cz + sd * 0.3], 0.085, 0.1, 7, cloth());                                // màniga: braç
      addLimb(mb, 'plain', [mx - 0.14, sy + 0.34, cz + sd * 0.3], [mx - 0.3, sy + 0.22, cz + sd * 0.19], 0.1, 0.075, 7, cloth());                                 // màniga: avantbraç cap al pit
      mb.add('plain', new THREE.SphereGeometry(0.045, 6, 5), mx - 0.33, sy + 0.2, cz + sd * 0.15, { tint: skin() });                                                // mà
    }
    mb.add('plain', new THREE.TorusGeometry(0.205, 0.016, 5, 12).rotateX(Math.PI / 2), mx + 0.005, sy + 0.4, cz, { tint: 0x3a3022, sx: 0.82, sz: 1.14 });   // cordó a la cintura
    mb.add('plain', cyl(0.012, 0.02, 0.3, 4), mx + 0.17, sy + 0.2, cz + 0.1, { tint: 0x3a3022 });                                                     // cap del cordó que penja
    for (const dz of [-0.14, 0, 0.14]) mb.add('plain', cyl(0.035, 0.06, 0.42, 5), mx + 0.14, sy + 0.24, cz + dz, { tint: cloth(0.1) });             // plecs de la túnica a l'esquena
    mb.add('plain', new THREE.CylinderGeometry(0.05, 0.062, 0.1, 7), mx - 0.035, sy + 0.8, cz, { tint: skin() });                                      // coll
    mb.add('plain', new THREE.SphereGeometry(0.11, 9, 7), mx - 0.05, sy + 0.9, cz, { tint: skin(), sx: 0.95, sy: 1.04, sz: 0.92 });                      // crani (lleugerament baixat endavant)
    mb.add('plain', new THREE.SphereGeometry(0.117, 9, 4, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.2), mx - 0.05, sy + 0.9, cz, { tint: jit(0x2a2622, 0.06, m), sx: 0.95, sz: 0.92 });   // franja de cabells (tonsura)
    mb.add('plain', new THREE.SphereGeometry(0.17, 8, 6), mx + 0.03, sy + 0.77, cz, { tint: cloth(0.05), sx: 0.7, sy: 0.55, sz: 1.2 });                 // caputxa recollida al clatell i a les espatlles
    mb.add('plain', new THREE.ConeGeometry(0.15, 0.3, 7).rotateX(Math.PI), mx + 0.1, sy + 0.55, cz, { tint: cloth(0.05), sx: 0.55, sz: 1.2 });          // pic de la caputxa que cau per l'esquena
    mb.finish();
    const lb = new Builder(ladder, mats, 7403); const l = lb.rnd; const L = F.ladder; const iron = () => jit(0x4a4540, 0.08, l);
    for (const dz of [-L.halfW, L.halfW]) lb.box('plainD', { xMin: L.x - 0.03, xMax: L.x + 0.03, yMin: L.bottomY, yMax: L.topY, zMin: L.z + dz - 0.025, zMax: L.z + dz + 0.025 }, iron());
    for (let y = L.bottomY + 0.25; y < L.topY; y += L.rung) lb.box('plainD', { xMin: L.x - 0.02, xMax: L.x + 0.04, yMin: y, yMax: y + 0.03, zMin: L.z - L.halfW, zMax: L.z + L.halfW }, jit(0x5a4a3e, 0.08, l));
    for (const y of [L.bottomY + 0.5, L.bottomY + 1.7, L.topY - 0.3]) for (const dz of [-L.halfW, L.halfW]) lb.box('plainD', { xMin: L.x - 0.1, xMax: L.x - 0.03, yMin: y, yMax: y + 0.05, zMin: L.z + dz - 0.03, zMax: L.z + dz + 0.03 }, iron());   // fixacions a la paret
    lb.finish();
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x020203 }); const boxMat = new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.BackSide }); disposables.push(holeMat, boxMat);
    const H0 = F.hole; const hw = H0.xMax - H0.xMin; const hd = H0.zMax - H0.zMin;
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(hw, hd).rotateX(Math.PI / 2), holeMat); quad.position.set((H0.xMin + H0.xMax) / 2, F.ceilY - 0.012, (H0.zMin + H0.zMax) / 2); quad.name = 'Finale-hole'; ladder.add(quad);   // forat fosc al sostre (cara cap avall)
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(hw, 1.3, hd), boxMat); shaft.position.set((H0.xMin + H0.xMax) / 2, F.ceilY + 0.65, (H0.zMin + H0.zMax) / 2); shaft.name = 'Finale-shaft'; ladder.add(shaft);
  }
  const fillLight = new THREE.PointLight(FINALE_LIGHT.color, 0, FINALE_LIGHT.distance, FINALE_LIGHT.decay); fillLight.position.set(FINALE_LIGHT.x, FINALE_LIGHT.y, FINALE_LIGHT.z); fillLight.name = 'Finale-fill';   // sempre a la sala (intensitat 0): així el shader no es recompila a mig joc
  {   // Fase V: bassal d'aigua a la base de l'escala, a la zona on es recolza (sempre visible: és part del terra de la sala)
    const pm = new THREE.MeshStandardMaterial({ color: 0x0c1418, roughness: 0.08, metalness: 0.0, transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); disposables.push(pm);
    const pud = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), pm); pud.scale.set(0.8, 1, 1.15); pud.position.set(FINALE.ladder.x + 0.45, FINALE.floorY + 0.012, FINALE.ladder.z + 0.05); pud.name = 'Finale-puddle'; room.add(pud);
    const pud2 = new THREE.Mesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), pm); pud2.scale.set(0.35, 1, 0.3); pud2.position.set(FINALE.ladder.x + 1.25, FINALE.floorY + 0.012, FINALE.ladder.z + 0.7); pud2.name = 'Finale-puddle-2'; room.add(pud2);
  }
  room.add(chair); room.add(monk); room.add(ladder); room.add(fillLight); parent.add(room);
  const puzzleView = { door: -1, bucketY: -99, ground: null, key: null, door2: -1 };
  const setPuzzle = (v) => {   // Fase U: porta que baixa, galleda (a terra / penjant), corda estirada i clau dins la galleda
    if (!v) v = { bucketOnGround: true, bucketY: null, keyInBucket: false, door: 0 };
    const hang = v.bucketY !== null && v.bucketY !== undefined; const top = hang ? v.bucketY + 0.34 : PUZZLE.ropeCutY;
    if (puzzleView.door !== v.door) { doorGroup.position.y = -D.sink * v.door; puzzleView.door = v.door; }
    bucketGroup.visible = hang || !!v.bucketOnGround;
    if (hang) bucketGroup.position.set(WELL.x, v.bucketY, WELL.z); else bucketGroup.position.set(PUZZLE.bucket.x, 0, PUZZLE.bucket.z);
    keyGroup.visible = !!v.keyInBucket;
    ropeGroup.position.y = top; ropeGroup.scale.y = Math.max(0.01, PUZZLE.ropeTopY - top);
    const c = v.cham || { a: 0, b: 0, tableOpen: 0 };   // Fase V: peces a la taula i el diari
    pieceA.visible = c.a === 2; pieceB.visible = c.b === 2; diaryG.visible = c.tableOpen > 0; diaryG.position.y = CH.table.h - 0.2 + 0.2 * c.tableOpen;
    nicheCover[0].visible = !(c.a > 0); nicheCover[1].visible = !(c.b > 0); nichePiece[0].visible = c.a === 3; nichePiece[1].visible = c.b === 3;   // Fase W: nínxols
    const dp = c.pos || G2.start; const nowT = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000; const ddt = Math.min(0.1, Math.max(0, nowT - lastT)); lastT = nowT; const kk = lastT && ddt > 0 ? 1 - Math.exp(-ddt * 16) : 1;
    for (let i = 0; i < 4; i++) { const n = dp[i]; if (n) { const T3 = nodeW(n); const cur = discCur[i] || (discCur[i] = T3.slice()); for (let q = 0; q < 3; q++) cur[q] += (T3[q] - cur[q]) * kk; const lift = c.sel === i + 1 ? 0.025 : 0; discGs[i].position.set(cur[0] - lift, cur[1], cur[2]); discGs[i].scale.setScalar(c.sel === i + 1 ? 1.14 : (c.hover && dp[i] === c.hover ? 1.07 : 1)); } }
    for (const n of Object.keys(G2.nodes).map(Number)) { const on = (c.legal || []).includes(n) || c.hover === n; rings[n].visible = on; rings[n].scale.setScalar(c.hover === n ? 1.18 : 1); }
    const d2 = c.door2 || 0; if (puzzleView.door2 !== d2) { door2Group.position.y = -CH.door2.sink * d2; puzzleView.door2 = d2; }
    const on = d2 >= 1; flameG.visible = on; const tt = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000; const fk = 0.85 + 0.15 * Math.sin(tt * 11) * Math.sin(tt * 7.3 + 1);
    if (tongues.length) {
      for (const T of tongues) { const f = 0.8 + 0.3 * Math.sin(tt * T.f1 + T.ph) * Math.sin(tt * T.f2 + T.ph * 0.7); T.g.scale.set(0.9 + 0.2 * Math.sin(tt * T.f2 + T.ph), f, 0.9 + 0.2 * Math.cos(tt * T.f1)); T.g.rotation.z = 0.09 * Math.sin(tt * 2.6 + T.ph); T.g.rotation.x = 0.07 * Math.cos(tt * 2.1 + T.ph); }
      for (const E of embers) { const age = (tt * E.sp + E.ph) % 1; E.m.position.set(E.ox + Math.sin(tt * 1.7 + E.ph * 9) * E.dr * age, 0.3 + age * 1.9, E.oz + Math.cos(tt * 1.3 + E.ph * 7) * E.dr * age); E.m.scale.setScalar(Math.max(0.01, 1 - age * 0.9)); }
    } else flameG.scale.set(1, fk, 1);
    torchFlames.forEach((g, i) => { g.scale.set(1, 0.85 + 0.25 * Math.sin(tt * 9 + i * 2.3) * Math.sin(tt * 5.7 + i), 1); }); glowMat.opacity = glowTex ? 0.8 + 0.2 * Math.sin(tt * 8.3) * Math.sin(tt * 3.1) : 0.4; fireLight.intensity = on ? 2.4 * (0.8 + 0.4 * fk) : 0;
  };
  setPuzzle(null);
  const flags = { chair: false, monk: false, ladder: false, lid: false };
  const setFinale = (s, fill = 0) => { fillLight.intensity = FINALE_LIGHT.intensity * fill; chair.visible = flags.chair = !!s.chair; monk.visible = flags.monk = !!s.monk; ladder.visible = flags.ladder = !!s.ladder; flags.lid = !!s.lid; lidOpen.visible = flags.lid; lidClosed.visible = !flags.lid; };
  setFinale(flags);

  return {
    group: root, room, swingPivot, flags, fillLight,
    setVisible(v) { root.visible = !!v; },
    setSwing(angle) { swingPivot.rotation.x = angle; swingPivot.updateMatrix(); },
    setFinale, setPuzzle, pieceA, pieceB, diaryG, doorGroup, door2Group, discGs, nicheCover, nichePiece, fireLight, flameG, bucketGroup, ropeGroup,
    dispose() {
      for (const g of [root, room]) { g.removeFromParent(); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
      disposables.forEach((d) => d.dispose());
    },
  };
}
