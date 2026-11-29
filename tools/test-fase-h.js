// Fase H — poliment visual: geometria pura i comprovacions de text (sense Three.js real: l'aspecte final s'ha de mirar al joc)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as LAYOUT from '../src/world/layout.js';
import { CHEST_LID, lidProfile } from '../src/world/chestLid.js';
import { MAUSOLEUM, BELL_RELIEF } from '../src/world/mausoleumData.js';
import { BELFRY } from '../src/world/belfryData.js';
import { CRYPT_BRAZIERS, BRAZIER, BELFRY_SCONCE } from '../src/world/lightPoints.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0; let fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FALLA:', m); } };

// ===== A. Arca de la casa est: la tapa no desapareix dins de la paret ni travessa el cos =====
{ const chs = LAYOUT.FURNITURE.find((q) => q.id === 'B-CHS'); const f = chs.visual.footprint; const hb = LAYOUT.BUILDINGS.find((b) => b.id === 'HB'); const wallFace = hb.visual.interior ? hb.visual.interior.footprint.xMax : 11.6;
  ok(Math.abs(f.xMax - wallFace) < 1e-9, `A1 l'arca toca la paret est (x = ${wallFace})`);
  ok(CHEST_LID.setback >= CHEST_LID.thickness + 0.01, 'A2 la frontissa és prou lluny de la paret (≥ gruix + 1 cm)');
  // Prova de l'error original: frontissa a la paret i 95° → tota la tapa dins del mur
  const old = lidProfile(f, 1, { ...CHEST_LID, setback: 0, openDeg: 95 }); ok(old.every(([x]) => x > wallFace - 1e-9), 'A3 (control) amb la geometria antiga la tapa oberta queda DINS la paret: reprodueix l\'error');
  let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity; let intrusion = 0; let wallHit = 0;
  const batten = { xMin: f.xMax - CHEST_LID.setback, xMax: f.xMax - 0.05, yMin: 0.35, yMax: 0.4 };           // llistó fix del darrere (village.js)
  const body = { xMin: f.xMin, xMax: f.xMax, yMax: 0.4 };                                                      // el cos arriba a y = 0,4
  for (let p = 0; p <= 1.0001; p += 0.02) {
    const q = lidProfile(f, Math.min(1, p));                                                                    // quadrilàter [a, b, c, d]
    for (let u = 0; u <= 1; u += 0.05) for (let v = 0; v <= 1; v += 0.05) {                                    // mostra el perfil de la tapa (bilineal)
      const x = (1 - u) * ((1 - v) * q[0][0] + v * q[3][0]) + u * ((1 - v) * q[1][0] + v * q[2][0]); const y = (1 - u) * ((1 - v) * q[0][1] + v * q[3][1]) + u * ((1 - v) * q[1][1] + v * q[2][1]);
      maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      if (x > wallFace - CHEST_LID.wallClearance + 1e-9) wallHit++;
      if (x > batten.xMin + 1e-6 && x < batten.xMax - 1e-6 && y > batten.yMin + 1e-6 && y < batten.yMax - 1e-6) intrusion++;
      if (y < body.yMax - 1e-6 && x > body.xMin && x < body.xMax && p > 0) intrusion++;
    } }
  ok(wallHit === 0, `A4 la tapa mai no entra a la paret (x màx. ${maxX.toFixed(3)} < ${wallFace})`);
  ok(intrusion === 0, `A5 la tapa no travessa el cos ni el llistó (${intrusion} punts a dins)`);
  ok(minY >= CHEST_LID.rimY - 1e-9, `A6 la tapa mai no baixa de la vora (y mín. ${minY.toFixed(3)})`);
  ok(maxY >= 0.9, `A7 oberta, la tapa és ben visible i dreta (cim a y = ${maxY.toFixed(2)})`);
  const closed = lidProfile(f, 0); ok(Math.abs(closed[0][0] - f.xMin) < 1e-9 && Math.abs(closed[1][0] - (f.xMax - CHEST_LID.setback)) < 1e-9, 'A8 tancada, la tapa cobreix de la vora davantera fins al llistó');
  const village = read('src/world/village.js');
  ok(/CHEST_LID\.openDeg/.test(village) && !/95 \* Math\.PI/.test(village) && /lidPivot\.position\.set\(f\.xMax - CHEST_LID\.setback/.test(village), 'A9 village.js usa la nova frontissa i els 90°');
  ok(/gameplay\.containers\[id\]\.progress\(\)/.test(read('src/main.js')), 'A10 main.js segueix passant el progrés als contenidors (no tocat)'); }

// ===== B. Relleu de les tres campanes darrere del pedestal (mausoleu) =====
{ const R = BELL_RELIEF; const I = MAUSOLEUM.interior; const P = MAUSOLEUM.pedestal;
  const ws = R.bells.map((e) => e.w * R.scale); const total = ws.reduce((a, v) => a + v, 0) + R.gap * (ws.length - 1);
  ok(R.bells.length === 3 && R.bells.map((e) => e.id).join() === 'small,large,medium', 'B1 tres campanes, ordre petita, gran, mitjana (el mateix que la façana)');
  ok(R.x - total / 2 > I.xMin + 0.2 && R.x + total / 2 < I.xMax - 0.2, `B2 el relleu (${total.toFixed(2)} m) cap dins de la paret nord`);
  const hs = R.bells.map((e) => e.h * R.scale); ok(R.y - Math.max(...hs) / 2 > P.height - 0.1 && R.y + 0.56 < MAUSOLEUM.height - 0.1, 'B3 el relleu queda per sobre del pedestal i sota el sostre');
  const bb = BELFRY.bells; const byId = (id) => bb.find((q) => q.id.toLowerCase().includes(id)) || null;
  const hh = bb.map((q) => q.height); const rel = R.bells.map((e) => e.h); const k = hh[0] / rel[0];
  const cmp = (a, b) => Math.abs(a - b) < 0.12; // la proporció d'alçades coincideix amb la dels bronzes del campanar (petita/gran/mitjana)
  const order = [...bb].sort((a, c) => a.height - c.height).map((q) => q.height);
  ok(cmp(Math.min(...rel) / Math.max(...rel), order[0] / order[2]) && cmp(rel[2] / rel[1], order[1] / order[2]), 'B4 proporcions relatives iguals a les campanes del campanar');
  const v = read('src/world/village.js');
  ok(/BELL_RELIEF/.test(v) && /facing: 'south', w, h: hh, y: BR\.y - hh \/ 2/.test(v), 'B5 village.js dibuixa el relleu a la paret nord');
  ok(!/\bnew Set\(\[.*campan/.test(v), 'B6 sense efectes secundaris'); void k; void byId; }

// ===== C. Llums visibles: braseres de la cripta i cadell del campanar (sense PointLights nous) =====
{ const C = LAYOUT.CRYPT; const rooms = Object.values(C.rooms).map((r) => r.rect);
  const inside = (q) => rooms.some((r) => q.x > r.xMin + 0.3 && q.x < r.xMax - 0.3 && q.z > r.zMin + 0.3 && q.z < r.zMax - 0.3);
  ok(CRYPT_BRAZIERS.length >= 3 && CRYPT_BRAZIERS.every(inside), 'C1 totes les braseres són dins una sala de la cripta, a >30 cm de les parets');
  ok(CRYPT_BRAZIERS.every((q) => !(q.x > -0.8 && q.x < 0.8 && q.z > -30.4 && q.z < -30)), 'C2 cap braser no bloqueja el pas antecambra → sala');
  ok(CRYPT_BRAZIERS.every((q) => C.candles.every((c) => Math.hypot(c.x - q.x, c.z - q.z) > 0.7)), 'C3 les braseres no se superposen a cap espelma');
  const slabs = [[-4.7, -33.6], [-4.7, -31.6], [1.95, -33.8]]; ok(CRYPT_BRAZIERS.every((q) => slabs.every(([sx, sz]) => !(Math.abs(q.x - sx) < 0.4 + BRAZIER.bowlR && Math.abs(q.z - sz) < 0.95 + BRAZIER.bowlR))), 'C4 cap braser no se superposa a les lloses gravades');
  ok(CRYPT_BRAZIERS.every((q) => Math.hypot(q.x - C.sarcophagus.interact.x, q.z - C.sarcophagus.interact.z) > 1.0), 'C5 el braser no tapa el sarcòfag');
  const S = BELFRY_SCONCE; const D = BELFRY.door;
  ok(S.z < D.zMin - 0.3 || S.z > D.zMax + 0.3, `C6 el cadell (z ${S.z}) és fora de l'obertura de la porta (z ${D.zMin}…${D.zMax}) i de la zona on oscil·la la fulla`);
  ok(S.projection <= 0.3 && S.y > 1.5 && S.y < 2.4, 'C7 cadell: sobresurt ≤ 30 cm i és a l\'alçada d\'una torxa');
  const v = read('src/world/village.js');
  ok(/brazier\(bd, br\.x, FY, br\.z, flames\)/.test(v) && /belfrySconce\(sb, flames\)/.test(v), 'C8 village.js construeix braseres i cadell');
  ok(!/new THREE\.PointLight/.test(read('src/world/lightPoints.js')), 'C9 lightPoints.js no crea llums reals');
  const pl = (v.match(/new THREE\.PointLight/g) || []).length; ok(pl === 6, `C10 PointLights a village.js idèntics als d'abans de la fase (6; ara ${pl})`); }

// ===== D. Mausoleu: parets interiors que brillaven/parpellejaven (z-fighting de cares coplanars) =====
{ const M = MAUSOLEUM; const I = M.interior; const D = M.door; const L = 0.02; const v = read('src/world/village.js');
  // La paret de la façana té la cara interior a z = D.zMin (mira al nord). El folre fosc NO pot tenir la seva cara nord a la mateixa z.
  ok(Math.abs(I.zMax - D.zMin) < 1e-9, 'D1 (context) la cara interior de la paret sud és a z = I.zMax = D.zMin');
  ok(/zMin: D\.zMin - L, zMax: D\.zMin \}, dk\(MAU_DARK\.wall\)\); \/\/ façana per dins/.test(v) && /zMin: D\.zMin - L, zMax: D\.zMin \}, dk\(MAU_DARK\.wall\)\);\s+\/\/ llinda per dins/.test(v), 'D2 folre de façana i de llinda a dins de la sala (z −29,62…−29,60), no coplanar amb la paret');
  ok(!/zMin: D\.zMin, zMax: D\.zMin \+ L \}, dk\(MAU_DARK\.wall\)\)/.test(v), 'D3 ja no queda cap folre amb la cara a z = D.zMin (control: la versió antiga fallava)');
  ok(/xMin: xw \+ 0\.02, xMax: xw \+ 0\.04/.test(v) && !/xMin: xw, xMax: xw \+ 0\.02, yMin: y - chan/.test(v), `D4 els solcs de la paret oest no són coplanars amb el folre (x ${I.xMin + L})`); }

console.log(`Fase H: ${pass} correctes, ${fail} fallides`); process.exit(fail ? 1 : 0);
