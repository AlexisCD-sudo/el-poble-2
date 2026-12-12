// =====================================================================
// THE FORGOTTEN VILLAGE — EL POU I EL JARDÍ POSTERIOR (Fase T): DADES
// =====================================================================
// Només dades i càlculs purs (sense Three.js ni DOM). La geometria és a garden.js; la seqüència, a src/player/finale.js.
//
//   · La SALA FINAL de les clavegueres (S-BUIDA, x −57…−47,4, z −23…−13, terra a y −5) rep, quan s'acaba la seqüència, una ESCALA de ferro a la
//     paret oest. Dalt de tot hi ha un forat fosc al sostre (y −2,2).
//   · El JARDÍ POSTERIOR de la casa de l'esquerra (HA: x −12…−7, z −9…−3; la porta mira a l'est, cap a l'església, així que el darrere és a l'OEST):
//     un clos tancat de 14 × 8,6 m amb un POU de pedra (la sortida de l'escala), dos arbres morts, un gronxador vell i vegetació salvatge.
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
  ladderSide: { dx: 0, dz: 1 },                                  // l'escala és a la paret sud del pou (+z)
  exit: { x: -19.5, z: -5.55, yaw: Math.PI / 2, pitch: 0.05 },   // el jugador surt just al sud del pou, mirant cap a l'oest (cap al gronxador, a ~3,3 m)
};


// =====================================================================
// FASE U — «EL PANY DEL JARDINER» (puzle del jardí) i la CAMBRA AMAGADA darrere el mur nord
// =====================================================================
export const CHAMBER = {
  id: 'GAR-CH', height: 2.7,
  interior: { xMin: -20, xMax: -14.8, zMin: -16.6, zMax: -12.4 },
  outer: { xMin: -20.4, xMax: -14.4, zMin: -17, zMax: -12.4 },
  walls: [
    { id: 'GAR-CH-W', xMin: -20.4, xMax: -20, zMin: -17, zMax: -12.4 }, { id: 'GAR-CH-E', xMin: -14.8, xMax: -14.4, zMin: -17, zMax: -12.4 },
    { id: 'GAR-CH-N', xMin: -20.4, xMax: -14.4, zMin: -17, zMax: -16.6 },
  ],
  door: { xMin: -17.4, xMax: -16.2, zMin: -12.4, zMax: -12, h: 2.3, sink: 2.5, openSeconds: 4.4 },   // el tros de mur que baixa cap a terra (és al mur GAR-N)
  table: { id: 'GAR-CH-TABLE', xMin: -19.1, xMax: -17.3, zMin: -16.4, zMax: -15.5, h: 0.85 },
  shelf: { id: 'GAR-CH-SHELF', xMin: -20, xMax: -19.65, zMin: -15.2, zMax: -13.2, h: 1.8 },
  sacks: { id: 'GAR-CH-SACKS', x: -15.4, z: -15.9, r: 0.5 },
  diary: { x: -18.2, z: -15.05 },       // punt d'interacció (al sud de la taula)
  lantern: { x: -16.9, y: 2.15, z: -14.6 },
};

export const PUZZLE = {
  note: { x: -24.9, z: -10.5 },         // paper a la caixa podrida (GARDEN_CRATE)
  bucket: { x: WELL.x + 1.95, z: WELL.z - 0.8 },   // galleda a terra
  stone: { x: -15.9, z: -11.7 },        // pedra solta del mur nord (davant, a la banda del jardí); el rasclet és just al costat
  bucketRestY: 0.83, bucketLowY: -3.9, ropeTopY: 1.95, ropeCutY: 1.0,
  timing: { down: 2.4, hold: 1.0, up: 2.6 },
};

// Textos (català, sense xifres: la font del joc no té el zero)
export const PUZZLE_TEXT = {
  note: 'Un paper humit, amb lletra tremolosa: «La galleda va al pou, i la clau torna on l\'aigua no arriba. El pany és sota l\'ull del rasclet.»',
  bucket: 'Una galleda de fusta, podrida però sencera. Encara aguantaria aigua.',
  wellEmpty: 'El pou és fondíssim. Del travesser penja una corda amb l\'extrem tallat: hi falta alguna cosa per lligar-hi.',
  tie: 'Lligues la galleda a la corda amb un nus ben fet.',
  lower: 'Deixes anar la corda. La galleda s\'enfonsa a la foscor... i es sent un plof molt avall.',
  lowerAgain: 'Tornes a baixar la galleda. No hi ha res més, només el soroll de l\'aigua.',
  fished: 'La galleda torna a pujar amb alguna cosa dins: una clau de ferro, verda de verdet.',
  key: 'Has agafat una clau de ferro. Al cap té gravat un rasclet molt petit.',
  stone: 'Una pedra del mur que balla. Darrere hi ha un forat amb forma de pany, ple de rovell.',
  open: 'La clau gira amb un clic sord. Dins el mur alguna cosa pesada s\'enfonsa, i un tros de paret baixa lentament cap a terra.',
  diary: 'Diari del jardiner: «Ho vaig amagar tot aquí baix perquè ell no ho trobés. Cada nit sento una cadira que rasca el terra, allà sota, sota el pou. Qui llegeixi això: no tornis a obrir mai la porta de les rodes.»',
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
  for (const t of GARDEN_TREES) add(t.id, { type: 'circle', cx: t.visual.center.x, cz: t.visual.center.z, radius: t.visual.trunkRadius + 0.14 });
  const C = CHAMBER;
  for (const w of C.walls) add(w.id, { type: 'rect', xMin: w.xMin, xMax: w.xMax, zMin: w.zMin, zMax: w.zMax });
  add('GAR-DOOR', { type: 'rect', xMin: C.door.xMin, xMax: C.door.xMax, zMin: C.door.zMin, zMax: C.door.zMax });   // el tros de mur (s'apaga quan ha baixat)
  add(C.table.id, { type: 'rect', xMin: C.table.xMin, xMax: C.table.xMax, zMin: C.table.zMin, zMax: C.table.zMax });
  add(C.shelf.id, { type: 'rect', xMin: C.shelf.xMin, xMax: C.shelf.xMax, zMin: C.shelf.zMin, zMax: C.shelf.zMax });
  add(C.sacks.id, { type: 'circle', cx: C.sacks.x, cz: C.sacks.z, radius: C.sacks.r });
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
  interact: { x: -55.4, z: -18, range: 1.6 },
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
  approach: 0.8, climbRoom: 3.2, fadeOut: 0.7, blackHold: 0.6, fadeIn: 0.8, climbWell: 3.4, outFade: 0.55, outHold: 0.45, outIn: 0.9,
  roomEyeStart: -3.3, roomEyeEnd: -2.4, wellEyeStart: -2.4, wellEyeEnd: -0.35,
  boomLead: 0.12,        // s: des que comença la darrera foscor (i el so del cop) fins que apareix l'escala. Ajusta-ho al moment del «boom» dins finale-cop.mp3
  rungEvery: 0.32,       // m: una clapa metàl·lica per cada travesser
};

// Llum d'ambient EXTRA només durant la cadira i el monjo (una sola PointLight de la sala, apagada la resta del temps): perquè es vegin les siluetes.
export const FINALE_LIGHT = { color: 0x9aa4b8, intensity: 4.2, distance: 10, decay: 1.5, x: -51.9, y: -3.1, z: -18 };

// Fitxers de so de la seqüència (public/audio/). Si falten o encara no han carregat, sona una síntesi de reserva (cryptSounds) i el joc funciona igual.
//   intriga 1 i 2: sonen SEGUITS (la 2 comença quan acaba la 1) des que s'inicia la cinemàtica; curt: al començament de cada foscor;
//   cop: el «cinematic boom» comença amb la foscor final i l'escala apareix FINALE_TIMING.boomLead segons més tard: posa-hi els segons que passen des de l'inici del fitxer fins al cop (0,12 = sona de seguida).
export const FINALE_FILES = { finaleIntriga1: 'finale-intriga-1.mp3', finaleCurt: 'finale-curt.mp3', finaleCop: 'finale-cop.mp3' };
export const FINALE_AUDIO = {
  chain: ['finaleIntriga1'], chainFallbackSeconds: 3.2,
  onBlackout: ['black1', 'black2'], short: 'finaleCurt', boom: 'finaleCop',
  vol: { finaleIntriga1: 1, finaleIntriga2: 1, finaleCurt: 1, finaleCop: 1 },
  fallback: { finaleIntriga1: 'intrigue', finaleIntriga2: 'intrigue2', finaleCurt: 'sting', finaleCop: 'boom' },
};

export const FINALE_TEXT = {
  climb: 'E - pujar per l\'escala',
  blocked: 'Encara no.',
};

// Zona (rectangle) del jardí per a la validació de partides (saveGame): només s'hi pot ser si la seqüència s'ha acabat.
export const GARDEN_ZONE = { xMin: GARDEN.clos.xMin, xMax: GARDEN.clos.xMax, zMin: GARDEN.clos.zMin, zMax: GARDEN.clos.zMax };

// Arbres del bosc que NO han de ser dins el jardí ni dins la cambra (ni amb la copa per sobre): es salten en construir l'anell (village.js). Els arbres secs del jardí (GARDEN_TREES) es queden.
const ZONES = [GARDEN.clos, CHAMBER.outer];
export function gardenClearsTree(x, z, kind, v) {
  const r = treeParams(kind, v).crownR + 0.3;
  return ZONES.some((a) => x > a.xMin - r && x < a.xMax + r && z > a.zMin - r && z < a.zMax + r
    && Math.hypot(Math.max(a.xMin - x, 0, x - a.xMax), Math.max(a.zMin - z, 0, z - a.zMax)) < r);
}
export const inChamber = (x, z) => x > CHAMBER.interior.xMin && x < CHAMBER.interior.xMax && z > CHAMBER.interior.zMin && z < CHAMBER.interior.zMax;
