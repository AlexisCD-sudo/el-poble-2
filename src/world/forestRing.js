// =====================================================================
// EL POBLE — ANELL DE BOSC (Fase N): regles i mides dels arbres que envolten el poble
// =====================================================================
// Mòdul PUR (sense three). Les POSICIONS són dades fixes (forestRingData.js, generades per tools/genera-bosc.mjs a partir de les col·lisions reals del poble i comprovades
// per tools/test-fase-n.js); aquí hi ha el que comparteixen el generador, el constructor (village.js) i les proves: els tipus d'arbre i les seves mides.
// Estil: el mateix dels arbres de darrere de la reixa (buildForest): pins foscos amb tronc d'escorça, arbres morts i mates; amb 3 nivells de detall segons la distància.
// =====================================================================
export const KINDS = { PINE: 0, PINE_MID: 1, CONE_FAR: 2, DEAD: 3, BUSH: 4 };
export const RING = {
  cell: 36,                 // m: els arbres es fusionen en malles per cel·la (permet el frustum culling)
  nearMax: 22, midMax: 40, farMax: 62,   // distància (m) a l'obstacle més proper: detall alt / mitjà / baix. La boira acaba de tapar-ho a ~50 m.
  spacing: { near: 3.3, mid: 4.0, far: 4.8 },
  southForest: { xMin: -26, xMax: 26, zMin: 29, zMax: 62 },   // l'antic bosc de darrere de la reixa (buildForest): no es toca ni s'hi afegeix res
  clearance: 0.6,           // m entre la copa i qualsevol obstacle
};

// Mides d'un arbre a partir del tipus i d'un enter v (0–255) guardat a les dades. `crownR` = radi màxim de la copa (per a les regles de col·lisió).
export function treeParams(kind, v) {
  const t = v / 255; const f = ((v * 37) % 101) / 100;
  switch (kind) {
    case KINDS.PINE: { const h = 6.5 + t * 5.5; return { h, trunkR: 0.16 + f * 0.14, crownR: 1.9 * (h / 9), cones: 4, rot: f * 6 }; }
    case KINDS.PINE_MID: { const h = 7 + t * 4; return { h, trunkR: 0.2, crownR: 1.75 * (h / 9), cones: 2, rot: f * 6 }; }
    case KINDS.CONE_FAR: { const h = 8 + t * 5; return { h, trunkR: 0, crownR: 1.55 * (h / 9), cones: 1, rot: f * 6 }; }
    case KINDS.DEAD: { const h = 4 + t * 3; return { h, trunkR: 0.12 + f * 0.1, crownR: 2.3, branches: 4 + Math.floor(f * 3), rot: f * 6 }; }
    default: return { h: 0.7 + t * 0.6, trunkR: 0, crownR: 0.5 + f * 0.5, rot: f * 6 };   // BUSH
  }
}
export function cellKey(x, z) { return `${Math.floor(x / RING.cell)},${Math.floor(z / RING.cell)}`; }
