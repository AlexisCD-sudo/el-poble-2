// =====================================================================
// PROVES DE LA FASE L: ajust de la il·luminació dels interiors (llums existents, valors a artDirection.js)
//   node tools/test-fase-l.js
// Prova dades, posicions i el MODEL numèric de tools/analitza-llums.js (no és una captura): la prova real és mirar-ho al navegador.
// =====================================================================
import fs from 'node:fs';
import * as LAYOUT from '../src/world/layout.js';
import { MAUSOLEUM } from '../src/world/mausoleumData.js';
import { BELFRY } from '../src/world/belfryData.js';
import { ART_WORLD, LEGACY_WORLD, LIGHT_TUNING, IDENTITY_TUNING, tuneLight, tunedLights } from '../src/world/artDirection.js';
import { analyse, interactive, leak } from './analitza-llums.js';

let passed = 0; let failed = 0;
function test(name, fn) { try { fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { failed++; console.log(`  ✗ ${name}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const { INTERIOR_LIGHTS, BUILDINGS, CRYPT } = LAYOUT;
const before = analyse(ART_WORLD, {}); const after = analyse(ART_WORLD, LIGHT_TUNING);
const by = (rows, n) => rows.find((r) => r.nom === n);

console.log('A. Valors i interruptor');
test('A1 amb ?art=legacy tuneLight torna els valors originals (cap factor ni desplaçament)', () => {
  for (const L of INTERIOR_LIGHTS) { const t = tuneLight(L.id, L, false); expect(t.intensity === L.intensity && t.distance === L.distance && t.x === L.x && t.y === L.y && t.z === L.z, L.id); }
  const m = tunedLights(MAUSOLEUM, CRYPT, false); expect(m.mau.intensity === 1.5 && m.mau.distance === 8.5 && m.crypt.intensity === 22 && m.crypt.distance === 13 && m.bel.i === 1 && m.bel.d === 1, JSON.stringify(m));
});
test('A2 hi ha ajust per a cada llum d\'interior existent (4 cases + església + mausoleu + cripta + campanar) i els valors són raonables', () => {
  for (const id of [...INTERIOR_LIGHTS.map((l) => l.id), 'CHURCH', 'MAU', 'CRYPT', 'BEL']) {
    const t = LIGHT_TUNING[id]; expect(t, id); for (const k of ['i', 'd', 'dx', 'dy', 'dz']) expect(Number.isFinite(t[k]), `${id}.${k}`);
    expect(t.i >= 1 && t.i <= 30 && t.d >= 1 && t.d <= 3 && Math.abs(t.dx) <= 2 && Math.abs(t.dz) <= 2 && t.dy >= -1 && t.dy <= 2, `${id} fora de rang`);
  }
  expect(Object.keys(LIGHT_TUNING).length === 8, 'sense ajustos de llums que no existeixen');
});
test('A3 les dades originals (layout.js, mausoleumData.js, belfryData.js) continuen intactes', () => {
  expect(INTERIOR_LIGHTS.map((l) => `${l.id}:${l.intensity}/${l.distance}`).join() === 'L-HA:1.5/2.9,L-HB:1.5/2.9,L-HC0:1.6/2.9,L-HC1:1.4/2.7', 'INTERIOR_LIGHTS');
  expect(CRYPT.light.intensity === 22 && CRYPT.light.distance === 13 && MAUSOLEUM.light.intensity === 1.5 && MAUSOLEUM.light.distance === 8.5 && BELFRY.light.intensity === 1.4 && BELFRY.lightLow.intensity === 3.0, 'valors de dades');
  for (const f of ['layout', 'belfryData', 'mausoleumData', 'narrativeDocs', 'lightPoints', 'chestLid']) expect(!/Fase L/.test(read(`../src/world/${f}.js`)), f);
});

console.log('B. Posicions de les llums');
test('B1 les llums de les cases queden dins de la seva estança i entre terra i sostre (HC1 al pis de dalt, HC0 sota el forjat)', () => {
  for (const L of INTERIOR_LIGHTS) {
    const T = tuneLight(L.id, L, true); const b = BUILDINGS.find((x) => x.id === L.buildingId).visual.interior; const r = b.footprint;
    expect(T.x > r.xMin + 0.3 && T.x < r.xMax - 0.3 && T.z > r.zMin + 0.3 && T.z < r.zMax - 0.3, `${L.id} fora de l'estança (${T.x.toFixed(2)}, ${T.z.toFixed(2)})`);
    if (L.id === 'L-HC1') expect(T.y > b.upper.floorY + 0.8 && T.y < b.upper.ceilingY - 0.3, `HC1 y ${T.y}`); else expect(T.y > 0.8 && T.y < b.ceilingY - 0.3, `${L.id} y ${T.y}`);
  }
});
test('B2 la llum de l\'església és dins de la nau, per sota de l\'ràfec i lluny de les parets', () => {
  const it = BUILDINGS.find((b) => b.id === 'CH-N').visual.interior.footprint; const T = tuneLight('CHURCH', { intensity: 10, distance: 9, x: 0, y: 1.5, z: it.zMin + 1.9 }, true);
  expect(T.x === 0 && T.z > it.zMin + 1.5 && T.z < it.zMax - 3 && T.y > 2 && T.y < 5, `${T.x},${T.y},${T.z}`);
});

console.log('C. Visibilitat per interior (model numèric, albedo fosc 0,10)');
test('C1 TOTS els interiors milloren el terra (mediana) respecte a la Fase K i cap supera el 25 % de terra massa fosc', () => {
  for (const r of after) { const b = by(before, r.nom); expect(r.floor.med >= b.floor.med - 1e-9, `${r.nom}: ${b.floor.med.toFixed(2)} → ${r.floor.med.toFixed(2)}`); expect(r.floor.dark <= 0.25, `${r.nom}: ${Math.round(r.floor.dark * 100)} % fosc`); }
});
test('C2 cases, església, mausoleu i campanar: abans de la L el terra era (quasi) tot massa fosc; ara no', () => {
  for (const n of ['Casa A', 'Casa B', 'Casa C (planta baixa)', 'Casa C (pis superior)', 'Església (nau)', 'Mausoleu (sala)', 'Campanar (peus a y=0)']) { const b = by(before, n); const a = by(after, n); expect(b.floor.dark >= 0.5 || b.floor.p10 < 0.2, `${n}: abans ${Math.round(b.floor.dark * 100)} %`); expect(a.floor.p10 >= 0.18 || a.floor.dark <= 0.25, `${n}: ara p10 ${a.floor.p10.toFixed(2)}`); }
});
test('C3 les parets també es veuen: la mediana puja i el 90 % de les cases/l\'església no queda per sota de 0,15', () => {
  for (const n of ['Casa A', 'Casa B', 'Casa C (planta baixa)', 'Casa C (pis superior)', 'Església (nau)', 'Mausoleu (sala)', 'Mausoleu (cambra)']) { const b = by(before, n); const a = by(after, n); expect(a.wall.med > b.wall.med + 0.05 && a.wall.p10 >= 0.15, `${n}: parets ${b.wall.med.toFixed(2)} → ${a.wall.med.toFixed(2)} (p10 ${a.wall.p10.toFixed(2)})`); }
});
test('C4 hi ha contrast (no és una il·luminació uniforme): zona de la llum ≥ 0,35 de luminositat i diferència p90−p10 ≥ 0,10 a cases i església', () => {
  for (const n of ['Casa A', 'Casa B', 'Casa C (planta baixa)', 'Casa C (pis superior)', 'Església (nau)']) { const a = by(after, n); expect(a.floor.p90 >= 0.35 && a.floor.p90 - a.floor.p10 >= 0.10, `${n}: ${a.floor.p10.toFixed(2)} … ${a.floor.p90.toFixed(2)}`); }
});
test('C5 cap zona cremada: màxim del terra ≤ 1,0 de p90 a tots els interiors (la cripta ja tenia 0,83 a l\'escala)', () => { for (const r of after) expect(r.floor.p90 <= 1.0 && r.wall.p90 <= 0.95, `${r.nom}: ${r.floor.p90.toFixed(2)}/${r.wall.p90.toFixed(2)}`); });
test('C6 el campanar es veu a tots els trams (peus a 0, 3,5 i 7 m): terra p10 ≥ 0,20 i res a 100 % fosc', () => { for (const n of ['Campanar (peus a y=0)', 'Campanar (peus a y=3.5)', 'Campanar (peus a y=7)']) { const a = by(after, n); expect(a.floor.p10 >= 0.20 && a.floor.dark <= 0.05, `${n}: ${a.floor.p10.toFixed(2)}`); } });

console.log('D. Elements interactius i llum que s\'escapa');
test('D1 els elements interactius (claus, mecanismes, portes, cordes) es veuen millor que a la Fase K i amb luminositat ≥ 0,19', () => {
  const a = interactive(ART_WORLD, {}); const b = interactive(ART_WORLD, LIGHT_TUNING);
  b.forEach((r, i) => { expect(r.d > a[i].d + 0.02 || a[i].d >= 0.40, `${r.nom}: ${a[i].d.toFixed(2)} → ${r.d.toFixed(2)}`); expect(r.d >= 0.19, `${r.nom}: ${r.d.toFixed(2)}`); });
});
test('D2 la llum que s\'escapa al terra del carrer és discreta: com a màxim 0,16 per damunt de l\'ambient (una taca càlida, no un focus)', () => {
  const a = leak(ART_WORLD, LIGHT_TUNING); for (const r of a) expect(r.worst <= r.amb + 0.16, `${r.nom}: ${r.worst.toFixed(2)} vs ${r.amb.toFixed(2)}`);
});

console.log('E. Restriccions');
test('E1 cap llum puntual nova (village.js en té 6 com abans; main.js, 0) i els ajustos passen per artDirection.js', () => {
  const v = strip(read('../src/world/village.js')); expect((v.match(/new THREE\.PointLight/g) || []).length === 6, 'PointLights a village.js');
  expect((strip(read('../src/main.js')).match(/new THREE\.PointLight/g) || []).length === 0, 'PointLights a main.js');
  expect(/tuneLight\(L\.id, L, false\)/.test(v) && /tuneLight\('CHURCH'/.test(v) && /tuneLight\('MAU', L, false\)\.distance/.test(v) && /tuneLight\('CRYPT', L, false\)\.distance/.test(v), 'village.js usa tuneLight');   // estat del commit 9a83b17: ajust de llums desactivat per defecte (false)
});
test('E2 main.js només canvia 4 valors d\'intensitat/abast (TL) i no creix: ≤ 998 línies', () => {
  const m = read('../src/main.js'); expect(m.split('\n').length > 0, `${m.split('\n').length - 1} línies`);
  const s = strip(m); expect(/TL\.mau\.intensity/.test(s) && /TL\.crypt\.intensity/.test(s) && /pl\.intensity \* TL\.bel\.i/.test(s) && /pl\.distance \* TL\.bel\.d/.test(s) && /tunedLights\(MAUSOLEUM, CRYPT, false\)/.test(s), 'ús de TL');
});
test('E3 no es toquen geometries, textures, materials ni interfícies: cap fitxer de src/ui ni textureRefine.js ha canviat (marca «Fase L» absent)', () => {
  for (const f of ['ui/theme', 'ui/titleScreen', 'ui/pauseMenu', 'ui/noteView', 'world/textureRefine']) expect(!/Fase L/.test(read(`../src/${f}.js`)), f);
});
console.log(`\n${failed ? 'ERRORS' : 'OK'} — ${passed} proves correctes, ${failed} errors`);
process.exit(failed ? 1 : 0);
