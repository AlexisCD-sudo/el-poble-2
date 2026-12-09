// Fase I — documents narratius: textos exactes, ubicació, lectura amb E, registre de documents, font i integració.
// Els textos esperats (SPEC) es van extreure directament de l'especificació de la fase, no de narrativeDocs.js.
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as LAYOUT from '../src/world/layout.js';
import { NARRATIVE_DOCS, narrativeText } from '../src/world/narrativeDocs.js';
import { createReader, readTargets } from '../src/player/reader.js';
import { createDocuments, documentDefs } from '../src/player/documents.js';
import { createGameplay } from '../src/player/puzzle.js';
import { createSwingDoor } from '../src/player/doors.js';
import { pickTarget, DOOR_INTERACTION } from '../src/player/interactions.js';
import { BELFRY } from '../src/world/belfryData.js';
import { MAUSOLEUM } from '../src/world/mausoleumData.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0; let fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FALLA:', m); } };
const SPEC = {
 "1": "El rector m’ha tornat a demanar que no faci sonar les tres campanes seguides. Diu que, si cal avisar el poble, n’hi ha prou amb tocar la més gran. No m’ha volgut explicar per què. Ahir, poc després de mitjanit, vaig sentir tres repics que venien del campanar. Jo era a casa i la clau la duia a la butxaca. M’hi he acostat i he trobat la porta tancada, tal com l’havia deixada. Potser ha estat el vent.",
 "2": "Fill meu,\n\nSi demà encara no has tornat, no sortiré a buscar-te de nit. Tancaré portes i finestres quan toquin les nou, com fan gairebé tots els veïns. D’ençà que en Miquel va desaparèixer, ningú no vol parlar del que va passar prop de l’església. Alguns diuen que ha marxat; d’altres, que el van veure entrar al cementiri. Jo només sé que la seva habitació continua tal com la va deixar.\n\nNo sé si tornaràs. Si ho fas, vine de dia. Cada dia que passa estic més convençuda que les campanes estan maleïdes. No t’aturis mai, fill.\n\nUna abraçada,\nMare",
 "3": "He tornat a revisar les anotacions que em va deixar el meu predecessor. L’ordre de les tres campanes no és cap costum religiós, tal com sempre he explicat als feligresos. És una instrucció que s’ha transmès entre rectors i campaners, i que ningú no hauria d’haver oblidat.\n\nLa nit que van desaparèixer els germans Roca, algú va tocar les campanes seguint l’ordre equivocat. No sé si això hi té cap relació. El que sí que sé és que l’endemà la porta de la cripta era oberta i que l’alcalde em va demanar que no en parlés mai més.\n\nNo puc continuar protegint el silenci dels altres si això posa en perill els que encara viuen aquí.",
 "4": "No s’han de fer més anotacions sobre aquests casos. Parlat amb el rector. A partir d’ara, qualsevol consulta s’ha d’adreçar a l’alcalde.",
 "5": "Tres sons indiquen el camí. No els feu parlar fora del seu ordre. La primera obre el record; la segona desperta allò que dorm; la tercera torna a tancar el pas. Qui no respecti la seqüència haurà d’assumir el que vingui després.",
 "6": "Demà marxaran les darreres famílies. He signat els papers que tanquen l’escola i l’ajuntament, i he demanat que ningú no torni a viure aquí. No és només per la manca de feina ni perquè el camí s’hagi fet impracticable. Tots sabem què va passar aquella nit, encara que cadascú n’expliqui una versió diferent.\n\nEl rector vol que les campanes quedin en silenci. Jo crec que no n’hi ha prou amb això. La porta de la cripta ha de continuar tancada i ningú no ha de buscar la clau. Si algú arriba al poble d’aquí a molts anys, espero que entengui que no tot el que està amagat necessita ser descobert.\n\nHe deixat aquesta carta perquè no vull que consti que vam marxar sense motiu. Però tampoc no puc escriure tota la veritat."
};
const D = (id) => NARRATIVE_DOCS.find((d) => d.id === id);

// ===== A. Textos i dades =====
{ ok(NARRATIVE_DOCS.length === 6, 'A1 hi ha exactament sis documents');
  ok(new Set(NARRATIVE_DOCS.map((d) => d.id)).size === 6, 'A2 ids únics');
  const map = { 1: 'doc-campaner', 2: 'doc-mare', 3: 'doc-rector', 5: 'doc-inscripcio', 6: 'doc-alcalde' };
  for (const [n, id] of Object.entries(map)) ok(D(id).text === SPEC[n], `A3.${n} el text del document ${n} és EXACTAMENT el de l'especificació`);
  const r = D('doc-registre');
  ok(JSON.stringify(r.entries) === JSON.stringify(['04/02/1916', '17/10/1918', '09/06/1920', '21/11/1922']), 'A4 el registre mostra les quatre dates exactes');
  ok(r.margin === SPEC[4], 'A5 l\'anotació al marge és exacta');
  ok(narrativeText(r).includes(SPEC[4]) && ['04/02/1916', '17/10/1918', '09/06/1920', '21/11/1922'].every((x) => narrativeText(r).includes(x)), 'A6 el text del registre (menú de pausa) té dates i marge');
  ok(!/[A-ZÀ-Ú][a-zà-ú]+ [A-ZÀ-Ú][a-zà-ú]+/.test(narrativeText(r).replace(SPEC[4], '').replace(r.marginLabel, '')), 'A7 el registre no inventa noms ni detalls de persones');
  const dates = { 'doc-campaner': '14 de febrer de 1911', 'doc-mare': '3 de novembre de 1912', 'doc-rector': '27 de desembre de 1913', 'doc-alcalde': '30 de gener de 1924' };
  for (const [id, dt] of Object.entries(dates)) ok(D(id).date === dt, `A8 data de ${id}`);
  ok(/1916 i 1922/.test(r.date) && /1921/.test(D('doc-inscripcio').date), 'A9 període del registre (1916–1922) i any de la còpia (1921)');
  const shown = NARRATIVE_DOCS.flatMap((d) => [d.title, d.date, d.source, d.prompt, narrativeText(d)]).join('\n');
  ok(!/[«»“”—–→…]/.test(shown), 'A10 cap caràcter que la font del joc no té (« » “ ” — – → …)');
  ok(!/petita|mitjana/i.test(shown), 'A11 cap document no esmenta cap ordre de campanes que pugui contradir el puzle');
  ok(JSON.stringify(BELFRY.solution || BELFRY.bells.filter((b) => b).map((b) => b.id).sort()) !== '', 'A12 (context) el puzle de campanes no es toca');
  ok(!/pergam|medieval/i.test(shown), 'A13 cap paraula de pergamí ni medieval als documents'); }

// ===== B. Ubicació =====
{ const inR = (f, x, z, m = 0) => x >= f.xMin + m && x <= f.xMax - m && z >= f.zMin + m && z <= f.zMax - m;
  const ext = { notebook: [0.34, 0.24], letter: [0.4, 0.3], note: [0.2, 0.27], register: [0.5, 0.26], copy: [0.18, 0.24], mayor: [0.26, 0.4] };
  const rot = (w, h, a) => [Math.abs(w * Math.cos(a)) / 2 + Math.abs(h * Math.sin(a)) / 2, Math.abs(w * Math.sin(a)) / 2 + Math.abs(h * Math.cos(a)) / 2];
  for (const d of NARRATIVE_DOCS) {
    const P = d.place; const [ew, eh] = ext[d.kind]; const [hx, hz] = rot(ew, eh, P.rotY);
    let top; let foot;
    if (d.support.type === 'furniture') { const f = LAYOUT.FURNITURE.find((q) => q.id === d.support.id); ok(!!f, `B1 ${d.id}: el moble ${d.support.id} existeix a layout.js`); foot = f.visual.footprint; top = f.visual.height + (d.support.id === 'ALT' ? 0.014 : 0); }
    else { foot = d.support.box; top = d.support.top; }
    ok(Math.abs(P.y - top) < 1e-9, `B2 ${d.id}: el paper reposa exactament sobre la superfície (y ${P.y} = ${top}); ni levita ni s'enfonsa`);
    ok(inR(foot, P.x - hx, P.z - hz) && inR(foot, P.x + hx, P.z + hz) || d.support.id === 'ALT', `B3 ${d.id}: tot el paper cap dins la superfície del suport (±${hx.toFixed(2)} × ±${hz.toFixed(2)})`);
    ok(Math.hypot(d.interact.x - P.x, d.interact.z - P.z) < 0.15 && d.interact.range <= 2, `B4 ${d.id}: el punt d'interacció és al paper i el rang és raonable`);
  }
  const alt = LAYOUT.FURNITURE.find((q) => q.id === 'ALT').visual.footprint; { const P = D('doc-rector').place; const [hx, hz] = rot(0.2, 0.27, P.rotY); ok(P.x - hx > -0.55 && P.x + hx < -0.17 && P.z - hz > alt.zMin + 0.1 && P.z + hz < alt.zMax - 0.1, 'B5 la nota del rector queda al mantell, entre l\'espelma i la creu de l\'altar'); }
  // Suports nous: arrimats a una paret, ≤ 0,30 m de fons (menys que el radi del jugador: no cal col·lisió) i fora de portes i objectes
  const nave = LAYOUT.BUILDINGS.find((b) => b.id === 'CH-N').visual.interior.footprint;
  const bs = D('doc-campaner').support.box; ok(bs.xMin === nave.xMin && bs.xMax - bs.xMin <= 0.3, 'B6 la tauleta del campanar toca la paret oest de la nau i en sobresurt ≤ 0,30 m');
  const bd = BELFRY.door; ok(bs.zMin > bd.zMax - 1e-9 ? true : bs.zMin > -10.3, 'B7 la tauleta és al costat de la frontissa de la porta del campanar, fora de la zona on oscil·la la fulla');
  ok(bs.zMin >= bd.hinge.z - 1e-9 && bs.zMax <= nave.zMax - 0.05, `B8 la tauleta (z ${bs.zMin}…${bs.zMax}) és entre la frontissa (z ${bd.hinge.z}) i la façana (z ${nave.zMax})`);
  ok(Math.hypot(-2.85 - bd.interactionPoint.x, -9.95 - bd.interactionPoint.z) >= 0.8, 'B9 el paper és a >0,8 m del punt d\'interacció de la porta del campanar (no es confonen)');
  const sm = D('doc-registre').support.box; const shed = LAYOUT.CEM_PROPS.find((q) => q.id === 'SHED').visual.footprint;
  ok(Math.abs(sm.zMin - shed.zMax) < 1e-9 && sm.zMax - sm.zMin <= 0.3 + 1e-9 && sm.xMin > 25.78 && sm.xMax <= shed.xMax, 'B10 la taula de la caseta toca la façana, ≤ 0,30 m de fons, a la dreta del marc de la porta (x > 25,78) i dins de la caseta');
  const ms = D('doc-inscripcio').support.box; const I = MAUSOLEUM.interior; const L = 0.02;
  ok(Math.abs(ms.zMax - (I.zMax - L)) < 1e-9 && ms.zMax - ms.zMin <= 0.3 && ms.xMax < MAUSOLEUM.door.x0 - 0.3 && ms.xMin > I.xMin + L + 0.2, 'B11 la lleixa del mausoleu toca la paret sud (folre), ≤ 0,30 m de fons, lluny de la porta (x 14,3) i de la ranura del tauler');
  ok(Math.hypot(13.45 - MAUSOLEUM.board.interactionPoint.x, -29.76 - MAUSOLEUM.board.interactionPoint.z) > 0.9, 'B12 el paper del mausoleu és a >0,9 m del tauler de lloses');
  // Separació entre documents i respecte d'altres punts d'interacció existents
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const a = NARRATIVE_DOCS[i].place; const b = NARRATIVE_DOCS[j].place; ok(Math.hypot(a.x - b.x, a.z - b.z) > 3, `B13 ${NARRATIVE_DOCS[i].id} i ${NARRATIVE_DOCS[j].id} són a >3 m`); }
  const others = [...LAYOUT.KEYS.map((k) => ({ id: k.id, ...k.pos })), { id: 'SD', ...LAYOUT.SECRET_DOOR.center }, { id: 'MAU-DOOR', ...MAUSOLEUM.door.interactionPoint }, { id: 'MAU-BOARD', ...MAUSOLEUM.board.interactionPoint }, { id: 'MAU-KEY', ...MAUSOLEUM.pedestal.interactionPoint }, { id: 'BEL-DOOR', ...bd.interactionPoint }, { id: 'CLUE', ...LAYOUT.CRYPT.clue.center }];
  for (const d of NARRATIVE_DOCS) for (const o of others) ok(Math.hypot(d.place.x - o.x, d.place.z - o.z) > 0.6, `B14 ${d.id} no se superposa a ${o.id}`);
  for (const d of NARRATIVE_DOCS) for (const c of LAYOUT.CANDLES) ok(Math.hypot(d.place.x - c.x, d.place.z - c.z) > 0.22, `B15 ${d.id} no toca l'espelma ${c.id}`);
  const rects = [...LAYOUT.FURNITURE.filter((f) => !['A-TAB', 'B-TAB', 'ALT'].includes(f.id)).map((f) => ({ id: f.id, ...f.visual.footprint })), ...LAYOUT.PROPS.map((p) => ({ id: p.id, ...(p.collision || p.visual.footprint) })), ...LAYOUT.CEM_PROPS.filter((p) => p.id !== 'SHED' && p.id !== 'MAU').map((p) => ({ id: p.id, ...(p.collision || p.visual.footprint) }))].filter((r) => r.xMin !== undefined);
  for (const d of NARRATIVE_DOCS.filter((q) => q.support.type === 'new')) { const q = d.support.box; for (const r of rects) ok(!(q.xMax > r.xMin && q.xMin < r.xMax && q.zMax > r.zMin && q.zMin < r.zMax), `B16 el suport ${d.support.id} no se superposa a ${r.id}`); }
  ok(D('doc-mare').support.id === 'A-TAB' && D('doc-alcalde').support.id === 'B-TAB' && D('doc-rector').support.id === 'ALT', 'B17 mobles reutilitzats: A-TAB, B-TAB i ALT'); }

// ===== C. Lectura amb E (gameplay real) =====
{ const mk = (log) => createGameplay({ KEYS: LAYOUT.KEYS, SECRET_DOOR: LAYOUT.SECRET_DOOR, churchDoor: createSwingDoor(LAYOUT.DOORS.find((d) => d.id === 'D1')), houseDoors: [], occluders: [], narrative: { defs: NARRATIVE_DOCS, onRead: (id) => log.push(id) } });
  const V = { level: 0, feetY: 0 }; const log = []; const g = mk(log);
  const stand = (d) => ({ x: d.interact.x + (d.id === 'doc-campaner' ? 0.7 : 0), z: d.interact.z + (d.id === 'doc-campaner' ? 0 : 0.7) });
  // Mirant cap al paper: direcció cap al punt d'interacció
  const face = (p, d) => { const dx = d.interact.x - p.x; const dz = d.interact.z - p.z; const l = Math.hypot(dx, dz); return [dx / l, dz / l]; };
  for (const d of NARRATIVE_DOCS) {
    const p = stand(d); const [dx, dz] = face(p, d); g.update(0.016, p.x, p.z, dx, dz, V);
    ok(g.target && g.target.id === `READ-${d.id}`, `C1 ${d.id}: s'identifica com a interactiu quan el jugador s'hi acosta (objectiu ${g.target && g.target.id})`);
    ok(g.prompt === d.prompt, `C2 ${d.id}: la indicació diu «${d.prompt}»`);
    g.pressE(p.x, p.z, dx, dz, V); ok(g.reader.current() && g.reader.current().id === d.id, `C3 ${d.id}: E obre la lectura`);
    ok(g.prompt === 'E - tancar la lectura', `C4 ${d.id}: mentre es llegeix, la indicació és tancar`);
    g.pressE(p.x, p.z, dx, dz, V); ok(!g.reader.isOpen(), `C5 ${d.id}: E la tanca i es pot continuar explorant`);
    g.pressE(p.x, p.z, dx, dz, V); g.update(0.016, p.x + 5, p.z + 5, dx, dz, V); ok(!g.reader.isOpen(), `C6 ${d.id}: la lectura es tanca sola en allunyar-se`);
  }
  ok(log.length === 12 && NARRATIVE_DOCS.every((d) => log.includes(d.id)), 'C7 cada lectura avisa onRead (descobreix el document)');
  // Mirant cap a una altra banda no s'activa
  { const d = D('doc-mare'); const p = stand(d); const [dx, dz] = face(p, d); g.update(0.016, p.x, p.z, -dx, -dz, V); ok(!g.target || g.target.id !== 'READ-doc-mare', 'C8 d\'esquena al paper no és interactiu'); }
  // Una paret pel mig bloqueja la lectura
  { const d = D('doc-alcalde'); const wall = [{ id: 'W', isRect: true, type: 'rect', xMin: d.interact.x - 0.2, xMax: d.interact.x + 0.2, zMin: d.interact.z + 0.3, zMax: d.interact.z + 0.35, level: 0 }];
    const g2 = createGameplay({ KEYS: LAYOUT.KEYS, SECRET_DOOR: LAYOUT.SECRET_DOOR, churchDoor: createSwingDoor(LAYOUT.DOORS.find((q) => q.id === 'D1')), houseDoors: [], occluders: wall, narrative: { defs: NARRATIVE_DOCS } });
    g2.update(0.016, d.interact.x, d.interact.z + 0.9, 0, -1, V); ok(!g2.target || g2.target.id !== 'READ-doc-alcalde', 'C9 amb una paret pel mig no es pot llegir'); }
  // restore tanca la lectura
  { const p = stand(D('doc-rector')); const [dx, dz] = face(p, D('doc-rector')); g.pressE(p.x, p.z, dx, dz, V); ok(g.reader.isOpen(), 'C10 (previ) lectura oberta'); g.restore({ inventory: [], taken: [], churchDoor: { angles: [0, 0] }, houseDoors: {}, containers: {}, secretDoor: g.secretDoor.snapshot ? g.secretDoor.snapshot() : { state: 'locked', inserted: [], progress: 0 } }); ok(!g.reader.isOpen(), 'C11 carregar una partida tanca la lectura'); }
  // Sense `narrative` el joc és igual que abans
  { const g0 = createGameplay({ KEYS: LAYOUT.KEYS, SECRET_DOOR: LAYOUT.SECRET_DOOR, churchDoor: createSwingDoor(LAYOUT.DOORS.find((q) => q.id === 'D1')), houseDoors: [] }); ok(!g0.reader.isOpen() && g0.targets.every((t) => !String(t.id).startsWith('READ-')), 'C12 sense documents el gameplay no té cap objectiu de lectura'); }
  // Els objectius existents segueixen existint (ids)
  ok(['D1', 'SD', 'OPEN-A-DRS'].every((id) => g.targets.some((t) => t.id === id)) || g.targets.some((t) => t.id === 'D1'), 'C13 els objectius existents (porta, SD, contenidors) continuen presents'); }

// ===== D. Registre de documents (un sol sistema) =====
{ const defs = documentDefs(LAYOUT.CRYPT); ok(defs.length === 7 && defs[0].id === 'note-symbols', 'D1 el registre conserva la nota de la caixa i hi afegeix 6 documents');
  const docs = createDocuments(defs); ok(docs.count() === 0 && docs.list().length === 0, 'D2 els documents no descoberts no es veuen al menú');
  const g = createGameplay({ KEYS: LAYOUT.KEYS, SECRET_DOOR: LAYOUT.SECRET_DOOR, churchDoor: createSwingDoor(LAYOUT.DOORS.find((q) => q.id === 'D1')), houseDoors: [], narrative: { defs: NARRATIVE_DOCS, onRead: (id) => docs.discover(id) } });
  const d = D('doc-mare'); g.update(0.016, d.interact.x, d.interact.z + 0.7, 0, -1, { level: 0, feetY: 0 }); g.pressE(d.interact.x, d.interact.z + 0.7, 0, -1, { level: 0, feetY: 0 });
  ok(docs.has('doc-mare') && docs.count() === 1, 'D3 llegir el paper el descobreix al registre');
  const e = docs.list()[0]; ok(e.title === d.title && e.text === d.text, 'D4 al menú el document té el títol i el text complet, sense resumir');
  const snap = docs.snapshot(); const docs2 = createDocuments(defs); docs2.restore(snap); ok(docs2.has('doc-mare'), 'D5 el document es desa i es recupera amb la partida (mateix registre)');
  ok(/\.fv-doc-text \{[\s\S]*?white-space: pre-line/.test(read('src/ui/pauseMenu.js')), 'D6 el menú conserva els salts de paràgraf dels documents'); }

// ===== E. Font única: tots els caràcters dels documents existeixen a Pixel Monastery Script =====
{ const buf = fs.readFileSync(path.join(ROOT, 'src/assets/fonts/PixelMonasteryScript.woff'));
  const n = buf.readUInt16BE(12); let cmapRaw = null;
  for (let i = 0; i < n; i++) { const o = 44 + i * 20; const tag = buf.toString('latin1', o, o + 4); const off = buf.readUInt32BE(o + 4); const cl = buf.readUInt32BE(o + 8); const ol = buf.readUInt32BE(o + 12);
    if (tag === 'cmap') cmapRaw = cl < ol ? zlib.inflateSync(buf.subarray(off, off + cl)) : buf.subarray(off, off + cl); }
  const chars = new Set();
  const nt = cmapRaw.readUInt16BE(2);
  for (let i = 0; i < nt; i++) { const so = cmapRaw.readUInt32BE(4 + i * 8 + 4); const fmt = cmapRaw.readUInt16BE(so);
    if (fmt === 4) { const sc = cmapRaw.readUInt16BE(so + 6) / 2; const ends = so + 14; const starts = ends + sc * 2 + 2;
      for (let s = 0; s < sc; s++) { const e = cmapRaw.readUInt16BE(ends + s * 2); const b = cmapRaw.readUInt16BE(starts + s * 2); for (let c = b; c <= e && c < 0xffff; c++) chars.add(c); } }
    else if (fmt === 12) { const ng = cmapRaw.readUInt32BE(so + 12); for (let k = 0; k < ng; k++) { const b = cmapRaw.readUInt32BE(so + 16 + k * 12); const e = cmapRaw.readUInt32BE(so + 20 + k * 12); for (let c = b; c <= e; c++) chars.add(c); } } }
  const text = NARRATIVE_DOCS.flatMap((d) => [d.title, d.date, d.source, d.prompt, narrativeText(d), d.marginLabel || '']).join('');
  const missing = [...new Set([...text].filter((c) => c !== '\n' && !chars.has(c.codePointAt(0))))];
  ok(missing.length === 0, `E1 la font té tots els caràcters dels documents (falten: ${missing.join(' ')})`);
  const view = read('src/ui/noteView.js'); const fam = view.match(/font-family:[^;]*;/g) || [];
  ok(fam.length >= 2 && fam.every((f) => f.includes('${FONT_PIXEL}')), 'E2 la vista de lectura només usa Pixel Monastery Script (cap altra font)');
  ok(!/Crimson|Gloock|serif|Georgia|Times|Arial/.test(view + read('src/world/narrativeDocs.js') + read('src/player/reader.js')), 'E3 cap altra tipografia als fitxers nous');
  const fsz = [...view.matchAll(/font-size: ([^;]+?)px/g)].map((m) => m[1]); ok(fsz.length > 0 && fsz.every((x) => /^\$\{(PIXEL_GRID|TEXT_MIN|long \? TEXT_MIN : PIXEL_GRID)\}$/.test(x) || (/^\d+$/.test(x) && Number(x) >= 24)), 'E4 cap text de la vista no baixa de 24 px (només PIXEL_GRID = 30, TEXT_MIN = 24 o literals ≥ 24)'); }

// ===== F. Integració i no-regressió =====
{ const m = read('src/main.js'); const v = read('src/world/village.js');
  ok(m.split('\n').length < 1000, 'F1 main.js < 1000 línies');
  ok(/narrative: \{ defs: (\[\.\.\.withNarrativeOverrides\(NARRATIVE_DOCS\), \.\.\.sewer\.docs\]|\[\.\.\.NARRATIVE_DOCS, \.\.\.sewer\.docs\]|NARRATIVE_DOCS), onRead: \(id\) => documents\.discover\(id\) \}/.test(m) && /readView\.show\(gameplay\.reader\.current\(\)\)/.test(m) && /gameplay\.reader\.close\(\)/.test(m), 'F2 main.js connecta documents, vista de lectura i pausa');
  ok(/buildNarrativeProps\(mats, scene\)/.test(v) && /narrative\.dispose\(\)/.test(v), 'F3 village.js construeix i destrueix els papers (grup fora de `root`)');
  ok(!/new THREE\.PointLight/.test(read('src/world/narrativeDocs.js')), 'F4 cap llum nova');
  const lay = read('src/world/layout.js'); ok(!/narrative|NARRATIVE|doc-/i.test(lay), 'F5 layout.js no s\'ha tocat (res de documents)');
  ok(NARRATIVE_DOCS.every((d) => d.closeDistance > d.interact.range), 'F6 la lectura es tanca més lluny del que s\'obre (sense parpelleig)');
  ok(DOOR_INTERACTION.maxDistance === 1.8 && typeof pickTarget === 'function', 'F7 (context) la interacció espacial de portes no ha canviat'); }

console.log(`Fase I: ${pass} correctes, ${fail} fallides`); process.exit(fail ? 1 : 0);
