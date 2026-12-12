// =====================================================================
// THE FORGOTTEN VILLAGE — EL POU I EL JARDÍ POSTERIOR (Fase T): GEOMETRIA
// =====================================================================
// Només dibuixa (les dades són a gardenData.js; la seqüència, a src/player/finale.js). Tot FORA de `root` del poble (grups propis a `scene`), amb els
// mateixos materials, la mateixa tècnica de Builder (peces fusionades per material) i el mateix estil low-poly / píxel-art que la resta.
//   · Jardí: clos de 14 × 8,6 m (terra irregular amb herba, mates altes, mates seques, males herbes, 2 arbres morts, gronxador, pou de pedra, atrezzo).
//   · Pou: anell de pedra + pas intern (pedra gastada) fins a y −4,7 amb l'escala de ferro a la paret sud; el pla del terra hi té un forat (WELL_HOLE, a main.js) i es veu el fons.
//   · Sala final (clavegueres): cadira, monjo (esquena), escala de ferro i forat fosc al sostre. La seqüència els mostra/amaga (setFinale).
// `H` = ajudes de village.js (Builder, makeGroup, jit, texBox, TILE, addLimb, cemDeadTree, mulberry32): s'injecten per no crear una importació circular.
// =====================================================================
import * as THREE from 'three';
import { GARDEN, WELL, GARDEN_TREES, SWING, FINALE, GARDEN_CRATE, FINALE_LIGHT, CHAMBER, PUZZLE } from './gardenData.js';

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
    if (far <= WELL.rOuter - 0.04) continue;                         // cap cel·la no pot tapar l'obertura (r < 0,85): amb cel·les de 0,25 m la diagonal és 0,35
    const a = vert(i, j); const b = vert(i + 1, j); const c = vert(i, j + 1); const d = vert(i + 1, j + 1);
    idx.push(a, c, b, b, c, d);                                        // cap amunt (+Y)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const nor = new Float32Array(pos.length); for (let q = 1; q < nor.length; q += 3) nor[q] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}

export function buildGarden({ mats, parent, H }) {
  const { Builder, makeGroup, jit, TILE, addLimb, cemDeadTree } = H;
  const C = GARDEN.clos;
  const root = makeGroup('Garden', GARDEN.id); const disposables = [];

  // ---------------------------------------------------------------- terra, camins de herba, mates
  const soil = new THREE.Mesh(gardenSoilGeometry(H.mulberry32(7301)), mats.soil); soil.name = 'Garden-soil'; soil.position.y = 0.02; soil.receiveShadow = true; root.add(soil);

  const props = makeGroup('GardenProps'); const b = new Builder(props, mats, 7310); const r = b.rnd;
  const free = (x, z, m) => x > C.xMin + m && x < C.xMax - m && z > C.zMin + m && z < C.zMax - m && Math.hypot(x - WELL.x, z - WELL.z) > WELL.rOuter + m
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
  const BUSHES = [[-24.6, -7.4], [-17.2, -10.9], [-14.1, -11.2], [-21.4, -4.3], [-25, -4.2], [-13.2, -6.9]];   // matolls secs: branquetes fosques + cartes seques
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
    const alongX = w.xMax - w.xMin > w.zMax - w.zMin; const len = alongX ? w.xMax - w.xMin : w.zMax - w.zMin; const n = Math.max(1, Math.round(len / 1.3)); const step = len / n;
    for (let i = 0; i < n; i++) {
      const nearCh = alongX && w.zMin < CHAMBER.outer.zMax && (w.xMin + i * step) < CHAMBER.outer.xMax && (w.xMin + (i + 1) * step) > CHAMBER.outer.xMin;   // Fase U: els trams que fan de paret sud de la cambra arriben al seu sostre
      const h = nearCh ? CHAMBER.height : GARDEN.wallHeight * (0.84 + 0.16 * r());           // ruïnosa: no tots els trams són igual d'alts
      const a0 = (alongX ? w.xMin : w.zMin) + i * step; const a1 = a0 + step + 0.002;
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
    b.box('wood', { xMin: WELL.x - 1.65, xMax: WELL.x + 1.65, yMin: 2.1, yMax: 2.24, zMin: WELL.z - 0.07, zMax: WELL.z + 0.07 }, jit(0x54443a, 0.1, r));
    b.add('plainD', new THREE.CylinderGeometry(0.16, 0.16, 0.06, 8).rotateZ(Math.PI / 2), WELL.x, 1.96, WELL.z, { tint: 0x4a4038 });
  }

  // ---------------------------------------------------------------- atrezzo inventat (només visual, tret de la caixa)
  b.box('wood', { xMin: GARDEN_CRATE.xMin, xMax: GARDEN_CRATE.xMax, yMin: 0, yMax: 0.55, zMin: GARDEN_CRATE.zMin, zMax: GARDEN_CRATE.zMax }, jit(0x5a4a3a, 0.1, r));    // caixa podrida
  b.box('wood', { xMin: GARDEN_CRATE.xMin - 0.1, xMax: GARDEN_CRATE.xMin + 0.5, yMin: 0.5, yMax: 0.56, zMin: GARDEN_CRATE.zMin - 0.05, zMax: GARDEN_CRATE.zMin + 0.25 }, jit(0x4a3c30, 0.1, r));   // post trencat al damunt
  addLimb(b, 'wood', [-16.6, 0, -11.85], [-16.9, 1.5, -12.02], 0.022, 0.02, 4, 0x6a5a48);                                                                        // rasclet recolzat a la paret nord
  b.box('plainD', { xMin: -17.2, xMax: -16.6, yMin: 0.02, yMax: 0.06, zMin: -11.9, zMax: -11.8 }, 0x4a4036);
  for (const [x, z, s] of [[-14.6, -4.3, 0.28], [-24.2, -8.9, 0.22], [-20.4, -11.3, 0.3]]) b.add('stone', new THREE.SphereGeometry(s, 5, 4), x, s * 0.45, z, { tint: jit(0x7a7c84, 0.1, r), sy: 0.7 });   // pedres soltes
  b.add('earth', new THREE.ConeGeometry(0.18, 0.26, 7), -13.4, 0.12, -8.3, { tint: jit(0x6a4a38, 0.1, r), rotY: 0.3, sz: 1 });                                       // test de fang trencat


  // ---------------------------------------------------------------- Fase U: la CAMBRA DEL JARDINER (darrere el mur nord), la pedra solta i el pany
  const CH = CHAMBER; const D = CH.door; const O = CH.outer; const I = CH.interior;
  {
    const stoneT = () => jit(0x7a7d86, 0.08, r);
    b.box('stoneWorn', { xMin: I.xMin, xMax: I.xMax, yMin: 0, yMax: 0.04, zMin: I.zMin, zMax: I.zMax }, jit(0x5a5c62, 0.06, r));                         // terra de la cambra
    for (const w of CH.walls) b.box('stone', { xMin: w.xMin, xMax: w.xMax, yMin: 0, yMax: CH.height, zMin: w.zMin, zMax: w.zMax }, stoneT());
    b.box('stone', { xMin: O.xMin - 0.05, xMax: O.xMax + 0.05, yMin: CH.height, yMax: CH.height + 0.25, zMin: O.zMin - 0.05, zMax: D.zMax }, jit(0x6c6e76, 0.06, r));       // sostre
    b.box('stone', { xMin: D.xMin, xMax: D.xMax, yMin: D.h, yMax: CH.height, zMin: D.zMin, zMax: D.zMax }, stoneT());                                  // llinda damunt la porta
    const T = CH.table; const th = T.h;
    b.box('wood', { xMin: T.xMin, xMax: T.xMax, yMin: th - 0.06, yMax: th, zMin: T.zMin, zMax: T.zMax }, jit(0x5a4a3a, 0.08, r));                       // taula
    for (const [x, z] of [[T.xMin + 0.06, T.zMin + 0.06], [T.xMax - 0.06, T.zMin + 0.06], [T.xMin + 0.06, T.zMax - 0.06], [T.xMax - 0.06, T.zMax - 0.06]]) b.box('wood', { xMin: x - 0.04, xMax: x + 0.04, yMin: 0, yMax: th - 0.06, zMin: z - 0.04, zMax: z + 0.04 }, jit(0x4a3c30, 0.08, r));
    b.box('plain', { xMin: CH.diary.x - 0.2, xMax: CH.diary.x + 0.2, yMin: th, yMax: th + 0.05, zMin: T.zMin + 0.25, zMax: T.zMin + 0.7 }, 0x6a3a30);        // diari (llibre tancat)
    b.box('plain', { xMin: CH.diary.x - 0.18, xMax: CH.diary.x + 0.18, yMin: th + 0.05, yMax: th + 0.065, zMin: T.zMin + 0.27, zMax: T.zMin + 0.68 }, 0xcbbf9c);
    b.add('plain', new THREE.CylinderGeometry(0.035, 0.04, 0.16, 6), T.xMax - 0.25, th + 0.08, T.zMin + 0.3, { tint: 0xd8cfae });                         // espelma
    const sh = CH.shelf;
    for (const y of [0.5, 1.0, 1.5]) b.box('wood', { xMin: sh.xMin, xMax: sh.xMax, yMin: y, yMax: y + 0.04, zMin: sh.zMin, zMax: sh.zMax }, jit(0x54443a, 0.08, r));
    for (const z of [sh.zMin + 0.03, sh.zMax - 0.03]) b.box('wood', { xMin: sh.xMin, xMax: sh.xMax, yMin: 0, yMax: sh.h, zMin: z - 0.03, zMax: z + 0.03 }, jit(0x4a3c30, 0.08, r));
    for (let k = 0; k < 7; k++) { const y = [0.54, 1.04, 1.54][k % 3]; const z = sh.zMin + 0.2 + (k * 0.27) % (sh.zMax - sh.zMin - 0.3); b.add('earth', new THREE.CylinderGeometry(0.07, 0.08, 0.2, 6), (sh.xMin + sh.xMax) / 2, y + 0.1, z, { tint: jit(0x6a5a48, 0.12, r) }); }   // pots
    for (const [dx, dz, sc] of [[0, 0, 1], [0.5, 0.25, 0.85], [-0.1, 0.7, 0.9]]) b.add('plain', new THREE.SphereGeometry(0.34, 7, 5), CH.sacks.x + dx, 0.24 * sc, CH.sacks.z + dz, { tint: jit(0x8a7a5a, 0.1, r), sy: 0.75 * sc, sx: sc, sz: sc });   // sacs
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
    for (const y of [0.5, 1.7]) db.box('plainD', { xMin: D.xMin + 0.01, xMax: D.xMax - 0.01, yMin: y, yMax: y + 0.08, zMin: D.zMin - 0.01, zMax: D.zMax + 0.01 }, 0x4a4540);
    db.finish(); root.add(doorGroup); }
  // galleda (a terra o penjant al pou) + clau dins + corda (escalada)
  const bucketGroup = makeGroup('GardenBucket', 'GAR-BK'); bucketGroup.userData.dynamic = true; const keyGroup = makeGroup('GardenKey', 'GAR-KEY'); keyGroup.userData.dynamic = true;
  { const bb = new Builder(bucketGroup, mats, 7346); const q = bb.rnd;
    bb.add('wood', new THREE.CylinderGeometry(0.22, 0.18, 0.34, 8, 1, true), 0, 0.17, 0, { tint: jit(0x5a4a3a, 0.08, q) });
    bb.add('wood', new THREE.CircleGeometry(0.18, 8).rotateX(-Math.PI / 2), 0, 0.02, 0, { tint: 0x3a2e24 });
    bb.add('plainD', new THREE.CylinderGeometry(0.225, 0.2, 0.03, 8, 1, true), 0, 0.28, 0, { tint: 0x4a4540 });
    bb.add('plainD', new THREE.TorusGeometry(0.2, 0.012, 4, 8, Math.PI), 0, 0.34, 0, { tint: 0x4a4540 });
    bb.finish();
    const kb = new Builder(keyGroup, mats, 7347); kb.box('metal', { xMin: -0.01, xMax: 0.01, yMin: 0.04, yMax: 0.05, zMin: -0.12, zMax: 0.08 }, 0x5f8a6a); kb.add('metal', new THREE.TorusGeometry(0.03, 0.01, 4, 6).rotateX(Math.PI / 2), 0, 0.045, 0.11, { tint: 0x5f8a6a }); kb.finish();
    bucketGroup.add(keyGroup); root.add(bucketGroup); }
  const ropeGroup = makeGroup('GardenRope', 'GAR-RP'); ropeGroup.userData.dynamic = true;
  { const rb = new Builder(ropeGroup, mats, 7348); rb.box('plain', { xMin: -0.012, xMax: 0.012, yMin: 0, yMax: 1, zMin: -0.012, zMax: 0.012 }, 0x6a5a44); rb.finish(); ropeGroup.position.set(WELL.x, PUZZLE.ropeCutY, WELL.z); ropeGroup.scale.y = PUZZLE.ropeTopY - PUZZLE.ropeCutY; root.add(ropeGroup); }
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
    const mb = new Builder(monk, mats, 7402); const m = mb.rnd; const cloth = () => jit(0x1c1813, 0.07, m); const mx = cx - 0.02; const sy = fy + 0.49;
    mb.box('plain', { xMin: mx - 0.17, xMax: mx + 0.17, yMin: sy, yMax: sy + 0.62, zMin: cz - 0.23, zMax: cz + 0.23 }, cloth());                                   // tors (hàbit)
    mb.box('plain', { xMin: mx - 0.15, xMax: mx + 0.15, yMin: sy + 0.62, yMax: sy + 0.72, zMin: cz - 0.27, zMax: cz + 0.27 }, cloth());                             // espatlles
    mb.box('plain', { xMin: mx - 0.2, xMax: mx + 0.2, yMin: sy + 0.66, yMax: sy + 0.78, zMin: cz - 0.2, zMax: cz + 0.2 }, jit(0x14110d, 0.05, m));                  // caputxa caiguda sobre les espatlles
    for (const dz of [-0.3, 0.3]) mb.box('plain', { xMin: mx - 0.06, xMax: mx + 0.1, yMin: sy + 0.28, yMax: sy + 0.7, zMin: cz + dz - 0.06, zMax: cz + dz + 0.06 }, cloth());   // braços
    mb.add('plain', new THREE.CylinderGeometry(0.055, 0.065, 0.12, 6), mx, sy + 0.78, cz, { tint: jit(0x8a7b6b, 0.05, m) });                                         // coll
    mb.add('plain', new THREE.SphereGeometry(0.115, 8, 6), mx, sy + 0.92, cz, { tint: jit(0x8f806f, 0.04, m) });                                                     // crani (la coroneta calba es veu de dalt)
    mb.add('plain', new THREE.SphereGeometry(0.124, 8, 3, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.3), mx, sy + 0.92, cz, { tint: jit(0x2a2622, 0.06, m) });        // la franja de cabells (tonsura)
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
  room.add(chair); room.add(monk); room.add(ladder); room.add(fillLight); parent.add(room);
  const puzzleView = { door: -1, bucketY: -99, ground: null, key: null };
  const setPuzzle = (v) => {   // Fase U: porta que baixa, galleda (a terra / penjant), corda estirada i clau dins la galleda
    if (!v) v = { bucketOnGround: true, bucketY: null, keyInBucket: false, door: 0 };
    const hang = v.bucketY !== null && v.bucketY !== undefined; const top = hang ? v.bucketY + 0.34 : PUZZLE.ropeCutY;
    if (puzzleView.door !== v.door) { doorGroup.position.y = -D.sink * v.door; puzzleView.door = v.door; }
    bucketGroup.visible = hang || !!v.bucketOnGround;
    if (hang) bucketGroup.position.set(WELL.x, v.bucketY, WELL.z); else bucketGroup.position.set(PUZZLE.bucket.x, 0, PUZZLE.bucket.z);
    keyGroup.visible = !!v.keyInBucket;
    ropeGroup.position.y = top; ropeGroup.scale.y = Math.max(0.01, PUZZLE.ropeTopY - top);
  };
  setPuzzle(null);
  const flags = { chair: false, monk: false, ladder: false };
  const setFinale = (s, fill = 0) => { fillLight.intensity = FINALE_LIGHT.intensity * fill; chair.visible = flags.chair = !!s.chair; monk.visible = flags.monk = !!s.monk; ladder.visible = flags.ladder = !!s.ladder; };
  setFinale(flags);

  return {
    group: root, room, swingPivot, flags, fillLight,
    setVisible(v) { root.visible = !!v; },
    setSwing(angle) { swingPivot.rotation.x = angle; swingPivot.updateMatrix(); },
    setFinale, setPuzzle, doorGroup, bucketGroup, ropeGroup,
    dispose() {
      for (const g of [root, room]) { g.removeFromParent(); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
      disposables.forEach((d) => d.dispose());
    },
  };
}
