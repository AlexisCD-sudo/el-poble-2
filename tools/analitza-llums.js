// =====================================================================
// ANÀLISI DE LA IL·LUMINACIÓ DELS INTERIORS (Fase L)   node tools/analitza-llums.js
// =====================================================================
// Model numèric (NO és una captura): calcula, per a cada interior, quanta llum arriba al terra i a les parets amb les fórmules de Three.js
// (llum hemisfèrica + lluna + PointLight amb `distance` i `decay` 2) i la converteix en una «lluminositat de pantalla» D (0–1, sRGB) per a
// una superfície fosca (albedo 0,10). Serveix per COMPARAR valors (abans/després) i per detectar racons sense llum o zones cremades;
// l'aspecte real s'ha de validar al navegador. Les llums no fan ombra al joc (cap shadowMap) i el model tampoc.
// Imprimeix: p10 (els racons més foscos), mediana, p90 (zones properes a la llum) i % de terra massa fosc (D < LIMIT).
// =====================================================================
import * as L from '../src/world/layout.js';
import { MAUSOLEUM } from '../src/world/mausoleumData.js';
import { BELFRY, belfryLightPlan } from '../src/world/belfryData.js';
import { ART_WORLD, LEGACY_WORLD, LIGHT_TUNING, IDENTITY_TUNING } from '../src/world/artDirection.js';

export const ALBEDO = 0.10;      // superfície fosca típica (fusta/pedra fosca) en lineal
export const LIMIT = 0.20;       // D per sota d'aquest valor = «costa veure-ho»
const lin = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const srgb = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const norm = (v) => { const m = Math.hypot(...v); return v.map((x) => x / m); };
const MOON_DIR = norm([-20, 40, 10]);
const WARM = 0xffb468;

// Irradiància (lluminància relativa) en un punt amb normal n.
function irradiance(p, n, amb, lights) {
  let e = 0;
  const t = 0.5 + 0.5 * n[1]; e += lum(amb.sky.map((s, i) => amb.ground[i] + (s - amb.ground[i]) * t)) * amb.hemi;       // HemisphereLight
  if (amb.moon) e += Math.max(0, n[0] * MOON_DIR[0] + n[1] * MOON_DIR[1] + n[2] * MOON_DIR[2]) * amb.moon * lum(lin(amb.moonColor));   // DirectionalLight
  for (const l of lights) {
    const dv = [l.x - p[0], l.y - p[1], l.z - p[2]]; const d = Math.hypot(...dv); if (d < 1e-6) continue;
    const cos = Math.max(0, (dv[0] * n[0] + dv[1] * n[1] + dv[2] * n[2]) / d); if (!cos) continue;
    let att = 1 / Math.max(d ** 2, 0.01); if (l.distance > 0) att *= Math.max(0, Math.min(1, 1 - (d / l.distance) ** 4)) ** 2;   // decay 2 amb abast
    e += l.intensity * att * cos * lum(lin(l.color || WARM));
  }
  return e;
}
const disp = (e) => srgb((ALBEDO * e) / Math.PI);
const AMB_SURF = (plan) => ({ sky: lin(plan.hemi.sky), ground: lin(plan.hemi.ground), hemi: plan.hemi.intensity, moon: plan.moon.intensity, moonColor: plan.moon.color });
const AMB_DEEP = () => ({ sky: lin(L.CRYPT.ambient.hemiSkyDeep), ground: lin(L.CRYPT.ambient.hemiGroundDeep), hemi: L.CRYPT.ambient.hemiDeep, moon: 0, moonColor: 0 });

function grid(r, step = 0.3) { const pts = []; for (let x = r.xMin + step / 2; x < r.xMax; x += step) for (let z = r.zMin + step / 2; z < r.zMax; z += step) pts.push([x, z]); return pts; }
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
function stats(vals) { return { p10: pct(vals, 0.1), med: pct(vals, 0.5), p90: pct(vals, 0.9), max: Math.max(...vals), dark: vals.filter((v) => v < LIMIT).length / vals.length }; }

// Les llums d'un interior segons el conjunt de factors `tun` (id → {i,d,dx,dy,dz}).
function houseLights(tun, ids) {
  return L.INTERIOR_LIGHTS.filter((l) => ids.includes(l.id)).map((l) => { const t = tun[l.id] || IDENTITY_TUNING; return { x: l.x + t.dx, y: l.y + t.dy, z: l.z + t.dz, intensity: l.intensity * t.i, distance: l.distance * t.d, color: WARM }; });
}
function churchLight(tun) {
  const it = L.BUILDINGS.find((b) => b.id === 'CH-N').visual.interior.footprint; const t = tun.CHURCH || IDENTITY_TUNING;
  return [{ x: 0 + t.dx, y: 1.5 + t.dy, z: it.zMin + 1.9 + t.dz, intensity: 10 * t.i, distance: 9 * t.d, color: WARM }];
}

// Defineix cada interior: { nom, rect, floorY, ceilY, amb, lightsAt(p) → llums que hi actuen }.
export function interiors(plan, tun) {
  const S = AMB_SURF(plan); const D = AMB_DEEP(); const out = [];
  const bi = (id) => L.BUILDINGS.find((b) => b.id === id).visual.interior;
  for (const [id, lid] of [['HA', 'L-HA'], ['HB', 'L-HB']]) { const r = bi(id).footprint; out.push({ nom: `Casa ${id[1]}`, rect: r, floorY: 0, ceilY: bi(id).ceilingY, amb: S, lightsAt: () => houseLights(tun, [lid]) }); }
  { const i = bi('HC'); out.push({ nom: 'Casa C (planta baixa)', rect: i.footprint, floorY: 0, ceilY: i.ceilingY, amb: S, lightsAt: () => houseLights(tun, ['L-HC0', 'L-HC1']) });
    out.push({ nom: 'Casa C (pis superior)', rect: i.footprint, floorY: i.upper.floorY, ceilY: i.upper.ceilingY, amb: S, lightsAt: () => houseLights(tun, ['L-HC0', 'L-HC1']) }); }
  out.push({ nom: 'Església (nau)', rect: bi('CH-N').footprint, floorY: 0, ceilY: 7, amb: S, lightsAt: () => churchLight(tun) });
  { const t = tun.MAU || IDENTITY_TUNING; const M = MAUSOLEUM; const li = (z) => [{ x: 15.0 + t.dx, y: (z < -31.7 ? M.light.chamber.y : M.light.hall.y) + t.dy, z: (z < -31.7 ? M.light.chamber.z : M.light.hall.z) + t.dz, intensity: M.light.intensity * t.i, distance: M.light.distance * t.d, color: M.light.color }];
    out.push({ nom: 'Mausoleu (sala)', rect: { xMin: M.interior.xMin, xMax: M.interior.xMax, zMin: M.hall.zMin, zMax: M.hall.zMax }, floorY: 0, ceilY: M.height, amb: S, lightsAt: () => li(-30.6) });
    out.push({ nom: 'Mausoleu (cambra)', rect: { xMin: M.interior.xMin, xMax: M.interior.xMax, zMin: M.chamber.zMin, zMax: M.chamber.zMax }, floorY: 0, ceilY: M.height, amb: S, lightsAt: () => li(-32.7) }); }
  { const C = L.CRYPT; const t = tun.CRYPT || IDENTITY_TUNING; const spots = C.lights; const mk = (s) => ({ x: s.x + t.dx, y: s.y + t.dy, z: s.z + t.dz, intensity: C.light.intensity * t.i, distance: C.light.distance * t.d, color: C.light.color });
    for (const [k, r] of Object.entries(C.rooms)) out.push({ nom: `Cripta: ${r.name}`, rect: r.rect, floorY: C.floorY, ceilY: r.ceilingY, amb: D, lightsAt: (p) => { let b = spots[0]; let bd = 1e9; for (const s of spots) { const d = Math.hypot(s.x - p[0], s.z - p[1]); if (d < bd) { bd = d; b = s; } } return [mk(b)]; } });
    out.push({ nom: 'Cripta: escala', rect: { xMin: -0.9, xMax: 0.9, zMin: -26.7, zMax: -22.2 }, floorY: -1.6, ceilY: 0, amb: D, lightsAt: () => [mk(spots[0])] }); }
  { const B = BELFRY; const S2 = B.stair; const t = tun.BEL || IDENTITY_TUNING;
    for (const feet of [0, 3.5, 7]) { const pl = belfryLightPlan(B, S2.cx, S2.cz, feet, true); const li = [{ x: S2.cx + t.dx, y: pl.y + t.dy, z: S2.cz + t.dz, intensity: pl.intensity * t.i, distance: pl.distance * t.d, color: pl.k > 0.5 ? pl.warmColor : pl.coldColor }];
      out.push({ nom: `Campanar (peus a y=${feet})`, rect: B.tower.interior, floorY: feet, ceilY: feet + 2.6, amb: S, lightsAt: () => li }); } }
  return out;
}

export function analyse(plan, tun) {
  return interiors(plan, tun).map((it) => {
    const floor = []; const walls = []; const r = it.rect; const cy = it.floorY + 1.2;
    for (const p of grid(r)) { const ls = it.lightsAt(p); floor.push(disp(irradiance([p[0], it.floorY, p[1]], [0, 1, 0], it.amb, ls))); }
    for (const p of grid(r, 0.5)) {   // parets: un punt a 0,1 m de cada paret, normal cap a dins
      for (const [q, n] of [[[r.xMin + 0.1, p[1]], [1, 0, 0]], [[r.xMax - 0.1, p[1]], [-1, 0, 0]], [[p[0], r.zMin + 0.1], [0, 0, 1]], [[p[0], r.zMax - 0.1], [0, 0, -1]]]) {
        if (q[0] < r.xMin || q[0] > r.xMax || q[1] < r.zMin || q[1] > r.zMax) continue; walls.push(disp(irradiance([q[0], cy, q[1]], n, it.amb, it.lightsAt(q))));
      }
    }
    return { nom: it.nom, floor: stats(floor), wall: stats(walls) };
  });
}


// Llum que «s'escapa» cap a fora: les llums no fan ombra, així que una llum d'interior il·lumina també el terra del carrer prop de les parets.
// Retorna, per a cada edifici, el D màxim del terra exterior (a ≤ 3 m de la façana) i l'ambient exterior, per veure si la taca és discreta.
export function leak(plan, tun) {
  const S = AMB_SURF(plan); const res = []; const bi = (id) => L.BUILDINGS.find((b) => b.id === id).visual.footprint;
  const sets = [['Cases A', 'HA', () => houseLights(tun, ['L-HA'])], ['Cases B', 'HB', () => houseLights(tun, ['L-HB'])], ['Casa C', 'HC', () => houseLights(tun, ['L-HC0', 'L-HC1'])], ['Església', 'CH-N', () => churchLight(tun)]];
  for (const [nom, id, ls] of sets) {
    const b = bi(id); const lights = ls(); const amb = disp(irradiance([0, 0, 0], [0, 1, 0], S, [])); let worst = 0;
    for (let x = b.xMin - 3; x <= b.xMax + 3; x += 0.25) for (let z = b.zMin - 3; z <= b.zMax + 3; z += 0.25) { if (x >= b.xMin && x <= b.xMax && z >= b.zMin && z <= b.zMax) continue; worst = Math.max(worst, disp(irradiance([x, 0, z], [0, 1, 0], S, lights))); }
    res.push({ nom, amb, worst });
  }
  return res;
}

// Elements interactius (claus, mecanismes, portes): lluminositat de les 3 cares més il·luminades de les 6 (el jugador en veu normalment 2–3: la de dalt i les laterals).
export const INTERACTIVE = [
  ['Casa A', 'Clau del guardià (KEY-A)', [-11.0, 0.68, -7.9]], ['Casa B', 'Clau dels oblidats (KEY-B)', [11.25, 0.42, -4.0]],
  ['Església (nau)', 'Altar', [0, 1.0, -19.6]], ['Església (nau)', 'Porta del campanar (BEL-DOOR)', [-2.9, 1.2, -10.8]], ['Església (nau)', 'Porta d\'entrada', [0, 1.5, -9.8]],
  ['Mausoleu (sala)', 'Tauler de lloses', [13.0, 1.45, -30.6]], ['Mausoleu (cambra)', 'Pedestal de la clau', [15.0, 1.0, -32.7]],
  ['Cripta: Sala del guardià', 'Clau del cementiri (KEY-C)', [-8.4, -2.56, -32.75]], ['Cripta: Sala del guardià', 'Sarcòfag', [-8.4, -2.9, -33.3]],
  ['Campanar (peus a y=0)', 'Cordes de les campanes (planta baixa)', [-4.3, 1.5, -10.8]],
];
export function interactive(plan, tun) {
  const its = interiors(plan, tun); const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  return INTERACTIVE.map(([room, nom, p]) => { const it = its.find((x) => x.nom === room); const ls = it.lightsAt([p[0], p[2]]);
    const e = N.map((n) => irradiance(p, n, it.amb, ls)).sort((x, y) => y - x).slice(0, 3).reduce((a, v) => a + v, 0) / 3; return { room, nom, d: disp(e) }; });
}

const f = (x) => x.toFixed(2);
export function table(title, rows) {
  console.log(`\n${title}\n${'Interior'.padEnd(30)} ${'TERRA p10  med  p90  fosc%'.padEnd(30)} PARETS p10  med  p90  fosc%`);
  for (const r of rows) console.log(`${r.nom.padEnd(30)} ${`${f(r.floor.p10)}  ${f(r.floor.med)}  ${f(r.floor.p90)}  ${String(Math.round(r.floor.dark * 100)).padStart(3)}%`.padEnd(30)} ${f(r.wall.p10)}  ${f(r.wall.med)}  ${f(r.wall.p90)}  ${String(Math.round(r.wall.dark * 100)).padStart(3)}%`);
}

if (process.argv[1] && process.argv[1].endsWith('analitza-llums.js')) {
  const ident = {};
  console.log(`Model: albedo ${ALBEDO}; D = lluminositat de pantalla (0–1). «fosc%» = % de punts amb D < ${LIMIT}.`);
  table('A. ABANS DE LA FASE K (valors legacy, llums originals)', analyse(LEGACY_WORLD, ident));
  table('B. FASE K (estat que et semblava massa fosc: ambient nou, llums originals)', analyse(ART_WORLD, ident));
  table('C. FASE L (ambient de la Fase K + llums ajustades de LIGHT_TUNING)', analyse(ART_WORLD, LIGHT_TUNING));
  console.log('\nE. Elements interactius (D de les 3 cares més il·luminades; abans = Fase K → després = Fase L)');
  { const a = interactive(ART_WORLD, ident); const b = interactive(ART_WORLD, LIGHT_TUNING); a.forEach((r, i) => console.log(`  ${r.nom.padEnd(40)} ${f(r.d)} → ${f(b[i].d)}   (${r.room})`)); }
  console.log('\nD. Llum que s\'escapa al terra exterior (D màxim a ≤ 3 m de la façana; ambient del carrer entre parèntesis)');
  for (const [t, tun] of [['abans', ident], ['després', LIGHT_TUNING]]) console.log(`  ${t.padEnd(8)} ` + leak(ART_WORLD, tun).map((r) => `${r.nom} ${f(r.worst)} (${f(r.amb)})`).join('  |  '));
}
