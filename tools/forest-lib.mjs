// Anàlisi compartida pel generador i les proves del bosc (Fase N): col·lisions reals → exterior del poble i distàncies.
import * as L from '../src/world/layout.js';
import { buildColliders, isPositionFree, clearance } from '../src/player/collisions.js';
export const COLS = [...buildColliders({ BUILDINGS: L.BUILDINGS, WALLS: L.WALLS, PROPS: L.PROPS, FURNITURE: L.FURNITURE, STAIRS: L.STAIRS }),
  ...buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CEM_WALLS: L.CEM_WALLS, CEM_PROPS: L.CEM_PROPS })]
  .filter((c) => !(L.D4_REMOVED_COLLIDERS || []).includes(c.id));
// Fase Q: el pou de l'escala de la cripta (parets visibles a la superfície) també és un obstacle: un pi hi havia crescut a dins.
COLS.push(...buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CRYPT_WALLS: L.CRYPT_WALLS.filter((w) => w.id.startsWith('CR-SH') || w.id === 'CR-BOX-N') }));
export const PLAYER_R = L.PLAYER.collisionRadius;
export const START = L.PLAYER.start;
// distància mínima (m) de (x,z) a la superfície de qualsevol obstacle (≤ 0 dins). Només nivell terra (els colliders de planta alta no compten fora).
export function distToObstacles(x, z) { let d = Infinity; for (const c of COLS) { const k = clearance(x, z, c); if (k < d) d = k; } return d; }
// Quadrícula: free[i] = el jugador (radi 0,35) hi cap; flood des d'un punt → conjunt accessible.
export function makeGrid(half = 110, step = 0.5) {
  const n = Math.round(half * 2 / step); const free = new Uint8Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) free[iz * n + ix] = isPositionFree(ix * step - half, iz * step - half, PLAYER_R, COLS) ? 1 : 0;
  const at = (x, z) => { const ix = Math.round((x + half) / step); const iz = Math.round((z + half) / step); return ix < 0 || iz < 0 || ix >= n || iz >= n ? -1 : iz * n + ix; };
  const flood = (seeds) => { const seen = new Uint8Array(n * n); const q = []; for (const [x, z] of seeds) { const i = at(x, z); if (i >= 0 && free[i] && !seen[i]) { seen[i] = 1; q.push(i); } }
    for (let h = 0; h < q.length; h++) { const i = q[h]; const ix = i % n; const iz = (i - ix) / n; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const jx = ix + dx; const jz = iz + dz; if (jx < 0 || jz < 0 || jx >= n || jz >= n) continue; const j = jz * n + jx; if (free[j] && !seen[j]) { seen[j] = 1; q.push(j); } } } return seen; };
  return { n, half, step, free, at, flood };
}
// Conjunt EXTERIOR (accessible des de fora del poble) i conjunt JUGABLE (des de l'inici i des del cementiri).
export function analyse() {
  const g = makeGrid(); const ext = g.flood([[-109, -109], [109, 109], [-109, 109], [109, -109]]); const play = g.flood([[START.x, START.z], [16, -22]]);
  return { ...g, ext, play };
}
