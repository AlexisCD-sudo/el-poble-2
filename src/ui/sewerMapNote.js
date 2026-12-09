// =====================================================================
// THE FORGOTTEN VILLAGE — MINIMAPA DE LES CLAVEGUERES, dibuixat a la carta del fosser (Fase R2)
// =====================================================================
// El lector de documents (ui/noteView.js) està protegit i només mostra text. Aquest mòdul NO el modifica: quan el lector té oberta la carta
// del fosser, afegeix un petit dibuix (canvas + llegenda) dins del mateix paper, abans de la línia «E - tancar la lectura».
// `sewerMapModel` és pur (sense DOM) i es prova a Node; `createSewerMapNote` només toca el DOM si n'hi ha.
// =====================================================================
import { SEWER_AREAS, SEWER_DOCS, BELL_GATE, BIG_DOOR, GEARS, SEWER } from '../world/sewerData.js';

export const SEWER_MAP_DOC = 'doc-fosser-carta';
const INK = '#2a2013'; const RED = '#8a2a22'; const GOLD = '#8a6a1e'; const BLUE = '#2a3a76';

// Cel·les de 0,5 m: 1 = camí. Marques en cel·les (entrada, reixa de les campanes, porta gran, rodes).
export function sewerMapModel(areas = SEWER_AREAS, res = 0.5) {
  const x0 = Math.floor(Math.min(...areas.map((a) => a.xMin)) / res) * res - res; const x1 = Math.ceil(Math.max(...areas.map((a) => a.xMax)) / res) * res + res;
  const z0 = Math.floor(Math.min(...areas.map((a) => a.zMin)) / res) * res - res; const z1 = Math.ceil(Math.max(...areas.map((a) => a.zMax)) / res) * res + res;
  const w = Math.round((x1 - x0) / res); const h = Math.round((z1 - z0) / res); const cells = new Uint8Array(w * h);
  const cx = (x) => Math.floor((x - x0) / res); const cz = (z) => Math.floor((z - z0) / res);
  for (const a of areas) for (let j = cz(a.zMin + 1e-6); j <= cz(a.zMax - 1e-6); j++) for (let i = cx(a.xMin + 1e-6); i <= cx(a.xMax - 1e-6); i++) cells[j * w + i] = 1;
  const at = (x, z) => ({ i: cx(x), j: cz(z) });
  return {
    w, h, res, x0, z0, cells,
    marks: {
      entry: at(SEWER.exitPoint.x, SEWER.exitPoint.z - 1),
      gate: at((BELL_GATE.xMin + BELL_GATE.xMax) / 2, (BELL_GATE.zMin + BELL_GATE.zMax) / 2),
      door: at(BIG_DOOR.x, (BIG_DOOR.zMin + BIG_DOOR.zMax) / 2),
      gears: GEARS.map((g) => at(g.x, g.z)),
    },
  };
}

// R4: dibuix a mà (tinta sobre pergamí): línies tremoloses, ratlletes a l'exterior de les parets, taques d'humitat i símbols petits.
// El soroll és determinista (llavor fixa): el mateix mapa surt sempre igual i es pot provar sense DOM.
export const MAP_PX = 6;   // píxels de canvas per cel·la (0,5 m)
const rngOf = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function drawSewerMap(ctx, m) {
  const S = MAP_PX; const W = m.w * S; const H = m.h * S; const rnd = rngOf(1307); const J = (a) => (rnd() - 0.5) * 2 * a;
  const open = (i, j) => i >= 0 && j >= 0 && i < m.w && j < m.h && m.cells[j * m.w + i] === 1;
  // pergamí amb taques
  ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#d6c595'; ctx.fillRect(0, 0, W, H);
  for (let k = 0; k < 70; k++) { ctx.fillStyle = `rgba(${110 + Math.floor(rnd() * 40)},${80 + Math.floor(rnd() * 30)},40,${0.03 + rnd() * 0.05})`; ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 6 + rnd() * 26, 0, 6.2832); ctx.fill(); }
  // camí (paper més clar)
  ctx.fillStyle = '#e9dcb4'; for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (open(i, j)) ctx.fillRect(i * S - 0.5, j * S - 0.5, S + 1, S + 1);
  // ratlletes fines a l'exterior de les parets (una cel·la d'amplada)
  ctx.strokeStyle = 'rgba(43,32,20,0.45)'; ctx.lineWidth = 1;
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
    if (open(i, j)) continue; if (!(open(i - 1, j) || open(i + 1, j) || open(i, j - 1) || open(i, j + 1))) continue;
    for (let k = 0; k < 2; k++) { const x = i * S + 1 + k * 3 + J(0.6); const y = j * S + 1 + J(0.6); ctx.beginPath(); ctx.moveTo(x, y + S - 2); ctx.lineTo(x + 3, y); ctx.stroke(); }
  }
  // contorn: cada costat entre camí i paret, amb un petit tremolor i dos traços
  ctx.strokeStyle = '#2b2014'; ctx.lineCap = 'round';
  const edge = (x0, y0, x1, y1) => { for (let pass = 0; pass < 2; pass++) { ctx.lineWidth = pass ? 1 : 2.2; ctx.globalAlpha = pass ? 0.6 : 0.9; ctx.beginPath(); ctx.moveTo(x0 + J(0.9), y0 + J(0.9)); ctx.quadraticCurveTo((x0 + x1) / 2 + J(1.3), (y0 + y1) / 2 + J(1.3), x1 + J(0.9), y1 + J(0.9)); ctx.stroke(); } ctx.globalAlpha = 1; };
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
    if (!open(i, j)) continue; const x = i * S; const y = j * S;
    if (!open(i, j - 1)) edge(x, y, x + S, y); if (!open(i, j + 1)) edge(x, y + S, x + S, y + S); if (!open(i - 1, j)) edge(x, y, x, y + S); if (!open(i + 1, j)) edge(x + S, y, x + S, y + S);
  }
  const P = (c) => [c.i * S + S / 2, c.j * S + S / 2];
  // rodes: un cercle amb dents a cada sala amb altar
  ctx.strokeStyle = '#3a2a14'; ctx.lineWidth = 1.4;
  for (const g of m.marks.gears) { const [x, y] = P(g); ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 6.2832); ctx.stroke(); for (let k = 0; k < 8; k++) { const a = k * 0.7854; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 5.5, y + Math.sin(a) * 5.5); ctx.lineTo(x + Math.cos(a) * 8 + J(0.4), y + Math.sin(a) * 8 + J(0.4)); ctx.stroke(); } ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 6.2832); ctx.stroke(); }
  // entrada: fletxa vermella cap avall (de baixada) amb un cercle
  { const [x, y] = P(m.marks.entry); ctx.strokeStyle = '#8a2a22'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 6.2832); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y - 3.5); ctx.lineTo(x, y + 3.5); ctx.moveTo(x - 3, y + 0.5); ctx.lineTo(x, y + 3.6); ctx.lineTo(x + 3, y + 0.5); ctx.stroke(); }
  // porta gran: doble ratlla blava vertical amb una creueta
  { const [x, y] = P(m.marks.door); ctx.strokeStyle = '#2a3a76'; ctx.lineWidth = 2; for (const d of [-2, 2]) { ctx.beginPath(); ctx.moveTo(x + d + J(0.4), y - 13); ctx.lineTo(x + d + J(0.4), y + 13); ctx.stroke(); } ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x - 2, y - 9); ctx.lineTo(x + 2, y - 5); ctx.moveTo(x + 2, y - 9); ctx.lineTo(x - 2, y - 5); ctx.stroke(); }
  // reixa de les campanes: tres campanetes daurades
  { const [x, y] = P(m.marks.gate); ctx.strokeStyle = '#7a5a14'; ctx.fillStyle = 'rgba(176,138,64,0.55)'; ctx.lineWidth = 1.3; for (const d of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(x + d - 3, y + 3); ctx.quadraticCurveTo(x + d - 3, y - 4, x + d, y - 4); ctx.quadraticCurveTo(x + d + 3, y - 4, x + d + 3, y + 3); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(x + d, y + 5, 0.9, 0, 6.2832); ctx.stroke(); } }
  // rosa dels vents petita (cantonada inferior dreta) i marc doble
  { const x = W - 22; const y = H - 24; ctx.strokeStyle = '#2b2014'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + 14); ctx.lineTo(x, y - 14); ctx.moveTo(x - 4, y - 8); ctx.lineTo(x, y - 14); ctx.lineTo(x + 4, y - 8); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(43,32,20,0.8)'; for (const [d, lw] of [[3, 2], [6, 1]]) { ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(d + J(1), d + J(1)); ctx.lineTo(W - d + J(1), d + J(1)); ctx.lineTo(W - d + J(1), H - d + J(1)); ctx.lineTo(d + J(1), H - d + J(1)); ctx.closePath(); ctx.stroke(); }
}

const LEGEND = [[RED, 'Entrada'], ['#3a2a14', 'Rodes'], [GOLD, 'Reixa'], [BLUE, 'Porta']];

export function createSewerMapNote(readView, doc = typeof document !== 'undefined' ? document : null) {
  const model = sewerMapModel(); let wrap = null;
  const make = () => {   // un element nou cada vegada (el lector del joc i el menú de pausa no mostren el dibuix alhora, però no comparteixen node)
    const w = doc.createElement('div'); w.style.cssText = 'margin-top: 12px; text-align: center;';
    const c = doc.createElement('canvas'); c.width = model.w * MAP_PX; c.height = model.h * MAP_PX;
    c.style.cssText = 'width: 100%; max-width: 640px; height: auto; border: 0; box-shadow: 0 0 0 1px rgba(40,32,19,0.5);';
    const ctx = c.getContext && c.getContext('2d'); if (ctx) drawSewerMap(ctx, model);
    w.appendChild(c);
    const lg = doc.createElement('div'); lg.style.cssText = 'display: flex; justify-content: center; gap: 14px; margin-top: 6px; font-size: 14px; opacity: 0.85;';
    for (const [col, name] of LEGEND) { const it = doc.createElement('span'); const sq = doc.createElement('span'); sq.style.cssText = `display: inline-block; width: 9px; height: 9px; margin-right: 5px; background: ${col};`; it.appendChild(sq); it.appendChild(doc.createTextNode(name)); lg.appendChild(it); }
    w.appendChild(lg); return w;
  };
  // R4: el menú de pausa (ui/pauseMenu.js, protegit) construeix la vista del document amb la classe «fv-docview». Un observador hi afegeix el mateix dibuix
  // quan el document obert és la carta del fosser (el títol és el del document). No modifica el menú: només afegeix un node al final de la vista.
  const TITLE = SEWER_DOCS.find((d) => d.id === SEWER_MAP_DOC).title;
  const pauseAttach = () => {
    if (!doc || !doc.querySelectorAll) return;
    for (const v of doc.querySelectorAll('.fv-docview')) { const t = v.querySelector('.fv-doc-title'); if (t && t.textContent === TITLE && !v.querySelector('[data-sewer-map]')) { const w = make(); w.dataset.sewerMap = '1'; v.appendChild(w); } }
  };
  if (doc && doc.body && typeof MutationObserver !== 'undefined') new MutationObserver(pauseAttach).observe(doc.body, { childList: true, subtree: true });
  return {
    model, pauseAttach,
    // Es crida cada fotograma amb el document que el lector té obert (o null). Posa o treu el dibuix segons calgui.
    sync(current) {
      if (!doc || !readView || !readView.element) return;
      const box = readView.element; const want = !!current && current.id === SEWER_MAP_DOC;
      if (want) { if (!wrap) wrap = make(); if (wrap.parentNode !== box) box.insertBefore(wrap, box.lastChild); } else if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
    },
  };
}
