// Generador de l'anell de bosc (Fase N). Ús: node tools/genera-bosc.mjs  → escriu src/world/forestRingData.js
// Determinista (llavor fixa). Cada arbre: [x, z, tipus, v]. Regles: només a l'EXTERIOR del poble (conjunt accessible des de fora), mai dins l'espai jugable,
// la copa a ≥ RING.clearance de qualsevol obstacle, fora de l'antic bosc del sud, separació mínima segons el nivell de detall.
import fs from 'node:fs';
import { KINDS, RING, treeParams } from '../src/world/forestRing.js';
import { analyse, distToObstacles } from './forest-lib.mjs';
const SEED = 20261202;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r = rng(SEED); const A = analyse();
const inSouth = (x, z) => { const s = RING.southForest; return x >= s.xMin - 2 && x <= s.xMax + 2 && z >= s.zMin - 2 && z <= s.zMax + 2; };
const trees = []; const hash = new Map(); const CS = 8;
const hk = (x, z) => `${Math.floor(x / CS)},${Math.floor(z / CS)}`;
function farEnough(x, z, sp) { const cx = Math.floor(x / CS); const cz = Math.floor(z / CS); const k = Math.ceil(sp / CS);
  for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) for (const t of hash.get(`${cx + i},${cz + j}`) || []) if (Math.hypot(t[0] - x, t[1] - z) < sp) return false; return true; }
function pickKind(band) { const q = r(); if (band === 'near') return q < 0.58 ? KINDS.PINE : q < 0.76 ? KINDS.DEAD : q < 0.88 ? KINDS.BUSH : KINDS.PINE_MID;
  if (band === 'mid') return q < 0.78 ? KINDS.PINE_MID : q < 0.9 ? KINDS.PINE : KINDS.DEAD; return q < 0.95 ? KINDS.CONE_FAR : KINDS.PINE_MID; }
const X0 = -80, X1 = 93, Z0 = -98, Z1 = 94; let attempts = 0;
for (; attempts < 600000; attempts++) {
  const x = Math.round((X0 + r() * (X1 - X0)) * 10) / 10; const z = Math.round((Z0 + r() * (Z1 - Z0)) * 10) / 10;
  if (inSouth(x, z)) continue; const i = A.at(x, z); if (i < 0 || !A.ext[i]) continue;
  const dv = distToObstacles(x, z); if (dv > RING.farMax) continue; const band = dv < RING.nearMax ? 'near' : dv < RING.midMax ? 'mid' : 'far';
  const sp = RING.spacing[band]; if (!farEnough(x, z, sp)) continue;
  const kind = pickKind(band); let v = -1;
  for (let k = 0; k < 8; k++) { const vv = Math.floor(r() * 256); if (dv >= treeParams(kind, vv).crownR + RING.clearance) { v = vv; break; } }
  if (v < 0) { const vv = 0; if (dv >= treeParams(kind, vv).crownR + RING.clearance) v = vv; }   // l'arbre més petit del tipus
  if (v < 0) continue;
  const t = [x, z, kind, v]; trees.push(t); const k = hk(x, z); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(t);
}
trees.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const counts = {}; for (const t of trees) counts[t[2]] = (counts[t[2]] || 0) + 1;
const rows = []; for (let i = 0; i < trees.length; i += 6) rows.push('  ' + trees.slice(i, i + 6).map((t) => `[${t[0]},${t[1]},${t[2]},${t[3]}]`).join(',') + ',');
fs.writeFileSync(new URL('../src/world/forestRingData.js', import.meta.url), `// GENERAT per tools/genera-bosc.mjs (Fase N) — NO s'edita a mà. Cada arbre: [x, z, tipus, v] (vegeu forestRing.js). Es regenera amb: node tools/genera-bosc.mjs\nexport const FOREST_RING = {\n  seed: ${SEED}, count: ${trees.length},\n  trees: [\n${rows.join('\n')}\n  ],\n};\n`);
console.log(JSON.stringify({ trees: trees.length, perTipus: counts, intents: attempts }));
