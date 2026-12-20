// =====================================================================
// THE FORGOTTEN VILLAGE — EL POU I EL JARDÍ POSTERIOR (Fase T): DADES
// =====================================================================
// Només dades i càlculs purs (sense Three.js ni DOM). La geometria és a garden.js; la seqüència, a src/player/finale.js.
//
//   · La SALA FINAL de les clavegueres (S-BUIDA, x −57…−47,4, z −23…−13, terra a y −5) rep, quan s'acaba la seqüència, una ESCALA de ferro a la
//     paret oest. Dalt de tot hi ha un forat fosc al sostre (y −2,2).
//   · El JARDÍ POSTERIOR de la casa de l'esquerra (HA: x −12…−7, z −9…−3; la porta mira a l'est, cap a l'església, així que el darrere és a l'OEST):
//     un clos tancat de 14 × 8,6 m amb un POU de pedra (només el puzle de la galleda), una TAPA DE CLAVEGUERA al racó sud-est (la sortida de l'escala, Fase Y), dos arbres morts, un gronxador vell i vegetació salvatge.
//   · El jardí NO té cap entrada pel poble: només s'hi arriba pel pou (el mur sud continua M-W3 de layout.js, que no es toca).
// Sense xifres «0» als textos (la font del joc no té zero).
// =====================================================================

import { treeParams } from './forestRing.js';   // Fase U: mides dels arbres del bosc (mòdul pur)

export const GARDEN = {
  id: 'GAR',
  // interior caminable (a l'est limita amb la paret oest de la casa HA, x = −12, per a z > −9)
  clos: { xMin: -26, xMax: -12, zMin: -12, zMax: -3.4 },
  wallHeight: 2.5,
  // parets noves (cap és a layout.js): nord, oest, sud (continua M-W3 cap a l'oest) i est (a dalt de la casa). level 0 perquè a sota hi ha clavegueres (nivell −1).
  walls: [
    { id: 'GAR-N1', xMin: -26.4, xMax: -17.4, zMin: -12.4, zMax: -12 },     // el mur nord es parteix a banda i banda del tros que baixa (la porta secreta del jardiner)
    { id: 'GAR-N2', xMin: -16.2, xMax: -12, zMin: -12.4, zMax: -12 },
    { id: 'GAR-W', xMin: -26.4, xMax: -26, zMin: -12.4, zMax: -3 },
    { id: 'GAR-S', xMin: -26.4, xMax: -15.4, zMin: -3.4, zMax: -3 },
    { id: 'GAR-E', xMin: -12.4, xMax: -12, zMin: -12.4, zMax: -9 },
  ],
};

// --- El pou (sortida de l'escala) ---
export const WELL = {
  id: 'GAR-WELL', x: -19.5, z: -7.6,
  rInner: 0.85, rOuter: 1.25, rimY: 0.95, shaftBottom: -4.7,   // el pas intern baixa fins a y −4,7
  ladderSide: { dx: 0, dz: 1 },                                  // l'escala interior del pou és a la paret sud (+z); el pou és NOMÉS del puzle de la galleda i la clau
};

// --- Fase Y: la TAPA DE CLAVEGUERA (sortida de l'escala de les clavegueres) ---
// Al racó sud-est del jardí (x −13,2, z −4,5): el més lluny possible del gronxador (≈ 9,6 m) i del pou, i fora del camí del bosc. Una tapa de ferro rodona
// tanca un pas estret amb escala de ferro a la paret sud. Abans la pujada sortia pel pou; ara el pou queda només per al puzle (aigua a dins, galleda, clau).
export const MANHOLE = {
  id: 'GAR-MANHOLE', x: -13.2, z: -4.5, rInner: 0.55, rOuter: 0.75, shaftBottom: -4.7, lidR: 0.55,
  lidOpen: { x: -14.65, z: -4.15 },                               // on queda la tapa un cop oberta (a terra, al costat del forat)
  exit: { x: -13.2, z: -5.95, yaw: Math.PI / 2, pitch: 0.05 },   // el jugador surt just al nord de la tapa, mirant cap a l'oest (cap al jardí)
};
export const MANHOLE_HOLE = { xMin: MANHOLE.x - 0.5, xMax: MANHOLE.x + 0.5, zMin: MANHOLE.z - 0.5, zMax: MANHOLE.z + 0.5 };   // forat del pla del terra (dins l'anell, r 0,55)


// =====================================================================
// FASE U — «EL PANY DEL JARDINER» (puzle del jardí) i la CAMBRA AMAGADA darrere el mur nord
// =====================================================================
export const CHAMBER = {
  id: 'GAR-CH', height: 2.7,
  interior: { xMin: -20, xMax: -14.8, zMin: -16.6, zMax: -12.4 },
  outer: { xMin: -20.4, xMax: -14.4, zMin: -17, zMax: -12.4 },
  walls: [
    { id: 'GAR-CH-W', xMin: -20.4, xMax: -20, zMin: -16.6, zMax: -12.4 }, { id: 'GAR-CH-E', xMin: -14.8, xMax: -14.4, zMin: -16.6, zMax: -12.4 },
    { id: 'GAR-CH-N1', xMin: -20.4, xMax: -16.0, zMin: -17, zMax: -16.6 }, { id: 'GAR-CH-N2', xMin: -14.9, xMax: -14.4, zMin: -17, zMax: -16.6 },   // Fase V: el mur nord té el forat de la porta secreta (x −16,0…−14,9)
  ],
  door2: { xMin: -16.0, xMax: -14.9, zMin: -17, zMax: -16.6, h: 2.3, sink: 2.5, openSeconds: 3.8 },   // 2a porta secreta: s'obre sola quan les dues peces són a la taula
  door: { xMin: -17.4, xMax: -16.2, zMin: -12.4, zMax: -12, h: 2.3, sink: 2.5, openSeconds: 4.4 },   // el tros de mur que baixa cap a terra (és al mur GAR-N)
  table: { id: 'GAR-CH-TABLE', xMin: -18.05, xMax: -16.75, zMin: -14.95, zMax: -14.05, h: 0.85 },   // Fase V: la taula és al MIG de la cambra
  shelf: { id: 'GAR-CH-SHELF', xMin: -20, xMax: -19.65, zMin: -15.2, zMax: -13.2, h: 1.8 },
  sacks: { id: 'GAR-CH-SACKS', x: -19.3, z: -16.0, r: 0.5 },
  diary: { x: -17.4, z: -13.55 },       // punt d'interacció (al sud de la taula, entre la porta i la taula)
  lantern: { x: -16.9, y: 2.15, z: -14.6 },
};

// --- Fase V: segon puzle (a dins la cambra). Dos tauler de paret (un a cada paret) donen dues peces que van als dos forats de la taula.
export const CHAM2 = {
  slots: { a: { x: -17.6, z: -14.5, r: 0.13 }, b: { x: -17.2, z: -14.5, r: 0.13 } },     // a = pentàgon, b = rodó (al tauler de la taula)
  table: { x: -17.4, z: -13.55, range: 1.9 },                                             // punt d'interacció de la taula
  pent: { wall: 'E', x: -14.8, y: 1.4, z: -14.5, size: 0.9, point: { x: -14.85, z: -14.5 }, range: 2.2 },      // tauler dels carrils (paret est)
  nums: { wall: 'N', x: -17.4, y: 1.55, z: -16.6, w: 1.7, h: 0.62, point: { x: -17.4, z: -16.55 }, range: 2.2 },   // tauler dels números (paret nord)
  openSeconds: 2.6,
  // Pentàgon lliscant (Fase V): 5 botons units per carrils; dues plaques de ferro en tanquen dos. Quatre discs numerats (1..4) ocupen quatre botons: se'n mou un cada vegada,
  // cap al botó buit que té al costat per un carril obert. S'ha de deixar el disc 1, el 2 i el 3 on diu la inscripció (el 4 és lliure). `start`/`goal`: pos del disc 1..4 (nodes).
  graph: { nodes: { 1: [0.78, 0.4], 2: [0.12, 0.4], 3: [0.62, 0.92], 4: [0.45, 0.06], 5: [0.45, 0.45], 6: [0.17, 0.92] },   // Fase W: el racó de baix a l'esquerra (6) és un botó de debò
    edges: [[4, 2], [2, 6], [6, 3], [3, 1], [1, 4], [5, 4], [5, 1], [5, 2], [5, 3]], blocked: [[1, 4], [3, 5]], via: {},
    start: [3, 4, 2, 5], goal: [1, 5, 4, 0],   // 0 = el disc 4 és lliure; solució mínima: 10 moviments (Fase W: amb el 6è botó)
  },
  inscr: { wall: 'E', x: -14.8, y: 1.4, z: -13.4, size: 0.5 },     // la inscripció (a la mateixa paret, al costat del tauler): mostra on van el 1, el 2 i el 3
  niche: { a: { x: -14.8, y: 0.62, z: -14.5, w: 0.4, h: 0.26 }, b: { x: -17.4, y: 0.86, z: -16.6, w: 0.4, h: 0.26 } },   // nínxols (obertures a la paret) on surten les peces
  // «Quin és el número que falta?» (referència): llegit del revés, 91 90 89 88 ?? 86 → 87.
  numbers: { seq: ['16', '06', '68', '88', '??', '98'], answer: '87' },
};
export const CHAM2_TEXT = {
  tableLook: 'A la taula hi ha dos forats ben tallats: un amb forma de pentàgon i un altre de rodó. Falten dues peces.',
  tableNeed: 'Encara no tens cap peça per a la taula.',
  placeA: 'La peça de bronze encaixa al forat del pentàgon.',
  placeB: 'El disc de ferro encaixa al forat rodó.',
  opened: 'Un clic dins la taula, i una tapa amagada s\'enlaira: hi havia un diari.',
  door2: 'Darrere la paret alguna cosa pesada s\'enfonsa: una porta secreta s\'obre i deixa entrar l\'aire fred del bosc.',
  hintFire: 'E - seure vora la foguera',
  pentLook: 'Quatre discs de bronze amb un número gravat llisquen pels carrils del tauler. Dues plaques de ferro en tanquen dos. A la paret, una inscripció mostra on han d\'anar tres d\'ells.',
  pentSolved: 'Els discs ja són al lloc. El tauler no es mou més.',
  pentWin: 'Els números coincideixen amb la inscripció. Sota el tauler, una comporta de pedra s\'obre amb un clic.',
  pentBad: 'Aquest disc no es pot moure cap allà.',
  nicheA: 'Dins el nínxol hi ha una peça de bronze amb forma de pentàgon. L\'agafes.',
  nicheB: 'Dins el nínxol hi ha un disc de ferro, fred i pesat. L\'agafes.',
  hintNiche: 'E - agafar la peça del nínxol',
  numsLook: 'Xifres rascades a la pedra. Una de sola és tapada per una taca de rovell. A sota hi ha gravat: «Qui es posa cap per avall, ho veu tot clar.»',
  numsSolved: 'Les xifres ja no et diuen res més.',
  numsWin: 'La pedra cedeix, i sota el tauler s\'obre una comporta de pedra amb un clic.',
  numsBad: 'No. La pedra no es mou.',
  hintPent: 'E - examinar el tauler del pentàgon', hintNums: 'E - examinar les xifres de la paret',
  hintTable: 'E - examinar la taula', hintPlace: 'E - posar les peces a la taula',
};

// --- Fase V: el CAMÍ DEL BOSC darrere la porta secreta, amb la foguera on s'acaba (de moment) el joc ---
export const FOREST_PATH = {
  line: [[-15.45, -17.3], [-15.3, -22], [-16.6, -27], [-19.2, -31.5], [-20, -36.5], [-18.8, -41], [-18.3, -44.5]],   // eix del camí, de la porta a la clariana
  halfW: 2.0, wallOff: 3.2, poleR: 0.55, spacing: 1.6,        // meitat d'ample del camí, separació dels troncs de cada banda, radi i separació
  clearing: { x: -18.3, z: -49.5, r: 6.5 }, fire: { x: -18.3, z: -50.2 }, entranceDeg: 26,     // clariana circular; la foguera és una mica més al fons
  trigger: 3.2, lightRange: 15,
};
// Fase Z: rectangle que ocupa el poble, el cementiri i el jardí (marge ≈ 8 m): FORA d'ell el terra de base (blau) es cobreix amb terra de bosc (garden.js, 'Forest-outer-ground').
export const GROUND_OUTER_HOLES = [
  // jardí + casa HA + campanar + església (amb el pou de l'escala de la cripta) + cementiri + poble: el contorn passa SEMPRE per dins del gruix dels murs (comprovat a test-fase-z3)
  [[-26.2, -12.2], [-12.2, -12.2], [-12.2, -8.9], [-6.9, -8.9], [-6.9, -12.9], [-3.9, -12.9], [-3.9, -20.9], [-1.7, -20.9], [-1.7, -27.5], [1.7, -27.5], [1.7, -20.9], [3.9, -20.9], [3.9, -34.3], [28.3, -34.3], [28.3, 29.3], [-15.2, 29.3], [-15.2, -3.2], [-26.2, -3.2]],
  // cambra del puzle del pentàgon (per dins dels seus murs; la franja de fora, al costat i darrere, és terra verd del bosc)
  [[-20.2, -16.8], [-14.6, -16.8], [-14.6, -12.4], [-20.2, -12.4]],
];   // Fase Z3: tot el que queda fora d'aquests contorns té el terra verd del bosc (mai el terra blau de base)
// --- Fase Y/Z: el TANCAT del bosc (mur d'arbres units que no deixen passar) i l'easter egg de l'ou d'estruç ---
// Fase Z: el tancat és un polígon IRREGULAR i molt més ample que el camí (≈ 55 × 75 m): entre el camí i el mur hi ha un bosc que es pot recórrer (arbres escampats amb
// espais entre ells) i només al límit hi ha la renglera d'arbres junts que no deixa passar. El costat sud es tanca contra la paret nord de la cambra; l'est queda lluny de l'església.
export const FOREST_ENCLOSURE = {
  poly: [[-20.7, -17.6], [-33, -18.2], [-46, -21], [-55, -30], [-59, -44], [-58, -60], [-54, -74], [-45, -85], [-31, -91], [-17, -90], [-8, -81], [-2, -68], [-1, -52], [-2.5, -38], [-6.5, -27], [-7, -17.6], [-14.1, -17.6]],
  spacing: 1.2, treeR: 0.75, chamberGap: { xMin: -20.7, xMax: -14.1 }, zMax: -17.6,
};
const _hash = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const _segDist = (x, z, a, b) => { const dx = b[0] - a[0]; const dz = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
// Dins del polígon, a més de `m` metres de la renglera (m < 0: també una franja de fora).
export function inEnclosure(x, z, m = 0) {
  const P = FOREST_ENCLOSURE.poly; let inside = false; let d = Infinity;
  for (let i = 0, k = P.length - 1; i < P.length; k = i++) {
    const a = P[i]; const b = P[k]; if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    d = Math.min(d, _segDist(x, z, a, b));
  }
  return inside ? d > m : -d > m;
}
let _poles = null;
export function enclosurePoles() {
  if (_poles) return _poles;
  const E = FOREST_ENCLOSURE; const P = E.poly; const out = []; let n = 0;
  for (let i = 0; i < P.length - 1; i++) {   // la darrera aresta (cap a la cambra) no du arbres: la tanca la paret
    const a = P[i]; const b = P[i + 1]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / len; const nz = (b[0] - a[0]) / len; let u = i === 0 ? 0 : 0.6;
    for (; u <= len; u += E.spacing * (0.9 + 0.2 * _hash(n + 1))) { const o = (_hash(n + 7) - 0.5) * 0.5; out.push([a[0] + ((b[0] - a[0]) * u) / len + nx * o, a[1] + ((b[1] - a[1]) * u) / len + nz * o]); n++; }
    out.push([b[0], b[1]]);
  }
  _poles = out.filter(([x, z], i) => !out.slice(0, i).some(([c, d]) => Math.hypot(c - x, d - z) < 0.5)); return _poles;
}
export const EASTER_EGG = { id: 'GAR-EGG', x: -47, z: -70, range: 1.9, prompt: 'E - examinar l\'ou', title: 'Ou d\'estruç', text: 'Ou d\'estruç. Si has arribat fins aquí, és que en saps un ou!' };
// Arbres del bosc interior (Fase Z): els laterals i els de la clariana de sempre + arbres escampats a l'atzar (separats ≥ 4 m: s'hi passa entre mig) fins a la renglera.
// Tots tenen un tronc amb col·lisió petita (GAR-FT-i). Deterministes. Es deixen lliures: el camí, la clariana i el niu de l'ou.
let _trees = null;
export function forestTrees() {
  if (_trees) return _trees;
  const C = FOREST_PATH.clearing; const out = []; let seed = 1;
  const rnd = () => _hash(seed++ * 1.37);
  const okBase = (x, z) => inEnclosure(x, z, 2.6) && distToPath(x, z) > FOREST_PATH.wallOff + 1.6 && Math.hypot(x - C.x, z - C.z) > C.r + 2.2 && Math.hypot(x - EASTER_EGG.x, z - EASTER_EGG.z) > 3.4;
  for (let k = 0; k < 9000 && out.length < 420; k++) {
    const b = FOREST_ENCLOSURE.poly; const x = -60 + rnd() * 60; const z = -92 + rnd() * 74;
    if (!okBase(x, z)) continue;
    if (out.some(([a, c]) => Math.hypot(a - x, c - z) < 4.0)) continue; out.push([x, z]);
  }
  _trees = out; return out;
}
export const END_TEXT = {
  lines: ['El foc cruix a la nit i et deixa escalfar les mans.', 'Has sortit. Darrere teu, el poble s\'esvaeix a la boira amb tot el que hi va passar. Algú ha deixat aquest foc encès fa poques hores. No ets l\'únic que ha escapat del poble.'],
  title: 'Fi de la primera part', sub: 'Continuarà...', close: 'E - tornar a la clariana',
};
// distància d'un punt a l'eix del camí (m) i a la clariana: per retirar-hi els avets del bosc i per les proves
export function distToPath(x, z) {
  const L = FOREST_PATH.line; let best = Infinity;
  for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i]; const [bx, bz] = L[i + 1]; const dx = bx - ax; const dz = bz - az; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - (ax + t * dx), z - (az + t * dz))); }
  return best;
}
// punts de l'eix cada `step` m (per als troncs, els arbres i la sendera)
export function pathSamples(step) {
  const L = FOREST_PATH.line; const out = [];
  for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i]; const [bx, bz] = L[i + 1]; const len = Math.hypot(bx - ax, bz - az); const nx = -(bz - az) / len; const nz = (bx - ax) / len; const n = Math.max(1, Math.round(len / step)); for (let k = (i ? 0 : 1); k < n; k++) { const t = k / n; out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, nx, nz }); } }
  return out;
}
// Fase W: torxes de fusta al costat del camí (una cada ~6,5 m, alternant costats): il·luminació falsa (taca additiva a terra) per no afegir llums dinàmiques
export function pathTorches() {
  const F = FOREST_PATH; const out = []; const S = pathSamples(1.3);
  for (let i = 4, k = 0; i < S.length; i += 5, k++) { const q = S[i]; const sd = k % 2 ? 1 : -1; out.push({ x: q.x + q.nx * sd * (F.halfW + 0.45), z: q.z + q.nz * sd * (F.halfW + 0.45) }); }
  return out;
}
// Fase Z3: el mur d'avets del camí ja no és continu: només hi ha un avet (amb col·lisió) cada ≈ 3,2 m i, a mig camí entre dos avets, un ARBUST BAIX que es pot trepitjar (sense col·lisió).
// Així l'espai lliure entre troncs és de ≈ 2,1 m (el jugador fa 0,7 m) i el jugador pot sortir del camí per qualsevol lloc. `pathPoles()` = avets; `pathBushes()` = arbusts.
function pathRing() {
  const F = FOREST_PATH; const C = F.clearing; const poles = []; const bushes = [];
  const PS = pathSamples(F.spacing); PS.forEach((p, i) => { for (const sd of [-1, 1]) { const q = [p.x + p.nx * sd * F.wallOff, p.z + p.nz * sd * F.wallOff]; (i % 2 === 0 ? poles : bushes).push(q); } });
  const last = F.line[F.line.length - 1]; const entr = Math.atan2(last[1] - C.z, last[0] - C.x); const gap = (F.entranceDeg * Math.PI) / 180; const R = C.r + 0.3; const n = Math.round((2 * Math.PI * R) / F.spacing);
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; let d = Math.abs(a - entr) % (Math.PI * 2); d = Math.min(d, Math.PI * 2 - d); if (d < gap) continue; (k % 2 === 0 ? poles : bushes).push([C.x + Math.cos(a) * R, C.z + Math.sin(a) * R]); }
  const kept = []; for (const q of poles) { if (kept.some((k) => Math.hypot(k[0] - q[0], k[1] - q[1]) < 2.6)) bushes.push(q); else kept.push(q); }   // mai dos avets a menys de 2,6 m (passa el jugador)
  return { poles: kept, bushes };
}
export function pathPoles() { return pathRing().poles; }
export function pathBushes() { return pathRing().bushes; }

export const PUZZLE = {
  note: { x: -24.9, z: -10.5 },         // paper a la caixa podrida (GARDEN_CRATE)
  bucket: { x: WELL.x + 1.95, z: WELL.z - 0.8 },   // galleda a terra
  stone: { x: -15.75, z: -11.7 },        // pedra solta del mur nord (davant, a la banda del jardí); el rasclet és just al costat
  bucketRestY: 0.83, bucketLowY: -3.9, ropeTopY: 1.95, ropeCutY: 1.0,
  timing: { down: 2.4, hold: 1.0, up: 2.6 },
};

// Textos (català, sense xifres: la font del joc no té el zero)
export const PUZZLE_TEXT = {
  note: 'Un paper humit, amb lletra tremolosa: «No trobo la galleda del pou ni la clau del jardí.»',
  bucket: 'Una galleda de fusta, podrida però sencera. Sembla que és la de treure aigua del pou.',
  wellEmpty: 'El pou és fondíssim. Del travesser penja una corda amb l\'extrem tallat: hi falta alguna cosa per lligar-hi.',
  tie: 'Lligues la galleda a la corda amb un nus ben fet.',
  lower: 'Deixes anar la corda. La galleda s\'enfonsa a la foscor... i es sent un plof molt avall.',
  lowerAgain: 'Tornes a baixar la galleda. No hi ha res més, només el soroll de l\'aigua.',
  fished: 'La galleda torna a pujar amb alguna cosa dins: una clau de ferro, verda de verdet.',
  key: 'Has agafat una clau de ferro. Al cap té gravat un rasclet molt petit.',
  stone: 'Una pedra del mur que balla. Darrere hi ha un forat amb forma de pany, ple de rovell.',
  open: 'La clau gira amb un clic sord. Dins el mur alguna cosa pesada s\'enfonsa, i un tros de paret baixa lentament cap a terra.',
  diary: 'Diari del jardiner: "Vaig amagar aquí baix claus perquè ningú no pogués fugir. Moltes nits sento una cadira que rasca el terra de les clavegueres i veig una llum al bosc".'
};

// Forat quadrat al pla del terra (main.js → createGroundGeometry) perquè el pas del pou es vegi de debò des de dalt. L'anell de pedra (r 0,85–1,25) tapa els racons.
export const WELL_HOLE = { xMin: WELL.x - 0.8, xMax: WELL.x + 0.8, zMin: WELL.z - 0.8, zMax: WELL.z + 0.8 };

// --- Arbres morts (visual: cemDeadTree) ---
export const GARDEN_TREES = [
  { id: 'GAR-T1', visual: { center: { x: -23.4, z: -10.3 }, trunkRadius: 0.24, height: 4.7 } },
  { id: 'GAR-T2', visual: { center: { x: -15.2, z: -5.0 }, trunkRadius: 0.2, height: 3.9 } },
];

// --- El gronxador (bastiment de fusta vell; el seient oscil·la al voltant del travesser) ---
export const SWING = {
  id: 'GAR-SWING', x: -22.8, z: -5.6, beamY: 2.15, halfW: 0.95, ropeLen: 1.65, seatW: 0.5, seatD: 0.2,
  maxAngle: 0.22,                 // rad (≈ 12,6°): mai gronxa gaire
  period: 2.5,                    // s per oscil·lació completa
  damping: 3.2,                   // s de decaïment
  waitMin: 18, waitMax: 46,       // pauses irregulars entre cops (s)
  hearRadius: 22,                 // m: més lluny no se sent
};

// Col·lidors nous del jardí (tots amb level 0). Les parets, els arbres, el pou, la caixa, el bastiment del gronxador i el seient.
// `make(id, shape)` = makeCollider de src/player/collisions.js (s'injecta perquè aquest fitxer de dades no depengui de res).
export function gardenColliders(make) {
  const out = []; const add = (id, shape) => { const c = make(id, shape); c.level = 0; out.push(c); };
  for (const w of GARDEN.walls) add(w.id, { type: 'rect', xMin: w.xMin, xMax: w.xMax, zMin: w.zMin, zMax: w.zMax });
  add(GARDEN_CRATE.id, { type: 'rect', xMin: GARDEN_CRATE.xMin, xMax: GARDEN_CRATE.xMax, zMin: GARDEN_CRATE.zMin, zMax: GARDEN_CRATE.zMax });
  add(WELL.id, { type: 'circle', cx: WELL.x, cz: WELL.z, radius: WELL.rOuter });
  add(MANHOLE.id, { type: 'circle', cx: MANHOLE.x, cz: MANHOLE.z, radius: MANHOLE.rOuter });   // Fase Y: la tapa de claveguera (no s'hi camina a sobre)
  for (const [i, t] of pathTorches().entries()) add(`GAR-TORCH-${i}`, { type: 'circle', cx: t.x, cz: t.z, radius: 0.2 });   // Fase W: torxes del camí
  for (const t of GARDEN_TREES) add(t.id, { type: 'circle', cx: t.visual.center.x, cz: t.visual.center.z, radius: t.visual.trunkRadius + 0.14 });
  const C = CHAMBER;
  for (const w of C.walls) add(w.id, { type: 'rect', xMin: w.xMin, xMax: w.xMax, zMin: w.zMin, zMax: w.zMax });
  add('GAR-DOOR', { type: 'rect', xMin: C.door.xMin, xMax: C.door.xMax, zMin: C.door.zMin, zMax: C.door.zMax });   // el tros de mur (s'apaga quan ha baixat)
  add(C.table.id, { type: 'rect', xMin: C.table.xMin, xMax: C.table.xMax, zMin: C.table.zMin, zMax: C.table.zMax });
  add(C.shelf.id, { type: 'rect', xMin: C.shelf.xMin, xMax: C.shelf.xMax, zMin: C.shelf.zMin, zMax: C.shelf.zMax });
  add(C.sacks.id, { type: 'circle', cx: C.sacks.x, cz: C.sacks.z, radius: C.sacks.r });
  add('GAR-DOOR2', { type: 'rect', xMin: C.door2.xMin, xMax: C.door2.xMax, zMin: C.door2.zMin, zMax: C.door2.zMax });   // Fase V: la 2a porta secreta (s'apaga quan ha baixat)
  pathPoles().forEach(([x, z], i) => add(`GAR-PATH-${i}`, { type: 'circle', cx: x, cz: z, radius: FOREST_PATH.poleR }));   // troncs a banda i banda del camí i al voltant de la clariana
  enclosurePoles().forEach(([x, z], i) => add(`GAR-ENC-${i}`, { type: 'circle', cx: x, cz: z, radius: FOREST_ENCLOSURE.treeR }));
  forestTrees().forEach(([x, z], i) => add(`GAR-FT-${i}`, { type: 'circle', cx: x, cz: z, radius: 0.36 }));   // Fase Z: troncs del bosc interior   // Fase Y: el mur d'arbres del tancat
  add(EASTER_EGG.id, { type: 'circle', cx: EASTER_EGG.x, cz: EASTER_EGG.z, radius: 0.3 });
  add('GAR-FIRE', { type: 'circle', cx: FOREST_PATH.fire.x, cz: FOREST_PATH.fire.z, radius: 0.75 });
  const S = SWING;
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz], i) => add(`${S.id}-L${i}`, { type: 'circle', cx: S.x + sx * (S.halfW + 0.1), cz: S.z + sz * 0.6, radius: 0.16 }));
  add(`${S.id}-SEAT`, { type: 'rect', xMin: S.x - 0.32, xMax: S.x + 0.32, zMin: S.z - 0.3, zMax: S.z + 0.3 });
  return out;
}

export const GARDEN_CRATE = { id: 'GAR-CRATE', xMin: -25.3, xMax: -24.5, zMin: -11.5, zMax: -10.9 };

export const inGarden = (x, z, margin = 0) => x > GARDEN.clos.xMin - margin && x < GARDEN.clos.xMax + margin && z > GARDEN.clos.zMin - margin && z < GARDEN.clos.zMax + margin;

// --- Elements de la sala final (coordenades de món; terra a y −5) ---
export const FINALE = {
  floorY: -5, ceilY: -2.2,
  room: { xMin: -57, xMax: -47.4, zMin: -23, zMax: -13 },
  trigger: { x: -47.7 },                       // en creuar aquesta x amb la porta gran oberta comença la seqüència
  mark: { x: -50.6, z: -18 },                  // on s'atura el jugador (centre de la sala, davant la cadira)
  yaw: Math.PI / 2,                            // mira cap a l'oest (forward = (−sin yaw, −cos yaw) = (−1, 0))
  pitch: -0.03,
  chair: { x: -53.6, z: -18 },                 // cadira de cara a l'oest: el jugador la veu per darrere
  ladder: { x: -56.9, z: -18, halfW: 0.27, bottomY: -5, topY: -2.05, rung: 0.3 },
  hole: { xMin: -57, xMax: -56.0, zMin: -18.6, zMax: -17.4 },
  climbStart: { x: -56.3, z: -18, yaw: Math.PI / 2 },   // el jugador, davant l'escala, mirant-la (oest)
  interact: { x: -56.8, z: -18, range: 2.4 },   // Fase V: el punt és a l'escala mateixa (abans 0,9 m davant): enganxat a l'escala el punt quedava a l'esquena i no deixava pujar
};

// Cronologia de la seqüència (segons de joc; en pausa no avança). Tot determinista: no depèn de res que faci el jugador.
export const FINALE_TIMING = {
  walkSpeed: 1.25, walkMin: 0.9, turn: 0.7,
  settle: 0.7,           // aturat del tot abans de la foscor
  black1: 2.0,           // foscor absoluta (llums i llanterna apagats)
  chair: 2.0,            // llum molt tènue + llanterna: la cadira buida
  black2: 1.0,
  monk: 3.2,             // el monjo assegut a la cadira
  black3: 2.0,           // tall a negre: tot ha desaparegut i l'escala és al seu lloc
  restore: 1.0,          // la llum torna a poc a poc
  dim: 0.3,              // opacitat de la màscara negra a les fases de llum tènue (0 = clar, 1 = negre). Fase U: abans 0,62 (no es veia la cadira ni el monjo)
  lamp: 0.6,             // fracció de la llum puntual de la sala que torna a les fases de llum tènue (abans 0,22)
  flick: 0.12,           // fosa ràpida d'entrada/sortida de la foscor
  // pujada
  descendFade: 0.9, descendHold: 0.6, descendIn: 0.9,   // Fase Z: baixar de nou per la tapa (negre → sala de les clavegueres)
  approach: 0.8, climbRoom: 3.2, fadeOut: 0.7, blackHold: 0.6, fadeIn: 0.8, climbWell: 3.4, outFade: 0.55, outHold: 0.45, outIn: 0.9,
  roomEyeStart: -3.3, roomEyeEnd: -2.4, wellEyeStart: -2.4, wellEyeEnd: -0.35,
  boomLead: 0.12,        // s: des que comença la darrera foscor (i el so del cop) fins que apareix l'escala. Ajusta-ho al moment del «boom» dins finale-cop.mp3
  rungEvery: 0.32,       // m: una clapa metàl·lica per cada travesser
};

// Llum d'ambient EXTRA només durant la cadira i el monjo (una sola PointLight de la sala, apagada la resta del temps): perquè es vegin les siluetes.
export const FINALE_LIGHT = { color: 0x9aa4b8, intensity: 3.4, distance: 10, decay: 1.5, x: -52.7, y: -3.75, z: -18 };   // Fase W: més avall i més a prop, enfocant la cadira i el monjo

// Fitxers de so de la seqüència (public/audio/). Si falten o encara no han carregat, sona una síntesi de reserva (cryptSounds) i el joc funciona igual.
//   intriga 1 i 2: sonen SEGUITS (la 2 comença quan acaba la 1) des que s'inicia la cinemàtica; curt: al començament de cada foscor;
//   cop: el «cinematic boom» comença amb la foscor final i l'escala apareix FINALE_TIMING.boomLead segons més tard: posa-hi els segons que passen des de l'inici del fitxer fins al cop (0,12 = sona de seguida).
export const FINALE_FILES = { finaleIntriga1: 'finale-intriga-1.mp3', finaleCop: 'finale-cop.mp3', whispers: 'whispers-loop.mp3' };
export const FINALE_AUDIO = {
  chain: ['finaleIntriga1'], chainFallbackSeconds: 3.2,
  onBlackout: ['black1', 'black2'], short: 'finaleCop', boom: 'finaleCop',      // Fase V: sense fitxer «curt» propi, a cada foscor sona un cop del cinematic boom, més fluix i tallat
  shortOpts: { vol: 0.45, dur: 1.6 },
  vol: { finaleIntriga1: 1, finaleIntriga2: 1, finaleCop: 1 },
  fallback: { finaleIntriga1: 'intrigue', finaleIntriga2: 'intrigue2', finaleCop: 'boom' },   // (el vell 'sting' sintètic ja no s'usa enlloc)
};
// Fase V: ensurts de les clavegueres (l'ombra que creua, les punxes amb l'esquelet): ja no sona el 'sting' sintètic sinó el cinematic boom en fitxer.
export const SCARE_AUDIO = { sting: { id: 'finaleCop', vol: 0.7, dur: 2.4 } };

export const FINALE_TEXT = {
  climb: 'E - pujar per l\'escala',
  blocked: 'Encara no.',
  descend: 'E - baixar per la tapa',   // Fase Z: tornar a les clavegueres des del jardí
};

// Zona (rectangle) del jardí per a la validació de partides (saveGame): només s'hi pot ser si la seqüència s'ha acabat.
export const GARDEN_ZONE = { xMin: GARDEN.clos.xMin, xMax: GARDEN.clos.xMax, zMin: GARDEN.clos.zMin, zMax: GARDEN.clos.zMax };

// Arbres del bosc que NO han de ser dins el jardí ni dins la cambra (ni amb la copa per sobre): es salten en construir l'anell (village.js). Els arbres secs del jardí (GARDEN_TREES) es queden.
const ZONES = [GARDEN.clos, CHAMBER.outer];
export function gardenClearsTree(x, z, kind, v) {
  const r = treeParams(kind, v).crownR + 0.3;
  const C = FOREST_PATH.clearing; if (distToPath(x, z) < Math.max(r + FOREST_PATH.halfW + 0.3, FOREST_PATH.wallOff + 0.8) || Math.hypot(x - C.x, z - C.z) < C.r + r + 1.2) return true;   // Fase V: el camí del bosc i la clariana (hi van els seus propis arbres)
  return ZONES.some((a) => x > a.xMin - r && x < a.xMax + r && z > a.zMin - r && z < a.zMax + r
    && Math.hypot(Math.max(a.xMin - x, 0, x - a.xMax), Math.max(a.zMin - z, 0, z - a.zMax)) < r);
}
export const inChamber = (x, z) => x > CHAMBER.interior.xMin && x < CHAMBER.interior.xMax && z > CHAMBER.interior.zMin && z < CHAMBER.interior.zMax;
