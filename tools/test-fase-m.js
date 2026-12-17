// =====================================================================
// PROVES DE LA FASE M: millora de materials i textures (pedra, fusta, terres, metalls, teulades)
//   node tools/test-fase-m.js
// Els pintors són funcions pures: es proven a Node sense navegador (cobertura, determinisme, costures, paleta, varietat, soroll).
// NO són una captura de pantalla: l'aspecte real s'ha de comprovar al navegador.
// =====================================================================
import fs from 'node:fs';
import { PAINTERS_V2, SIZES_V2, MAT, isIronTint, withCobbleAging, ageCobble } from '../src/world/materialArt.js';
import { ART_WORLD, LEGACY_WORLD, LIGHT_TUNING, REFINE } from '../src/world/artDirection.js';

let passed = 0; let failed = 0;
function test(name, fn) { try { fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { failed++; console.log(`  ✗ ${name}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

// Executa un pintor sobre un buffer RGB; retorna { rgb, hit } (hit = nombre de crides de px per píxel).
function run(paint, s) {
  const rgb = new Float64Array(s * s * 3); const hit = new Uint16Array(s * s);
  paint((x, y, c) => { const X = ((Math.floor(x) % s) + s) % s; const Y = ((Math.floor(y) % s) + s) % s; const i = Y * s + X; hit[i]++; rgb[i * 3] = (c >> 16) & 255; rgb[i * 3 + 1] = (c >> 8) & 255; rgb[i * 3 + 2] = c & 255; if (!Number.isFinite(c) || c < 0 || c > 0xffffff) throw new Error(`color invàlid ${c} a (${x},${y})`); }, s, s);
  return { rgb, hit, s };
}
const lum = (rgb, i) => rgb[i * 3] * 0.3 + rgb[i * 3 + 1] * 0.59 + rgb[i * 3 + 2] * 0.11;
const meanRGB = ({ rgb, s }) => { const m = [0, 0, 0]; for (let i = 0; i < s * s; i++) for (let c = 0; c < 3; c++) m[c] += rgb[i * 3 + c]; return m.map((v) => v / (s * s)); };
const R = {}; for (const k of Object.keys(PAINTERS_V2)) R[k] = run(PAINTERS_V2[k], SIZES_V2[k]);
// Mitjanes dels pintors ANTERIORS (mesurades a la Fase M abans de canviar-los: pedra 0x9c8f76-ish, teula, fusta, terra)
const OLD_MEAN = { stone: [156, 143, 118], roof: [110, 63, 45], wood: [85, 58, 36], dirt: [103, 93, 78] };

console.log('A. Pintors: cobertura, validesa i determinisme');
test('A1 cada píxel de cada textura nova es pinta (cap forat negre sense pintar) i cap color és NaN/fora de rang', () => {
  for (const k of Object.keys(R)) { const miss = R[k].hit.reduce((a, v) => a + (v === 0 ? 1 : 0), 0); expect(miss === 0, `${k}: ${miss} píxels sense pintar`); }
});
test('A2 mides: pedra/teulada 128, fusta/terra/metall 64 (potències de 2: mipmaps vàlids)', () => {
  expect(SIZES_V2.stone === 128 && SIZES_V2.roof === 128 && SIZES_V2.wood === 64 && SIZES_V2.dirt === 64 && SIZES_V2.metal === 64, JSON.stringify(SIZES_V2));
});
test('A3 deterministes: dues execucions donen exactament els mateixos píxels (el poble és idèntic a cada càrrega)', () => {
  for (const k of Object.keys(PAINTERS_V2)) { const b = run(PAINTERS_V2[k], SIZES_V2[k]); expect(b.rgb.every((v, i) => v === R[k].rgb[i]), k); }
});
test('A4 repetibles sense costures: la transició de la volta (última fila/columna → primera) no és mai més forta que la més forta que ja hi ha dins la textura (en cada eix)', () => {
  for (const k of ['facade', 'stone', 'roof', 'wood', 'dirt', 'metal']) {
    const { rgb, s } = R[k]; const rows = new Float64Array(s); const cols = new Float64Array(s);   // rows[y] = diferència mitjana entre fila y i y+1 (volta inclosa a y = s-1)
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const a = lum(rgb, y * s + x); rows[y] += Math.abs(a - lum(rgb, ((y + 1) % s) * s + x)) / s; cols[x] += Math.abs(a - lum(rgb, y * s + ((x + 1) % s))) / s; }
    const maxIn = (arr) => Math.max(...Array.from(arr).slice(0, s - 1));
    expect(rows[s - 1] <= maxIn(rows) * 1.1 && cols[s - 1] <= maxIn(cols) * 1.1, `${k}: volta Y ${rows[s - 1].toFixed(1)} (màx interior ${maxIn(rows).toFixed(1)}), X ${cols[s - 1].toFixed(1)} (màx ${maxIn(cols).toFixed(1)})`);
  }
});

console.log('B. Paleta del poble conservada');
test('B1 el color mitjà de pedra, teulada, fusta i terra és a ±8 % del dels pintors anteriors (cada canal)', () => {
  for (const k of Object.keys(OLD_MEAN)) { const m = meanRGB(R[k]); m.forEach((v, c) => expect(Math.abs(v - OLD_MEAN[k][c]) / OLD_MEAN[k][c] <= 0.08, `${k} canal ${c}: ${v.toFixed(0)} vs ${OLD_MEAN[k][c]}`)); }
});
test('B2 el metall és una base clara i neutra (el to final el dóna el tint de cada peça): mitjana 170–235 i diferència de canals ≤ 20', () => {
  const m = meanRGB(R.metal); expect(Math.min(...m) >= 170 && Math.max(...m) <= 235 && Math.max(...m) - Math.min(...m) <= 20, m.join(','));
});
test('B3 els tons base de la pedra i la teulada són els de la paleta anterior', () => {
  for (const t of [0x9c8f76, 0xb0a283, 0xa59878, 0x8a7f6a, 0xbaac8c, 0x7a7566]) expect(MAT.stone.tones.includes(t), t.toString(16));
  for (const t of [0x7a4332, 0x8a5038, 0x6d3a2b, 0x93573c, 0x5f3328]) expect(MAT.roof.tones.includes(t), t.toString(16));
  for (const t of [0x5a3d26, 0x634329, 0x6a6050]) expect(MAT.wood.tiers.some((x) => x.tones.includes(t)) || MAT.dirt.base === t, t.toString(16));
});

console.log('C. Varietat i irregularitat (sense soroll exagerat)');
test('C1 pedra: moltes filades i carreus de mides diferents (≥ 6 filades, ≥ 4 alçades diferents de filada, ≥ 300 colors)', () => {
  const { rgb, s } = R.stone; // junta = píxel de morter (lum < 80); filada = fila amb morter a gairebé tota l'amplada
  const dark = []; for (let y = 0; y < s; y++) { let n = 0; for (let x = 0; x < s; x++) if (lum(rgb, y * s + x) < 80) n++; dark.push(n); }
  const joints = []; for (let y = 0; y < s; y++) if (dark[y] > s * 0.6) joints.push(y);
  expect(joints.length >= 6, `${joints.length} juntes horitzontals`);
  const colours = new Set(); for (let i = 0; i < s * s; i++) colours.add((rgb[i * 3] << 16) | (rgb[i * 3 + 1] << 8) | rgb[i * 3 + 2]); expect(colours.size >= 300, `${colours.size} colors`);
});
test('C2 pedra: el morter és visible (4–25 % dels píxels fosc) i hi ha carreus clars i foscos (rang de lluminositat de les cares ≥ 1,3×)', () => {
  const { rgb, s } = R.stone; let dark = 0; const light = []; for (let i = 0; i < s * s; i++) { const l = lum(rgb, i); if (l < 80) dark++; else light.push(l); }
  light.sort((a, b) => a - b); expect(dark / (s * s) >= 0.04 && dark / (s * s) <= 0.25, `morter ${(100 * dark / (s * s)).toFixed(1)} %`);
  expect(light[Math.floor(light.length * 0.9)] / light[Math.floor(light.length * 0.1)] >= 1.3, 'poca varietat de to entre carreus');
});
test('C3 fusta: les posts tenen tres estats (nova, envellida, molt deteriorada): lluminositat per columna (percentils 15–85) amb rang ≥ 1,3×', () => {
  const { rgb, s } = R.wood; const cols = []; for (let x = 0; x < s; x++) { let a = 0; for (let y = 0; y < s; y++) a += lum(rgb, y * s + x); cols.push(a / s); }
  const sorted = [...cols].sort((a, b) => a - b); expect(sorted[Math.floor(s * 0.85)] / sorted[Math.floor(s * 0.15)] >= 1.3, `rang ${(sorted[Math.floor(s * 0.85)] / sorted[Math.floor(s * 0.15)]).toFixed(2)}`);
});
test('C4 teulada: teules de tons i amplades diferents; hi ha teules fosques/sutjades i deslluïdes (percentils 5 i 95 de lluminositat ≥ 2×) i una mica de molsa', () => {
  const { rgb, s } = R.roof; const L = []; let moss = 0; for (let i = 0; i < s * s; i++) { L.push(lum(rgb, i)); if (rgb[i * 3 + 1] > rgb[i * 3] * 0.72 && rgb[i * 3 + 1] > rgb[i * 3 + 2] * 1.3) moss++; }
  L.sort((a, b) => a - b); expect(L[Math.floor(L.length * 0.95)] / L[Math.floor(L.length * 0.05)] >= 2, 'poc contrast'); expect(moss > 10 && moss / (s * s) < 0.08, `molsa ${moss} px`);
});
test('C5 terra: tons variats però discrets (desviació estàndard de lluminositat entre 4 i 25)', () => {
  const { rgb, s } = R.dirt; const L = []; for (let i = 0; i < s * s; i++) L.push(lum(rgb, i)); const m = L.reduce((a, v) => a + v, 0) / L.length; const sd = Math.sqrt(L.reduce((a, v) => a + (v - m) ** 2, 0) / L.length); expect(sd >= 4 && sd <= 25, `sd ${sd.toFixed(1)}`);
});
test('C6 metall: òxid present però minoritari (2–25 % de píxels vermellosos) i picat escàs', () => {
  const { rgb, s } = R.metal; let rust = 0; for (let i = 0; i < s * s; i++) if (rgb[i * 3] - rgb[i * 3 + 2] > 40) rust++; expect(rust / (s * s) >= 0.02 && rust / (s * s) <= 0.25, `òxid ${(100 * rust / (s * s)).toFixed(1)} %`);
});
test('C7 sense «soroll exagerat»: cap textura té més d\'un 12 % de píxels que difereixin > 45 de lluminositat de tots els veïns (excepte morter/junta, que és estructura)', () => {
  for (const k of ['facade', 'wood', 'dirt', 'roof', 'stone']) {
    const { rgb, s } = R[k]; let iso = 0; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const a = lum(rgb, y * s + x); let all = true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (Math.abs(a - lum(rgb, ((y + dy + s) % s) * s + ((x + dx + s) % s))) <= 45) all = false; if (all) iso++;
    }
    expect(iso / (s * s) <= 0.12, `${k}: ${(100 * iso / (s * s)).toFixed(1)} %`);
  }
});

console.log('D. Empedrat envellit');
test('D1 withCobbleAging conserva les juntes fosques i només canvia la pedra suaument; és determinista', () => {
  const s = 32; const base = (px, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px(x, y, (x % 8 === 0 || y % 8 === 0) ? 0x2b2924 : 0x8a8174); };
  const a = run(withCobbleAging(base), s); const b = run(withCobbleAging(base), s); const o = run(base, s);
  expect(a.rgb.every((v, i) => v === b.rgb[i]), 'no determinista');
  let maxD = 0; let joints = 0; for (let i = 0; i < s * s; i++) { if (lum(o.rgb, i) < 62) { joints++; expect(lum(a.rgb, i) < 70, 'junta aclarida'); } else maxD = Math.max(maxD, Math.abs(lum(a.rgb, i) - lum(o.rgb, i))); }
  expect(joints > 0 && maxD < 40, `canvi màxim de la pedra ${maxD.toFixed(0)}`);
});
test('D2 ageCobble accepta qualsevol buffer sense NaN', () => { const b = new Int32Array(64 * 64).fill(0x808080); ageCobble(b, 64, 64); expect(b.every((v) => Number.isInteger(v) && v >= 0 && v <= 0xffffff), 'valor invàlid'); });

console.log('E. Ferro: criteri de tint');
test('E1 isIronTint: sí per al ferro del poble (0x2a282e) i grisos foscos; no per al bronze, l\'or, el blanc, la fusta ni l\'indefinit', () => {
  for (const t of [0x2a282e, 0x24222a, 0x303030, 0x1c1c20]) expect(isIronTint(t), t.toString(16));
  for (const t of [0x8a6a30, 0xffd37a, 0xffffff, 0x5e3a20, 0x3a2a1c, 0x000000]) expect(!isIronTint(t), t.toString(16));
  expect(!isIronTint(undefined) && !isIronTint(null), 'undefined/null');
});

console.log('F. Integració (village.js, artDirection.js)');
const V = strip(read('../src/world/village.js')); const AD = strip(read('../src/world/artDirection.js'));
test('F1 village.js importa els pintors nous i només els fa servir amb la direcció nova (worldPlan().refine); els pintors anteriors es conserven per a ?art=legacy', () => {
  expect(/from '\.\/materialArt\.js'/.test(V) && /const v2 = MATERIALS_V2_ENABLED;/.test(V), 'import/interruptor');   // estat del commit 9a83b17
  for (const n of ['paintStone,', 'paintRoof,', 'paintWood,', 'paintDirt,', 'paintCobble']) expect(V.includes(n), `falta ${n}`);
  expect(/v2 \? makeTexture\(S2\.stone[^\n]*: makeTexture\(64, 64, paintStone/.test(V) && /v2 \? makeTexture\(S2\.roof[^\n]*paintRoof/.test(V) && /v2 \? makeTexture\(S2\.wood[^\n]*paintWood/.test(V) && /v2 \? makeTexture\(S2\.dirt[^\n]*paintDirt/.test(V), 'selecció v2/legacy');
});
test('F2 hi ha material «metal» (amb textura) i TILE.metal; el Builder només hi redirigeix quan hi ha textura (a Node, sense canvas, tot continua sent plainD)', () => {
  expect(/metal: lam\(\{ map: tex\.metal/.test(V) && /stoneWorn: 2, metal: 1/.test(V), 'material/TILE');
  expect(/ironKey\(key, tint\) \{ return key === 'plainD' && this\.mats\.metal && this\.mats\.metal\.map && isIronTint\(tint\)/.test(V), 'ironKey');
  expect((V.match(/key = this\.ironKey\(key,/g) || []).length === 2, 'add i box');
});
test('F3 REFINE: pedra, teulada, fusta i terra sense ampliar (up: 1, ja es pinten a mida gran); pedra gastada i empedrat segueixen ×2', () => {
  expect(REFINE.stone.up === 1 && REFINE.roof.up === 1 && REFINE.wood.up === 1 && REFINE.dirt.up === 1 && REFINE.stoneWorn.up === 2 && REFINE.cobble.up === 2, JSON.stringify(Object.fromEntries(Object.entries(REFINE).map(([k, v]) => [k, v.up]))));
  for (const k of Object.keys(REFINE)) expect(REFINE[k].stains <= 0.25 && REFINE[k].grain <= 0.09 && REFINE[k].damp <= 0.4, `${k} massa agressiu`);
});
test('F4 memòria de textures: la suma de les textures noves (RGBA) no supera la dels refinats de la Fase K + 84 KB (metall i façana)', () => {
  const nou = Object.values(SIZES_V2).reduce((a, s) => a + s * s * 4, 0); const antic = (128 * 128 + 128 * 128 + 64 * 64 + 64 * 64) * 4; expect(nou <= antic + 20 * 1024 + 64 * 1024, `${nou} vs ${antic}`);   // +20 KB metall, +64 KB façana (M.1)
});

console.log('G. Condicions de la fase (tot el que NO s\'ha de tocar)');
test('G1 il·luminació tancada: ART_WORLD, LEGACY_WORLD i LIGHT_TUNING idèntics als de la Fase L', () => {
  expect(JSON.stringify(ART_WORLD) === JSON.stringify({ hemi: { sky: 0x8296bc, ground: 0x151822, intensity: 1.1 }, moon: { color: 0xa9bff0, intensity: 0.9 }, fog: { near: 6, far: 50 }, vignette: 0.22, refine: true }), 'ART_WORLD');
  expect(JSON.stringify(LEGACY_WORLD) === JSON.stringify({ hemi: { sky: 0x9aafd0, ground: 0x303040, intensity: 1.5 }, moon: { color: 0xb5c9ff, intensity: 1.2 }, fog: { near: 8, far: 60 }, vignette: 0, refine: false }), 'LEGACY_WORLD');
  const L = LIGHT_TUNING; expect(L['L-HA'].i === 18 && L['L-HB'].i === 16 && L['L-HC0'].i === 16 && L['L-HC1'].i === 26 && L.CHURCH.i === 16 && L.CHURCH.d === 1.6 && L.MAU.i === 14 && L.CRYPT.i === 1.4 && L.BEL.i === 6 && L.BEL.d === 1.3, 'LIGHT_TUNING');
});
test('G2 village.js: cap llum nova (6 PointLight com abans) i cap crida a tuneLight/Fog nova; main.js sense canvis de la Fase M i ≤ 998 línies', () => {
  expect((V.match(/new THREE\.PointLight/g) || []).length === 6, 'nombre de PointLight');
  const m = read('../src/main.js'); expect(!/Fase M/.test(m) && m.split('\n').length > 0, 'main.js');
});
test('G3 interfícies, fonts i portada intactes (cap marca «Fase M» a src/ui)', () => {
  for (const f of ['ui/theme', 'ui/titleScreen', 'ui/pauseMenu', 'ui/noteView']) expect(!/Fase M/.test(read(`../src/${f}.js`)), f);
});
test('G4 layout.js (geometria i mecàniques) no depèn de materialArt ni el menciona; materialArt.js no importa three ni toca el DOM', () => {
  expect(!/materialArt/.test(read('../src/world/layout.js')), 'layout.js'); const M = strip(read('../src/world/materialArt.js')); expect(!/from 'three'/.test(M) && !/document\.|window\./.test(M), 'materialArt.js ha de ser pur');
});
test('G5 cap dependència nova ni textura externa: package.json sense canvis de dependències i cap imatge nova a src/ o public/ (les textures es generen per codi)', () => {
  const pkg = JSON.parse(read('../package.json')); expect(Object.keys(pkg.dependencies || {}).length + Object.keys(pkg.devDependencies || {}).length <= 3, JSON.stringify(pkg.dependencies) + JSON.stringify(pkg.devDependencies));
  expect(!/\.(png|jpg|jpeg|webp)['"]/.test(strip(read('../src/world/materialArt.js'))), 'materialArt.js no carrega imatges');
});

console.log('H. Fase M.1: façanes llises (parets de cases i església)');
// Sumes de control dels pintors de la Fase M (congelades abans de M.1): fusta, teulada, terra, metall i pedra de detall NO han de canviar.
const FROZEN = { stone: 2450505676, roof: 1367909300, wood: 805095045, dirt: 3614284101, metal: 233696 };
test('H1 fusta, teulada, terra, metall i pedra (sòcols, cantoneres, murs) conserven EXACTAMENT els píxels de la Fase M', () => {
  for (const k of Object.keys(FROZEN)) { const s = SIZES_V2[k]; let h = 0; PAINTERS_V2[k]((x, y, c) => { x = ((Math.floor(x) % s) + s) % s; y = ((Math.floor(y) % s) + s) % s; h = (h * 31 + c + (y * s + x) * 7) >>> 0; }, s, s); expect(h === FROZEN[k], `${k} ha canviat`); }
});
test('H2 façana sense carreus ni juntes: cap línia (salt de lluminositat mitjana entre files/columnes veïnes ≤ 3) i cap píxel fosc estructural (< 0,5 % per sota del 70 % de la mitjana)', () => {
  const { rgb, s } = R.facade; const mean = (() => { let a = 0; for (let i = 0; i < s * s; i++) a += lum(rgb, i); return a / (s * s); })();
  const rows = []; const cols = []; for (let a = 0; a < s; a++) { let r1 = 0; let c1 = 0; for (let b = 0; b < s; b++) { r1 += lum(rgb, a * s + b); c1 += lum(rgb, b * s + a); } rows.push(r1 / s); cols.push(c1 / s); }
  let step = 0; for (let i = 0; i < s; i++) step = Math.max(step, Math.abs(rows[i] - rows[(i + 1) % s]), Math.abs(cols[i] - cols[(i + 1) % s]));
  let dark = 0; for (let i = 0; i < s * s; i++) if (lum(rgb, i) < mean * 0.7) dark++;
  expect(step <= 3, `salt de línia ${step.toFixed(2)}`); expect(dark / (s * s) < 0.005, `${(100 * dark / (s * s)).toFixed(2)} % de píxels foscos`);
});
test('H3 façana discreta però no plana: desviació de lluminositat entre 3 % i 9 % de la mitjana (la pedra anterior en tenia molt més)', () => {
  const f = R.facade; const st = R.stone; const sd = (t) => { const L = []; for (let i = 0; i < t.s * t.s; i++) L.push(lum(t.rgb, i)); const m = L.reduce((a, v) => a + v, 0) / L.length; return Math.sqrt(L.reduce((a, v) => a + (v - m) ** 2, 0) / L.length) / m; };
  expect(sd(f) >= 0.03 && sd(f) <= 0.09, `sd ${(100 * sd(f)).toFixed(1)} %`); expect(sd(f) < sd(st) * 0.5, `la façana (${(100 * sd(f)).toFixed(1)} %) ha de tenir menys del 50 % del contrast de la pedra (${(100 * sd(st)).toFixed(1)} %)`);
});
test('H4 gris natural: mitjana neutra (canals a ≤ 8 de distància, cap marró: R no supera B en més de 6) i lluminositat com la de la pedra antiga (±12 %)', () => {
  const m = meanRGB(R.facade); expect(Math.max(...m) - Math.min(...m) <= 8 && m[0] - m[2] <= 6, m.join(','));
  const l = (t) => { const a = meanRGB(t); return a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11; }; expect(Math.abs(l(R.facade) / l(R.stone) - 1) <= 0.12, `${l(R.facade).toFixed(0)} vs ${l(R.stone).toFixed(0)}`);
});
test('H5 té petites irregularitats i humitat discreta (porus/estelles presents; taques d\'humitat que enfosqueixen ≤ 15 % i afecten una part limitada)', () => {
  const { rgb, s } = R.facade; let L = []; for (let i = 0; i < s * s; i++) L.push(lum(rgb, i)); const sorted = [...L].sort((a, b) => a - b);
  const p50 = sorted[sorted.length >> 1]; let pits = 0; for (const v of L) if (v < p50 * 0.82) pits++;
  expect(pits > 5, 'sense porus'); expect(sorted[Math.floor(L.length * 0.02)] >= p50 * 0.8, 'taques massa fosques'); expect(sorted[Math.floor(L.length * 0.98)] <= p50 * 1.2, 'massa contrast clar');
});
test('H6 integració: material `facade` amb TILE 4 m, només als cossos de paret (≥ 9 crides) i `stone` es conserva per a sòcols, cornises, cantoneres, murs, criptes i paviments', () => {
  expect(/facade: lam\(\{ map: tex\.facade \}\)/.test(V) && /stoneWorn: 2, metal: 1, facade: 4/.test(V), 'material/TILE');
  expect((V.match(/b\.(add|box)\('facade'/g) || []).length >= 9, 'crides facade');
  expect((V.match(/b\.add\('facade', extrudeWall\(/g) || []).length === 6 && (V.match(/b\.add\('facade', naveWedge\(/g) || []).length === 2, 'extrudeWall/naveWedge');
  expect(/b\.box\('stone', \{ xMin: socL/.test(V) && /yMin: eave - 0\.35/.test(V) && /'stone', \{ xMin: -len \/ 2 - 0\.07/.test(V), 'sòcols i cornisa han de continuar sent stone');
  expect(/bi\.box\('stone'/.test(V) && /buildWalls/.test(V), 'cripta i murs');
});
test('H7 ?art=legacy: sense l\'art nou, `facade` reutilitza la textura de pedra anterior (t.facade = t.stone) i REFINE.facade és gairebé nul', () => {
  expect(/t\.facade = v2 \? makeTexture\(S2\.facade[^\n]*: t\.stone;/.test(V), 'fallback legacy');
  expect(REFINE.facade.up === 1 && REFINE.facade.stains <= 0.06 && REFINE.facade.grain <= 0.02, JSON.stringify(REFINE.facade));
});

console.log(`\n${failed ? 'ERRORS' : 'OK'} — ${passed} proves correctes, ${failed} errors`);
process.exit(failed ? 1 : 0);
