// Anàlisi de l'espai transitable (Fase N): flood fill amb les col·lisions reals. Ús: node tools/analitza-bosc.mjs
import * as L from '../src/world/layout.js';
import { buildColliders, isPositionFree } from '../src/player/collisions.js';
const cols = [...buildColliders({ BUILDINGS: L.BUILDINGS, WALLS: L.WALLS, PROPS: L.PROPS, FURNITURE: L.FURNITURE, STAIRS: L.STAIRS }),
  ...buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CEM_WALLS: L.CEM_WALLS, CEM_PROPS: L.CEM_PROPS })];
const R = 0.35, STEP = 0.5, HALF = 100; const N = HALF * 2 / STEP;
const idx = (x, z) => [Math.round((x + HALF) / STEP), Math.round((z + HALF) / STEP)];
const seen = new Uint8Array(N * N); const q = []; const [sx, sz] = idx(L.PLAYER.start.x, L.PLAYER.start.z); q.push(sx, sz); seen[sz * N + sx] = 1;
let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, edge = false, n = 0;
while (q.length) { const ix = q.shift(), iz = q.shift(); const x = ix * STEP - HALF, z = iz * STEP - HALF; n++;
  minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); if (ix <= 1 || iz <= 1 || ix >= N - 2 || iz >= N - 2) edge = true;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const jx = ix + dx, jz = iz + dz; if (jx < 0 || jz < 0 || jx >= N || jz >= N || seen[jz * N + jx]) continue;
    if (isPositionFree(jx * STEP - HALF, jz * STEP - HALF, R, cols)) { seen[jz * N + jx] = 1; q.push(jx, jz); } } }
console.log(JSON.stringify({ colliders: cols.length, reachableCells: n, areaM2: n * STEP * STEP, bbox: { minX, maxX, minZ, maxZ }, toquenLimitDelMon: edge }));
let cx0 = 1e9, cx1 = -1e9, cz0 = 1e9, cz1 = -1e9; for (const c of cols) if (c.xMin !== undefined) { cx0 = Math.min(cx0, c.xMin); cx1 = Math.max(cx1, c.xMax); cz0 = Math.min(cz0, c.zMin); cz1 = Math.max(cz1, c.zMax); }
console.log('bbox de tots els obstacles:', JSON.stringify({ cx0, cx1, cz0, cz1 }));
