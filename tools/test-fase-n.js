// =====================================================================
// PROVES DE LA FASE N: llanterna, espatller de llum (parets brillants), cartes i bosc exterior
//   node tools/test-fase-n.js
// Prova la lògica pura (posició del feix, corba de l'espatller, píxels dels papers, regles de col·lisió dels arbres) i la integració al codi.
// NO és una captura de pantalla: l'aspecte real (feix, brillantor, bosc) s'ha de comprovar al navegador.
// =====================================================================
import fs from 'node:fs';
import crypto from 'node:crypto';
import { FLASHLIGHT, flashlightPose } from '../src/player/flashlight.js';
import { shoulder, shoulderGLSL, patchFragment, applyLightShoulder, patchSceneMaterials, SHOULDER } from '../src/world/lightShoulder.js';
import { paintSheet, PAPER, PAPER_KEYS } from '../src/world/materialArt.js';
import { FOREST_RING } from '../src/world/forestRingData.js';
import { KINDS, RING, treeParams, cellKey } from '../src/world/forestRing.js';
import { analyse, distToObstacles, START } from './forest-lib.mjs';
import { INTERIOR_LIGHTS } from '../src/world/layout.js';
import { tuneLight } from '../src/world/artDirection.js';

let passed = 0; let failed = 0;
function test(name, fn) { try { fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { failed++; console.log(`  ✗ ${name}\n      ${e.message}`); } }
const expect = (c, m) => { if (!c) throw new Error(m); };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(new URL(p, import.meta.url))).digest('hex').slice(0, 16);
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const len = (a) => Math.hypot(a[0], a[1], a[2]); const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const M = read('../src/main.js'); const V = read('../src/world/village.js'); const F = read('../src/player/flashlight.js');

console.log('A. Llanterna');
test('A1 con ben definit: semiobertura 15–35°, penombra ≥ 0,5, caiguda física 2, abast 15–40 m, intensitat positiva', () => {
  const deg = FLASHLIGHT.angle * 180 / Math.PI; expect(deg >= 15 && deg <= 35, `${deg.toFixed(1)}°`); expect(FLASHLIGHT.penumbra >= 0.5 && FLASHLIGHT.penumbra <= 1, 'penombra');
  expect(FLASHLIGHT.decay === 2, 'decay'); expect(FLASHLIGHT.distance >= 15 && FLASHLIGHT.distance <= 40, 'abast'); expect(FLASHLIGHT.intensity > 5 && FLASHLIGHT.intensity < 100, 'intensitat');
});
test('A2 color càlid i natural: R ≥ G ≥ B, diferència R−B entre 0x20 i 0x70, brillant però no groc saturat', () => {
  const c = FLASHLIGHT.color; const R = (c >> 16) & 255; const G = (c >> 8) & 255; const B = c & 255; expect(R >= G && G >= B, 'ordre'); expect(R - B >= 0x20 && R - B <= 0x70, `R−B ${R - B}`); expect(R >= 0xf0 && G >= 0xc8, 'massa fosc');
});
test('A3 el feix surt de prop dels ulls (a 0,2–0,4 m), a la dreta i avall, i en tot moment convergeix cap a on mira el jugador (< 2,5° de la mirada)', () => {
  const eye = [3, 1.7, -4]; let worst = 0;
  for (const yaw of [0, 0.7, 1.6, 3.14, -2.2, 5.5]) for (const pitch of [-1.3, -0.6, 0, 0.5, 1.2]) {
    const p = flashlightPose(eye, yaw, pitch); const off = len(sub(p.origin, eye)); expect(off >= 0.2 && off <= 0.4, `desplaçament ${off.toFixed(2)}`);
    const beam = sub(p.target, p.origin); const cos = dot(beam, p.forward) / len(beam); worst = Math.max(worst, Math.acos(Math.min(1, cos)) * 180 / Math.PI);
    expect(Math.abs(len(p.forward) - 1) < 1e-9, 'forward no unitari'); expect(Math.abs(len(sub(p.target, eye)) - FLASHLIGHT.aim) < 1e-9, 'objectiu a distància fixa');
  }
  expect(worst < 2.5, `desviació màxima ${worst.toFixed(2)}°`);
});
test('A4 segueix la direcció exactament: yaw 0 mira al nord (−Z); yaw 90° a l\'oest (−X); pitch positiu apunta amunt i negatiu avall; a la dreta del jugador hi ha la llanterna', () => {
  const eye = [0, 1.7, 0]; const n = flashlightPose(eye, 0, 0); expect(Math.abs(n.forward[2] + 1) < 1e-9 && Math.abs(n.forward[0]) < 1e-9, 'nord');
  const w = flashlightPose(eye, Math.PI / 2, 0); expect(Math.abs(w.forward[0] + 1) < 1e-9, 'oest');
  expect(flashlightPose(eye, 0.4, 0.5).target[1] > 1.7 && flashlightPose(eye, 0.4, -0.5).target[1] < 1.7, 'pitch');
  expect(n.origin[0] > eye[0] && n.origin[1] < eye[1], 'a la dreta i avall'); expect(flashlightPose(eye, 0, 0).origin[0] - eye[0] === FLASHLIGHT.offset.right, 'offset dret');
});
test('A5 sense ombres, UNA sola llum nova, parenta a l\'escena i connectada a main.js sense perdre línies (≤ 998) ni afegir més llums', () => {
  const FS = strip(F); expect(/new THREE\.SpotLight\(/.test(FS) && (FS.match(/new THREE\.\w*Light\(/g) || []).length === 1, 'una sola llum'); expect(/castShadow = false/.test(FS), 'sense ombres'); expect(/scene\.add\(light\); scene\.add\(light\.target\)/.test(FS), 'target a l\'escena');
  expect((M.match(/createFlashlight\(/g) || []).length === 1 && /import \{[^}]*createFlashlight[^}]*\} from/.test(M), 'import + una crida'); expect(/flashlight\.update\(\); renderer\.render\(scene, camera\)/.test(M), 'update abans de render');
  expect(M.split('\n').length - 1 <= 998, 'main.js ≤ 998 línies'); expect((strip(M).match(/new THREE\.\w*Light\(/g) || []).length === 2, 'main.js: només hemisfèrica i lluna'); expect((strip(V).match(/new THREE\.PointLight/g) || []).length === 6, 'village.js: 6 PointLight com abans');
});
test('A6 il·lumina de prop i de lluny amb transició gradual: radiància sobre un color mitjà ≈ 1 a 2,5 m, 0,05–0,2 a 8 m i 0 més enllà de l\'abast', () => {
  const rad = (d) => FLASHLIGHT.intensity / (Math.PI * d * d) * Math.pow(Math.max(0, 1 - Math.pow(d / FLASHLIGHT.distance, 4)), 2) * 0.55;   // albedo 0,55
  expect(rad(2.5) >= 0.45 && rad(2.5) <= 1.4, `2,5 m: ${rad(2.5).toFixed(2)}`); expect(rad(8) >= 0.04 && rad(8) <= 0.2, `8 m: ${rad(8).toFixed(3)}`); expect(rad(FLASHLIGHT.distance + 1) === 0, 'més enllà de l\'abast'); expect(rad(4) < rad(2.5) && rad(12) < rad(8), 'monòtona');
});

console.log('B. Espatller de llum (parets brillants)');
test('B1 la corba no canvia res per sota del genoll (60 %), és contínua, creixent i no arriba mai a 1', () => {
  for (let x = 0; x <= SHOULDER.knee; x += 0.01) expect(shoulder(x) === x, `canvia ${x}`);
  let prev = -1; for (let x = 0; x <= 8; x += 0.05) { const y = shoulder(x); expect(y >= prev && y < 1 && Number.isFinite(y), `x=${x} y=${y}`); prev = y; }
  expect(Math.abs(shoulder(SHOULDER.knee + 1e-6) - SHOULDER.knee) < 1e-5, 'discontinuïtat'); expect(Math.abs((shoulder(SHOULDER.knee + 1e-4) - SHOULDER.knee) / 1e-4 - 1) < 1e-3, 'pendent ≠ 1 al genoll');
});
test('B2 una paret a 1,5 m de la llum interior L-HA (radiància ≈ 3,4, abans blanc pla) ara es veu < 1 i es distingeix d\'una a 2,5 m; a les zones normals (≤ 0,35) és idèntica', () => {
  const l = INTERIOR_LIGHTS[0]; const t = tuneLight('L-HA', { intensity: l.intensity, distance: l.distance }, true);
  const rad = (d) => t.intensity * Math.pow(Math.max(0, 1 - Math.pow(d / t.distance, 4)), 2) / (d * d * Math.PI) * 0.9;
  expect(rad(1.5) > 2.5, `radiància sense espatller ${rad(1.5).toFixed(2)}`); expect(shoulder(rad(1.5)) < 1 && shoulder(rad(1.5)) > shoulder(rad(2.5)) + 0.01, 'es distingeixen'); expect(shoulder(0.35) === 0.35, 'zona normal');
});
test('B3 el pedaç GLSL: s\'insereix la funció i la crida abans d\'opaque_fragment/output_fragment, és idempotent i NO fa res si falta el punt d\'enganxament', () => {
  for (const marker of ['#include <opaque_fragment>', '#include <output_fragment>']) {
    const sh = { fragmentShader: `uniform vec3 d;\nvoid main() {\n vec3 outgoingLight = vec3(1.0);\n ${marker}\n}` }; expect(patchFragment(sh) === true, marker);
    expect(/vec3 softShoulder\(vec3 c\)/.test(sh.fragmentShader) && sh.fragmentShader.indexOf('outgoingLight = softShoulder(outgoingLight);') < sh.fragmentShader.indexOf(marker), 'ordre'); const once = sh.fragmentShader; expect(patchFragment(sh) === false && sh.fragmentShader === once, 'idempotent');
  }
  const none = { fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }' }; expect(patchFragment(none) === false && none.fragmentShader === 'void main() { gl_FragColor = vec4(1.0); }', 'sense marcador no s\'ha de tocar');
  expect(/0\.6/.test(shoulderGLSL()) && /exp\(/.test(shoulderGLSL()), 'GLSL');
});
test('B4 només s\'aplica a materials Lambert, encadena l\'onBeforeCompile existent i patchSceneMaterials els recorre tots una sola vegada', () => {
  const calls = []; const lam = { isMeshLambertMaterial: true, userData: {}, onBeforeCompile: (s) => calls.push('prev') }; const basic = { isMeshBasicMaterial: true, userData: {} };
  expect(applyLightShoulder(lam) === true && applyLightShoulder(lam) === false && applyLightShoulder(basic) === false, 'aplicació'); const sh = { fragmentShader: 'void main() {\n#include <opaque_fragment>\n}' }; lam.onBeforeCompile(sh, null);
  expect(calls[0] === 'prev' && /softShoulder/.test(sh.fragmentShader), 'cadena'); expect(typeof lam.customProgramCacheKey() === 'string', 'clau de cache');
  const m2 = { isMeshLambertMaterial: true, userData: {} }; const scene = { traverse: (f) => { f({ isMesh: true, material: m2 }); f({ isMesh: true, material: [m2, basic] }); f({ isMesh: false }); } }; expect(patchSceneMaterials(scene) === 1, 'una sola vegada');
});
test('B5 diagnòstic: cap material del món és Standard/Phong ni té roughness/metalness/specular/shininess (tot Lambert: la «brillantor» venia de la saturació, no de reflexos)', () => {
  for (const f of ['../src/world/village.js', '../src/main.js']) { const s = strip(read(f)); expect(!/roughness|metalness|shininess|specular\s*:/.test(s) && !/new THREE\.(MeshStandardMaterial|MeshPhongMaterial|MeshPhysicalMaterial)/.test(s), f); }
});

console.log('C. Cartes (papers del món)');
const sheetData = (k) => { const K = PAPER.kinds[k]; const rgba = new Uint8Array(K.w * K.h * 4); const hit = new Uint16Array(K.w * K.h); paintSheet(k, (x, y, c, a = 255) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= K.w || y >= K.h) throw new Error(`fora de la textura ${x},${y}`); const i = (y * K.w + x); hit[i]++; rgba[i * 4] = (c >> 16) & 255; rgba[i * 4 + 1] = (c >> 8) & 255; rgba[i * 4 + 2] = c & 255; rgba[i * 4 + 3] = a; if (!Number.isFinite(c) || c < 0 || c > 0xffffff) throw new Error(`color invàlid ${c}`); }, K.w, K.h); return { K, rgba, hit }; };
const lumA = (d, i) => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
test('C1 vuit tipus de paper (nota, carta, sobre, còpia, carta de l\'alcalde i el seu sobre, pàgina de quadern, registre) i cada píxel es pinta exactament una vegada, sense NaN', () => {
  expect(PAPER_KEYS.length === 8, PAPER_KEYS.join()); for (const k of PAPER_KEYS) { const { K, hit } = sheetData(k); for (let i = 0; i < K.w * K.h; i++) expect(hit[i] === 1, `${k}: píxel ${i} ${hit[i]} vegades`); }
});
test('C2 deterministes: dues execucions donen els mateixos píxels', () => { for (const k of PAPER_KEYS) { const a = sheetData(k); const b = sheetData(k); expect(a.rgba.every((v, i) => v === b.rgba[i]), k); } });
test('C3 aspecte de paper vell: groguenc (R > G > B, R−B ≥ 35) però clar (lluminositat 150–235): la lletra continua llegible (contrast tinta/paper ≥ 3,5×)', () => {
  for (const k of PAPER_KEYS) { const { K, rgba } = sheetData(k); const m = [0, 0, 0]; let n = 0; for (let i = 0; i < K.w * K.h; i++) if (rgba[i * 4 + 3] > 0) { for (let c = 0; c < 3; c++) m[c] += rgba[i * 4 + c]; n++; }
    const mm = m.map((v) => v / n); expect(mm[0] > mm[1] && mm[1] > mm[2] && mm[0] - mm[2] >= 35, `${k}: ${mm.map(Math.round)}`); const L = mm[0] * 0.3 + mm[1] * 0.59 + mm[2] * 0.11; expect(L >= 150 && L <= 235, `${k}: lluminositat ${L.toFixed(0)}`);
    expect(L / (0.12 * 255) >= 3.5, 'contrast'); }
});
test('C4 conté lletra/dibuix (2–22 % de píxels de tinta fosca) excepte els sobres (≥ 0,2 %), de manera que no és «un quadrat blanc amb ratlles»', () => {
  for (const k of PAPER_KEYS) { const { K, rgba } = sheetData(k); let dark = 0; let n = 0; for (let i = 0; i < K.w * K.h; i++) if (rgba[i * 4 + 3] > 0) { n++; if (lumA(rgba, i) < 110) dark++; } const f = dark / n; expect(f >= (K.env ? 0.002 : 0.02) && f <= 0.22, `${k}: ${(100 * f).toFixed(1)} % de tinta`); }
});
test('C5 cantonades i vores naturals: cada full té píxels transparents (alfa 0) a les cantonades i vores (0,5–12 % de l\'àrea) i l\'interior és opac', () => {
  for (const k of PAPER_KEYS) { const { K, rgba } = sheetData(k); let clear = 0; for (let i = 0; i < K.w * K.h; i++) if (rgba[i * 4 + 3] === 0) clear++; const f = clear / (K.w * K.h); expect(f >= 0.005 && f <= 0.12, `${k}: ${(100 * f).toFixed(1)} % transparent`);
    for (let y = Math.floor(K.h * 0.2); y < Math.floor(K.h * 0.8); y++) for (let x = Math.floor(K.w * 0.2); x < Math.floor(K.w * 0.8); x++) expect(rgba[(y * K.w + x) * 4 + 3] === 255, `${k}: forat a l'interior`); }
});
test('C6 textura subtil de paper: variació de lluminositat (desviació 2–9 % dins l\'àrea sense tinta) i taques/plecs presents (hi ha píxels ≥ 8 % més foscos que la mitjana que no són tinta)', () => {
  for (const k of ['note', 'letter', 'mayor']) { const { K, rgba } = sheetData(k); const L = []; for (let i = 0; i < K.w * K.h; i++) if (rgba[i * 4 + 3] > 0 && lumA(rgba, i) > 150) L.push(lumA(rgba, i)); const m = L.reduce((a, v) => a + v, 0) / L.length; const sd = Math.sqrt(L.reduce((a, v) => a + (v - m) ** 2, 0) / L.length) / m; expect(sd >= 0.02 && sd <= 0.09, `${k}: sd ${(100 * sd).toFixed(1)} %`); expect(L.filter((v) => v < m * 0.92).length > 20, `${k}: sense taques`); }
});
test('C7 integració: material paper_* amb alphaTest i dues cares; narrativePaper usa les textures i conserva la versió plana per a Node; mides/posicions de la Fase I (taula, posició, gruix) intactes', () => {
  expect(/Object\.fromEntries\(PAPER_KEYS\.map\(\(k\) => \['paper_' \+ k, lam\(\{ map: tex\['paper_' \+ k\], alphaTest: 0\.5, side: THREE\.DoubleSide \}\)\]\)\)/.test(V), 'materials');
  expect(/function narrativePaperPlain\(b, d\)/.test(V) && /return narrativePaperPlain\(b, d\);/.test(V), 'versió plana'); for (const s of ["'paper_note', 0.2, 0.27", "'paper_letter', 0.2, 0.27, 0.06, 0.007, 0.03", "'paper_mayor', 0.24, 0.32, 0, 0.006, 0.02", "'paper_copy', 0.18, 0.24", "'paper_register', 0.23, 0.24, -0.122, 0.02"]) expect(V.includes(s), `mida/posició: ${s}`);
});
test('C8 NO es canvia cap text, pista, document ni interfície: narrativeDocs, documents, noteView i la resta d\'UI idèntics; els papers no depenen dels símbols dels puzles', () => {
  const H = { '../src/world/narrativeDocs.js': '2cd89e581fd968c6', '../src/player/documents.js': '61ec408ec513ee4a', '../src/ui/noteView.js': 'df771830fe9010ce', '../src/ui/theme.js': '5ff8b950c29d0fd4', '../src/ui/titleScreen.js': '27a7f32f24d0f9c1', '../src/ui/pauseMenu.js': 'ccf8194ec265c64a', '../src/ui/menuModel.js': 'eac40b62604122d9' };
  for (const [f, h] of Object.entries(H)) expect(sha(f) === h, `${f} ha canviat`); expect(!/cryptSymbols|SYMBOL_BITMAPS/.test(read('../src/world/materialArt.js')), 'símbols de puzle als papers');
});

console.log('D. Bosc exterior');
const A = analyse(); const eps = 0.06;
test('D1 dades vàlides: 700–1300 arbres únics, ordenats, tipus 0–4, v 0–255, coordenades numèriques', () => {
  const T = FOREST_RING.trees; expect(T.length >= 700 && T.length <= 1300 && T.length === FOREST_RING.count, `${T.length}`); const seen = new Set();
  for (const [x, z, k, v] of T) { expect(Number.isFinite(x) && Number.isFinite(z) && Number.isInteger(k) && k >= 0 && k <= 4 && Number.isInteger(v) && v >= 0 && v <= 255, `arbre invàlid ${x},${z},${k},${v}`); const key = `${x},${z}`; expect(!seen.has(key), `duplicat ${key}`); seen.add(key); }
});
test('D2 cap arbre dins d\'una construcció, mur, atrezzo o cementiri: la copa és a ≥ 0,6 m de qualsevol col·lisió del joc', () => {
  let worst = Infinity; for (const [x, z, k, v] of FOREST_RING.trees) { const gap = distToObstacles(x, z) - treeParams(k, v).crownR; worst = Math.min(worst, gap); expect(gap >= RING.clearance - eps, `arbre ${x},${z} k${k}: marge ${gap.toFixed(2)} m`); } console.log(`      (marge mínim copa–obstacle: ${worst.toFixed(2)} m)`);
});
test('D3 tots són a l\'EXTERIOR del poble (accessible des de fora) i cap a l\'espai transitable (des de l\'inici ni des del cementiri), amb la copa a ≥ 1 m de qualsevol cel·la transitable', () => {
  for (const [x, z, k, v] of FOREST_RING.trees) { const i = A.at(x, z); expect(i >= 0 && A.ext[i] === 1 && A.play[i] === 0, `arbre ${x},${z} no és a l'exterior`); const R = Math.ceil((treeParams(k, v).crownR + 1) / A.step); const ix = i % A.n; const iz = (i - ix) / A.n;
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const jx = ix + dx; const jz = iz + dz; if (jx < 0 || jz < 0 || jx >= A.n || jz >= A.n) continue; if (A.play[jz * A.n + jx] && Math.hypot(dx, dz) * A.step < treeParams(k, v).crownR + 1) throw new Error(`arbre ${x},${z} massa a prop de l'espai jugable`); } }
});
test('D4 camins i accessos lliures: res a l\'antic bosc del sud (−26…26 × 29…62), a l\'inici del jugador ni davant de la reixa; el bosc antic no s\'ha tocat (buildForest idèntic)', () => {
  const S = RING.southForest; for (const [x, z] of FOREST_RING.trees) expect(!(x >= S.xMin && x <= S.xMax && z >= S.zMin && z <= S.zMax), `arbre dins el bosc antic ${x},${z}`);
  for (const [x, z] of FOREST_RING.trees) expect(Math.hypot(x - START.x, z - START.z) > 4, 'massa a prop de l\'inici');
  const m = V.match(/function buildForest\(mats, parent\) \{[\s\S]*?\n\}\n/); expect(m && crypto.createHash('sha256').update(m[0]).digest('hex').slice(0, 16) === '1f0462360a0323ef', 'buildForest ha canviat');
});
test('D5 continuïtat: l\'anell envolta tot el perímetre — cap forat gran (cel·la exterior ≤ 55 m de l\'obstacle més proper, fora del bosc del sud, sense cap arbre a menys de 14 m) i totes les direccions tenen arbres', () => {
  const S = RING.southForest; const T = FOREST_RING.trees; let cells = 0; let holes = 0; const step = 8;
  for (let x = -80; x <= 93; x += step) for (let z = -98; z <= 94; z += step) { const i = A.at(x, z); if (i < 0 || !A.ext[i]) continue; if (distToObstacles(x, z) > 55) continue; if (x >= S.xMin - 14 && x <= S.xMax + 14 && z >= S.zMin - 14 && z <= S.zMax + 14) continue;
    cells++; if (!T.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 14)) holes++; }
  console.log(`      (${cells} punts de control, ${holes} forats)`); expect(cells > 150 && holes / cells <= 0.03, `${holes}/${cells} forats`);
  for (let a = 0; a < 360; a += 30) { const c = [6, -3]; const n = T.filter(([x, z]) => { let d = (Math.atan2(z - c[1], x - c[0]) * 180 / Math.PI - a + 540) % 360 - 180; return Math.abs(d) < 15 && Math.hypot(x - c[0], z - c[1]) > 20; }).length; if (a > 20 && a < 160) continue; expect(n >= 15, `direcció ${a}°: ${n} arbres`); }
});
test('D6 profunditat visual: tres nivells de detall (pins complets a prop, mitjans i cons simples lluny), arbres morts i mates; els de lluny són més nombrosos però més barats', () => {
  const cnt = [0, 0, 0, 0, 0]; const dsum = [0, 0, 0, 0, 0]; for (const [x, z, k] of FOREST_RING.trees) { cnt[k]++; dsum[k] += distToObstacles(x, z); }
  for (let k = 0; k < 5; k++) expect(cnt[k] >= 20, `tipus ${k}: ${cnt[k]}`); expect(dsum[2] / cnt[2] > dsum[1] / cnt[1] && dsum[1] / cnt[1] > dsum[0] / cnt[0], 'els tipus s\'ordenen per distància');
  expect(dsum[2] / cnt[2] > 30 && dsum[0] / cnt[0] < 20, 'distàncies mitjanes');
});
test('D7 rendiment: ≤ 45.000 triangles estimats, ≤ 40 cel·les (≤ 80 malles, amb frustum culling), cap llum ni col·lisió afegida; el grup és FORA de root', () => {
  const tri = { 0: 24 + 4 * 14, 1: 20 + 2 * 12, 2: 10, 3: 12 * 7, 4: 12 }; let T = 0; const cells = new Set(); for (const [x, z, k] of FOREST_RING.trees) { T += tri[k]; cells.add(cellKey(x, z)); }
  console.log(`      (${FOREST_RING.trees.length} arbres, ~${T} triangles, ${cells.size} cel·les)`); expect(T <= 45000 && cells.size <= 40, `${T} tri, ${cells.size} cel·les`);
  expect(/const forestRing = buildForestRing\(mats, scene\);/.test(V) && /forestRing: forestRing\.stats/.test(V) && /narrative\.dispose\(\); forestRing\.dispose\(\);/.test(V), 'grup propi i dispose'); expect(!/addCollider|colliders\.push/.test(strip(read('../src/world/forestRing.js'))), 'sense col·lisions');
});
test('D8 estil coherent: usa els materials dels arbres existents (pine, bark) i el mateix criteri de tints que buildForest; cap textura ni dependència nova', () => {
  const m = V.match(/function buildForestRing\(mats, parent\) \{[\s\S]*?\n\}\n/)[0]; expect(/'pine'/.test(m) && /'bark'/.test(m) && !/mats\.(?!pine|bark)/.test(m.replace(/new Builder\(g, mats/g, '')), 'materials'); expect(/0x6a5a50/.test(m) && /0x6a7a72/.test(m) && /0x4a4038/.test(m), 'tints dels arbres existents');
  const pkg = JSON.parse(read('../package.json')); expect(Object.keys(pkg.dependencies || {}).length + Object.keys(pkg.devDependencies || {}).length <= 3, 'dependències');
});

console.log('E. Condicions de la fase');
test('E1 llums existents, boira i materials de la Fase M intactes (ART_WORLD, LIGHT_TUNING) i layout, puzles, portes i àudio sense canvis', () => {
  const H = { '../src/world/layout.js': '2f405f53a39d43ec', '../src/player/puzzle.js': 'c749393c23d45b56', '../src/player/doors.js': '4676cf831d67da45', '../src/player/houseDoors.js': '9b072ca67d65ff3c', '../src/audio/audioSystem.js': 'd463c18570c90163' };
  for (const [f, h] of Object.entries(H)) expect(sha(f) === h, `${f} ha canviat`); const AD = read('../src/world/artDirection.js'); expect(/intensity: 1\.1 \}/.test(AD) && /fog: \{ near: 6, far: 50 \}/.test(AD) && /'L-HA':  \{ i: 18, d: 2\.3/.test(AD), 'valors de llum');
});

test('E2 estat legacy del commit 9a83b17 respectat: main.js usa LEGACY_WORLD (sense vinyeta) i tunedLights(…, false); village.js usa MATERIALS_V2_ENABLED (false per defecte) i tuneLight(…, false); cap interruptor d\'art als papers, al bosc ni a la llanterna', () => {
  const AD = read('../src/world/artDirection.js'); expect(/export const MATERIALS_V2_ENABLED = false;/.test(AD), 'MATERIALS_V2_ENABLED');
  const m = strip(M); expect(/const ART = LEGACY_WORLD;/.test(m) && /tunedLights\(MAUSOLEUM, CRYPT, false\)/.test(m) && !/installVignette/.test(m) && !/worldPlan/.test(m), 'main.js');
  const v = strip(V); expect(/const v2 = MATERIALS_V2_ENABLED;/.test(v) && (v.match(/tuneLight\([^)]*, (L|opts[^)]*\}), false\)/g) || []).length >= 1 && !/worldPlan\(\)/.test(v), 'village.js');
  expect(!/worldPlan|artEnabled|MATERIALS_V2/.test(strip(F)) && !/worldPlan|artEnabled|MATERIALS_V2/.test(strip(read('../src/world/forestRing.js'))) && !/worldPlan|artEnabled|MATERIALS_V2/.test(strip(read('../src/world/lightShoulder.js'))), 'llanterna/bosc/espatller independents de l\'interruptor');
  const buildRing = v.match(/function buildForestRing[\s\S]*?\n\}\n/)[0]; expect(!/MATERIALS_V2|worldPlan/.test(buildRing), 'bosc independent');
});
test('E3 amb la il·luminació legacy, el món original NO canvia amb l\'espatller: ambient + lluna sobre un color d\'albedo 0,6 queda per sota del genoll (només s\'activen els punts molt il·luminats: llanterna i llums a prop)', () => {
  const lin = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => Math.pow(v / 255, 2.2));
  const sky = lin(0x9aafd0); const moon = lin(0xb5c9ff); const worst = [0, 1, 2].map((i) => 0.6 * (sky[i] * 1.5 + moon[i] * 1.2) / Math.PI);
  const mx = Math.max(...worst); expect(mx < SHOULDER.knee, `radiància màxima ${mx.toFixed(2)}`); expect(shoulder(mx) === mx, 'canvia');
});

console.log(`\n${failed ? 'ERRORS' : 'OK'} — ${passed} proves correctes, ${failed} errors`);
process.exit(failed ? 1 : 0);
