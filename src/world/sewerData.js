// =====================================================================
// THE FORGOTTEN VILLAGE — LES CLAVEGUERES (Fase R, només dades i geometria pura, sense Three.js)
// =====================================================================
// Fitxer NOU: layout.js i belfryData.js no es toquen. Tot es dedueix de BELFRY (centre i graons de l'escala) i d'aquí.
//
// COORDENADES: metres; X = est, Z = sud, Y = amunt. Nivell −1 (sota terra), com la cripta (floors.js: levelSplitDown −1,4).
//
// COM S'HI BAIXA
//   L'escala de cargol del campanar ja tenia un «replà» mort a la seva base (φ −50° → −10°). Ara aquest replà és el començament d'una
//   SEGONA RAMPA que baixa en sentit contrari (φ decreixent): 25 graons de 0,2 m = 5 m, 440° (1,22 voltes), i acaba al nord (φ = 270°).
//   Les dues rampes formen una doble hèlix: sempre hi ha 4 m de distància vertical entre elles (cap perill de cop de cap).
//   Al terra de la planta baixa del campanar s'hi obre un forat (el sector φ −185° → −10°, mateixa idea que el forat de la sala de les campanes).
//
// EL SISTEMA (planta; terra a y = −5, sostre a y = −2,2; túnels de 1,8 m d'ample)
//
//                    N (z −31)
//        ┌────────┐        ┌────────┐
//        │  SALA  │        │  SALA  │      SALA A = Ossera (roda 1)       SALA D = Cambra dels fossers (roda 3)
//        │   D    │        │   A    │      SALA B = Cripta dels sagristans (roda 2)
//        └───┬────┘        └───┬────┘      PORTA GRAN = al fons de l'eix, a l'oest (x −47), tres forats amb tres senyals
//  ┌──────┐  │                 │
//  │ SALA ├──┴──── EIX (z −18) ┴─┬─────┬── (cap al campanar, x −5,3)
//  │ PORTA│ (llum cada ~6,5 m)   │     │
//  └──────┘                   ┌──┴─────┘
//                             │ SALA B
// =====================================================================
import { BELFRY, deg } from './belfryData.js';

export const SEWER = {
  id: 'SEW',
  floorY: -5, ceilY: -2.2, wall: 0.4,
  // Escala descendent (a partir de BELFRY.stair): comença al peu de l'escala de pujar (φ = startDeg) i va cap a φ decreixent.
  down: { steps: 25, depth: 5, totalDeg: 440, walkTol: 0.6 },
  // Arc de la sortida de la rampa cap al túnel (φ en graus, mirant des del centre de l'escala): nord.
  exitGapDeg: { from: 236.25, to: 303.75 },
  // Punt on acaba la rampa i comença el túnel (la posició del jugador en baixar).
  exitPoint: { x: -5.3, z: -13.4 },
};
export const SEWER_FLOOR_Y = SEWER.floorY;

// Rectangles on el jugador pot caminar (nivell −1). Les parets es generen soles al voltant (vegeu buildWallRects).
const A = (id, xMin, xMax, zMin, zMax) => ({ id, xMin, xMax, zMin, zMax });
export const SEWER_AREAS = [
  A('S-PAS', -6.1, -4.5, -13.0, -12.6),          // pas pel gruix del mur nord del campanar
  A('S-E0', -6.1, -4.5, -18.9, -13.0),           // túnel que surt del campanar cap al nord
  A('S-EIX', -38.5, -6.1, -18.9, -17.1),         // eix est-oest (z −18)
  // R3: passadissos més llargs i amb revolts fins a les sales A i B (abans eren ramals rectes de 2-4 m)
  A('S-N1a', -18.4, -16.6, -19.8, -18.9),        // primer tram cap a la sala A
  A('S-W1', -21.6, -16.6, -21.6, -19.8),         // revolt cap a l'oest
  A('S-N1b', -21.6, -19.8, -23.2, -21.6),        // entrada a la sala A pel sud-oest
  A('S-SP1', -14.0, -12.2, -22.4, -18.9),        // BIFURCACIÓ TANCADA: acaba en unes punxes i un esquelet clavat a terra (no es pot passar)
  A('S-A', -22.0, -13.2, -30.4, -23.2),          // SALA A: ossera
  A('S-S2', -22.6, -20.8, -17.1, -10.6),        // baixant per l'est de la sala B
  A('S-S3', -23.0, -22.6, -12.4, -10.6),         // entrada a la sala B per l'est
  A('S-B', -31.0, -23.0, -15.3, -8.5),           // SALA B: cripta dels sagristans
  A('S-N2', -32.9, -31.1, -23.2, -18.9),         // ramal a la sala D
  A('S-D', -37.0, -28.0, -31.0, -23.2),          // SALA D: cambra dels fossers
  A('S-HALL', -47.0, -38.5, -23.0, -13.0),       // SALA DE LA PORTA
  A('S-OBERTURA', -47.4, -47.0, -19.5, -16.5),   // l'obertura de la porta gran (tancada amb un tac fins que s'obre)
  A('S-BUIDA', -57.0, -47.4, -23.0, -13.0),      // la sala buida del darrere
  // R2: més laberint. Un ramal cec amb una cisterna (sala C) i un corredor que uneix la sala de la porta amb la sala B (bucle).
  A('S-N3', -9.9, -8.1, -20.3, -18.9),           // ramal a la sala C
  A('S-C', -11.4, -6.6, -27.0, -20.3),           // SALA C: cisterna seca (sense sortida)
  A('S-LOOP', -38.5, -31.0, -14.8, -13.0),       // corredor entre la sala de la porta i la sala B
];

// --- La porta gran (a la paret oest de la sala de la porta, cara x = −47) ---
export const BIG_DOOR = {
  id: 'SEW-DOOR', x: -47.0, zMin: -19.5, zMax: -16.5, height: 2.7, openSeconds: 5.5,
  plug: { xMin: -47.4, xMax: -46.9, zMin: -19.5, zMax: -16.5 },   // col·lisió mentre és tancada
  // Els tres forats (de nord a sud). Cada senyal és una relíquia que cal respectar: SOLUTION és l'ordre en què cal omplir-los.
  sockets: [
    { id: 'water', name: 'la gota', z: -18.8 },
    { id: 'fire', name: 'la flama', z: -18.0 },
    { id: 'moon', name: 'la lluna', z: -17.2 },
  ],
  y: SEWER.floorY + 1.35,
  stand: { x: -46.0, range: 1.45, coneDeg: 24 },
};
// --- R2: la reixa de les tres campanes (al ramal de la sala D, la tercera sala). Només s'aixeca si han sonat les tres campanes del campanar. ---
export const BELL_GATE = {
  id: 'SEW-BELLGATE', xMin: -32.9, xMax: -31.1, zMin: -21.7, zMax: -21.4, height: 2.75, openSeconds: 3.5,
  bells: ['small', 'large', 'medium'],
  stand: { x: -32.0, z: -20.5, range: 1.7, coneDeg: 70 },
};
export const SOLUTION = ['moon', 'water', 'fire'];      // la lluna (de nit) → la gota (neteja) → la flama (consumeix)

// --- Les tres rodes dentades (una per sala) ---
export const GEARS = [
  { id: 'GEAR-1', name: 'Roda dentada petita', desc: 'Una roda de bronze petita amb sis dents.', teeth: 6, radius: 0.14, x: -17.7, z: -28.8, altar: { id: 'S-ALT-A', xMin: -18.3, xMax: -17.1, zMin: -29.4, zMax: -28.2 }, room: 'A' },
  { id: 'GEAR-2', name: 'Roda dentada mitjana', desc: 'Una roda de bronze mitjana amb vuit dents.', teeth: 8, radius: 0.19, x: -27.6, z: -10.3, altar: { id: 'S-ALT-B', xMin: -28.2, xMax: -27.0, zMin: -10.9, zMax: -9.7 }, room: 'B' },
  { id: 'GEAR-3', name: 'Roda dentada gran', desc: 'Una roda de bronze gran amb deu dents.', teeth: 10, radius: 0.26, x: -33.0, z: -29.8, altar: { id: 'S-ALT-D', xMin: -33.6, xMax: -32.4, zMin: -30.4, zMax: -29.2 }, room: 'D' },
];
export const ALTAR_TOP = SEWER.floorY + 0.95;

// --- Obstacles dins de les sales (nivell −1): sarcòfags, altars i pilars ---
const Rr = (id, xMin, xMax, zMin, zMax, extra = {}) => ({ id, kind: 'rect', xMin, xMax, zMin, zMax, ...extra });
export const SEWER_PROPS = [
  Rr('S-SARC-A1', -21.6, -19.8, -26.8, -25.6, { kind2: 'sarc' }), Rr('S-SARC-A2', -21.6, -19.8, -29.4, -28.2, { kind2: 'sarc' }),
  Rr('S-SARC-B1', -30.4, -28.6, -12.8, -11.6, { kind2: 'sarc' }), Rr('S-SARC-B2', -30.4, -28.6, -10.8, -9.6, { kind2: 'sarc' }),
  Rr('S-SARC-D1', -36.4, -34.6, -26.8, -25.6, { kind2: 'sarc' }), Rr('S-SARC-D2', -30.0, -28.4, -29.4, -28.2, { kind2: 'sarc' }),
  ...GEARS.map((g) => Rr(g.altar.id, g.altar.xMin, g.altar.xMax, g.altar.zMin, g.altar.zMax, { kind2: 'altar' })),
  { id: 'S-PIL-B1', kind: 'circle', cx: -24.6, cz: -13.6, radius: 0.35, kind2: 'pillar' },
  { id: 'S-PIL-B2', kind: 'circle', cx: -24.6, cz: -10.4, radius: 0.35, kind2: 'pillar' },
  { id: 'S-PIL-D1', kind: 'circle', cx: -30.4, cz: -27.0, radius: 0.35, kind2: 'pillar' },
  Rr('S-BASIN-C', -8.2, -7.0, -25.4, -22.6, { kind2: 'basin' }),
  Rr('S-SPIKES', -14.0, -12.2, -21.4, -20.5, { kind2: 'spikes' }),
  { id: 'S-PIL-1', kind: 'circle', cx: -44.0, cz: -20.8, radius: 0.35, kind2: 'pillar' },
  { id: 'S-PIL-2', kind: 'circle', cx: -44.0, cz: -15.2, radius: 0.35, kind2: 'pillar' },
];

// --- Llums (UNA sola PointLight real que va al punt més proper; la resta són làmpades emissives) ---
const L = (id, x, z, y = SEWER.floorY + 1.9) => ({ id, x, y, z });
export const SEWER_LIGHTS = [
  // pou de l'escala (baixada)
  { id: 'SL-W1', x: -5.3 + 1.2 * Math.cos(deg(90)), y: -1.5, z: -10.8 + 1.2 * Math.sin(deg(90)) },
  { id: 'SL-W2', x: -5.3 + 1.2 * Math.cos(deg(0)), y: -2.9, z: -10.8 },
  { id: 'SL-W3', x: -5.3 + 1.2 * Math.cos(deg(330)), y: -3.1, z: -10.8 + 1.2 * Math.sin(deg(330)) },
  // túnel i eix
  L('SL-E0', -5.95, -15.6), L('SL-1', -7.4, -18.7), L('SL-1b', -11.1, -18.7), L('SL-2', -15.5, -18.7), L('SL-3', -22.0, -18.7), L('SL-4', -28.5, -18.7), L('SL-5', -35.0, -18.7),
  // sales (Fase S: SL-B eliminada, estava just darrere del sarcòfag B1; SL-A i SL-D s'han apartat dels sarcòfags A1 i D1: cap llum no queda alineat darrere d'un moble)
  L('SL-A', -21.8, -24.4), L('SL-D', -36.8, -24.6), L('SL-HALL-N', -42.5, -22.85), L('SL-HALL-S', -42.5, -13.15), L('SL-BUIDA', -52.0, -22.85),
];

// --- Documents (mateix format que NARRATIVE_DOCS: es llegeixen amb E; es descobreixen al registre del menú de pausa) ---
// Sense xifres «0»: la font del joc no té zero. Les dates amb xifres 1-9 es veuen en romans, com la resta de documents.
export const SEWER_DOCS = [
  {
    id: 'doc-fosser-carta', kind: 'letter', title: 'Carta d’un fosser', date: 'Sense data',
    source: 'Clavegueres, vora l’entrada',
    prompt: 'E - llegir la carta', closeDistance: 2.8,
    text: 'Germà,\n\nQuan l’aigua va començar a pujar, el rector em va fer baixar per l’escala del campanar. Aquestes clavegueres són més velles que l’església, i les sales del fons, més velles que les clavegueres. Vaig desmuntar la roda del pany de la porta gran i la vaig partir en tres: una a cada sala, perquè ningú no hi arribés sense recórrer tot el camí.\n\nQui vulgui passar, que les busqui totes. I que tingui paciència: la porta no accepta qualsevol ordre.\n\nAl peu d’aquesta carta he dibuixat el camí, perquè no us perdeu pels corredors.\n\nQue Déu ens perdoni.\nEl fosser',
    support: { type: 'new', id: 'DOC-STAND-SEW1', style: 'stoneLedge', box: { xMin: -9.9, xMax: -9.1, zMin: -17.38, zMax: -17.1 }, top: SEWER.floorY + 0.95 },
    place: { x: -9.5, y: SEWER.floorY + 0.95, z: -17.26, rotY: Math.PI + 0.1 }, interact: { x: -9.5, z: -17.85, range: 1.7, facing: 0.3 },
  },
  {
    id: 'doc-fosser-quadern', kind: 'notebook', title: 'Quadern del fosser', date: '9 de març de 1913',
    source: 'Clavegueres, sala de la porta',
    prompt: 'E - llegir el quadern', closeDistance: 2.8,
    text: 'La porta té tres forats, i cada forat, un senyal gravat. M’ho van ensenyar d’una manera que no s’oblida: primer, allò que només es mostra de nit; després, allò que neteja; i al final, allò que tot ho consumeix.\n\nSi algú ho fa en un altre ordre, no es queixi si les rodes li tornen a les mans.',
    support: { type: 'new', id: 'DOC-STAND-SEW2', style: 'stoneLedge', box: { xMin: -42.9, xMax: -42.1, zMin: -23.0, zMax: -22.72 }, top: SEWER.floorY + 0.95 },
    place: { x: -42.5, y: SEWER.floorY + 0.95, z: -22.86, rotY: 0.08 }, interact: { x: -42.5, z: -22.2, range: 1.7, facing: 0.3 },
  },
];

export const SEWER_NOTE = {
  id: 'doc-fosser-nota', kind: 'note', title: 'Nota bruta', date: 'Sense data', dirty: true,
  source: 'Clavegueres, davant la reixa',
  prompt: 'E - llegir la nota', closeDistance: 2.4,
  text: 'La reixa de la sala dels fossers no s’aixeca amb la mà. Té tres campanes dibuixades: han de sonar les tres, totes, les del campanar. Quan sonin, ho sentiràs aquí baix.\n\nPuja i toca-les.',
  place: { x: -32.0, y: SEWER.floorY + 0.012, z: -20.25, rotY: 0.6 }, interact: { x: -32.0, z: -19.7, range: 1.7, facing: 0.2 },
};
SEWER_DOCS.push(SEWER_NOTE);

// --- Textos del joc (català, sense xifres) ---
export const SEWER_TEXT = {
  gear: (g) => `Has recollit: ${g.name}. ${g.desc}`,
  noGear: 'El forat és rodó i té el contorn dentat. Hi ha d’encaixar una roda de bronze.',
  filled: 'Aquest forat ja té la seva roda.',
  put: 'La roda encaixa amb un clic metàl·lic i es queda quieta.',
  wrong: 'Les rodes grinyolen, es trenquen les dents contra el mecanisme i salten enfora, rodant pel terra. Tornes a tenir-les a les mans.',
  notYet: 'Gires la roda dins el forat, però no hi encaixa: el mecanisme no està preparat per començar per aquí.',
  solved: 'Les tres rodes giren alhora. Darrere la pedra, alguna cosa pesada es desplaça, i la porta s’obre a poc a poc.',
  open: 'La porta gran és oberta.',
  gateShut: 'La reixa és closa. Hi ha tres campanes dibuixades: sembla que només s’aixecarà quan hagin sonat les tres del campanar.',
  gateOpens: 'A dalt, les campanes han parlat. Darrere teu, una reixa pesada s’aixeca entre cadenes.',
};

// ------------------------------------------------------------------
// GEOMETRIA DERIVADA
// ------------------------------------------------------------------
export const GRID = { res: 0.1, xMin: -60, xMax: -3.6, zMin: -34, zMax: -8 };
const inRectOpen = (x, z, r) => x > r.xMin && x < r.xMax && z > r.zMin && z < r.zMax;
export const walkableAt = (x, z, areas = SEWER_AREAS) => areas.some((r) => inRectOpen(x, z, r));

// Interior de l'escala (no s'hi generen parets: ja hi són les del campanar). Només la part al sud del mur nord (z > −12,6).
const TOWER_INTERIOR = { xMin: -6.6, xMax: -4.0, zMin: -12.6, zMax: -9.4 };

// Parets (rectangles fusionats) al voltant de tot el que és caminable. Cel·les de 0,1 m (totes les coordenades de les àrees són múltiples de 0,1); paret de 4 cel·les (0,4 m).
export function buildWallRects(areas = SEWER_AREAS) {
  const { res, xMin, xMax, zMin, zMax } = GRID; const nx = Math.round((xMax - xMin) / res); const nz = Math.round((zMax - zMin) / res);
  const walk = new Uint8Array(nx * nz); const wall = new Uint8Array(nx * nz);
  const cx = (i) => xMin + (i + 0.5) * res; const cz = (j) => zMin + (j + 0.5) * res;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) walk[j * nx + i] = walkableAt(cx(i), cz(j), areas) ? 1 : 0;
  const reach = Math.round(SEWER.wall / res);
  // dilatació separable (distància de Chebyshev ≤ reach) de les cel·les caminables
  const dx = new Uint8Array(nx * nz); const dil = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (walk[j * nx + i]) for (let a = Math.max(0, i - reach); a <= Math.min(nx - 1, i + reach); a++) dx[j * nx + a] = 1;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (dx[j * nx + i]) for (let b = Math.max(0, j - reach); b <= Math.min(nz - 1, j + reach); b++) dil[b * nx + i] = 1;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (walk[j * nx + i] || !dil[j * nx + i]) continue;
    if (inRectOpen(cx(i), cz(j), TOWER_INTERIOR)) continue;
    wall[j * nx + i] = 1;
  }
  // fusió: files → trams, i trams idèntics de files consecutives → un sol rectangle
  const rects = []; let open = new Map();
  for (let j = 0; j <= nz; j++) {
    const runs = [];
    if (j < nz) { let i = 0; while (i < nx) { if (wall[j * nx + i]) { let k = i; while (k < nx && wall[j * nx + k]) k++; runs.push([i, k]); i = k; } else i++; } }
    const next = new Map();
    for (const [a, b] of runs) { const key = `${a}:${b}`; if (open.has(key)) { const r = open.get(key); r.j1 = j + 1; next.set(key, r); } else next.set(key, { i0: a, i1: b, j0: j, j1: j + 1 }); }
    for (const [key, r] of open) if (!next.has(key)) rects.push(r);
    open = next;
  }
  const r3 = (v) => Math.round(v * 1000) / 1000;
  return rects.map((r, n) => ({ id: `S-W${n}`, xMin: r3(xMin + r.i0 * res), xMax: r3(xMin + r.i1 * res), zMin: r3(zMin + r.j0 * res), zMax: r3(zMin + r.j1 * res) }));
}
export const SEWER_WALLS = buildWallRects();

// Terres (un forjat de nivell −1 per àrea; floors.js els trobarà amb level −1).
export const SEWER_SLABS = SEWER_AREAS.map((a) => ({ id: `F-${a.id}`, level: -1, y: SEWER.floorY, rect: { xMin: a.xMin, xMax: a.xMax, zMin: a.zMin, zMax: a.zMax }, holes: [] }));

// Llums candidates per al sistema de llum de main.js (s'afegeixen a les de la cripta).
// --- R3: ensurts pels passadissos. Es disparen UNA vegada (es desa a state.sewer.scares) quan el jugador entra a `zone` a sota terra.
// type 'bat' = un ratpenat que vola de cop; 'shadow' = una ombra que creua l'encreuament; 'sting' = només una pujada de música (so 'sting').
export const SEWER_SCARES = [
  { id: 'bat-1', type: 'bat', zone: { xMin: -10.8, xMax: -9.8, zMin: -18.9, zMax: -17.1 }, path: [[-16.5, -18.0, -3.3], [-6.4, -18.0, -3.0]], dur: 2.2, sound: 'bat' },
  { id: 'shadow-1', type: 'shadow', zone: { xMin: -29.6, xMax: -28.6, zMin: -18.9, zMax: -17.1 }, path: [[-32.0, -22.8, -5], [-32.0, -16.2, -5]], dur: 1.8, sound: 'sting' },
  { id: 'bat-2', type: 'bat', zone: { xMin: -19.6, xMax: -18.8, zMin: -21.6, zMax: -19.8 }, path: [[-22.4, -20.7, -3.4], [-16.2, -20.7, -3.2]], dur: 1.9, sound: 'bat' },
  { id: 'sting-1', type: 'sting', zone: { xMin: -14.0, xMax: -12.2, zMin: -20.0, zMax: -19.0 }, path: [[-13.1, -21.0, -4], [-13.1, -21.0, -4]], dur: 0.1, sound: 'sting' },
  { id: 'bat-3', type: 'bat', zone: { xMin: -22.6, xMax: -20.8, zMin: -15.2, zMax: -14.4 }, path: [[-21.7, -10.8, -3.4], [-21.7, -17.6, -3.1]], dur: 1.8, sound: 'bat' },
];
export const SEWER_LIGHT_POINTS = SEWER_LIGHTS;

// Geometria de la rampa de baixada. Retorna l'alçada de la rampa a l'angle φ (graus) o les alçades de totes les voltes.
export function downHeights(phiDeg, B = BELFRY, S = SEWER) {
  const t0 = ((((B.stair.startDeg - phiDeg) % 360) + 360) % 360);
  const out = [];
  for (let k = 0; k < 3; k++) { const th = t0 + 360 * k; if (th <= S.down.totalDeg + 1e-9) out.push(-(th / S.down.totalDeg) * S.down.depth); }
  return out;
}
// Sector del forat de la planta baixa (φ de −185° fins a startDeg): on la rampa és a menys de `headroom` de terra.
export function downHole(B = BELFRY, S = SEWER) {
  const span = (B.stair.headroom / S.down.depth) * S.down.totalDeg;
  return { fromDeg: B.stair.startDeg - span, toDeg: B.stair.startDeg, spanDeg: span };
}
// Cercles de l'anell del campanar (BEL-RING-i) que s'obren al nivell −1 per deixar sortir cap al túnel.
export function ringGapIndices(N = 32, S = SEWER) {
  const out = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * 360; if (a >= S.exitGapDeg.from - 1e-6 && a <= S.exitGapDeg.to + 1e-6) out.push(i); }
  return out;
}
// Tac que tanca el forat de la porta est de la torre (φ −35°→35°) quan s'és sota terra (nivell −1).
export const DOOR_PLUG_DOWN = { id: 'SEW-EASTPLUG', xMin: -4.05, xMax: -2.9, zMin: -11.4, zMax: -10.2 };
