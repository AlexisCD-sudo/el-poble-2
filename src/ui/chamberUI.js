// =====================================================================
// THE FORGOTTEN VILLAGE — INTERFÍCIES DE LA CABANA I DEL FINAL (Fase V)
// =====================================================================
// 'pent' — pentàgon lliscant, interacció DIRECTA sobre el tauler 3D de la paret (sense cap finestra): la càmera s'acosta al tauler (com a la llosa del mausoleu), apareix un cursor
//   virtual (rombe ambre) que es mou amb el ratolí i es projecta sobre el pla del tauler; clic a un disc de bronze el tria (s'il·lumina al tauler 3D) i clic a un botó buit lligat per un carril obert el mou.
//   Teclat: 1..4 tria el disc, fletxes esquerra/dreta trien el destí, Intro o Espai el mou, R torna a començar, E surt.
// 'num' — les xifres: superposició petita (dues xifres + Intro); 'end' — final provisional: fosa a negre amb el text; E torna a la clariana.
// La lògica és al puzle (chamberPuzzle.js); aquí només s'actua i es tradueix l'entrada. `handleKey`, `handleMove` i `handleClick` són purs (es proven sense DOM).
// =====================================================================
import { CHAM2, END_TEXT, FOREST_PATH } from '../world/gardenData.js';
import { FONT_PIXEL, PIXEL_GRID } from './theme.js';
import { drawDigits, digitsWidth } from './pixelDigits.js';

const YAW = { pent: -Math.PI / 2, num: 0 };            // mirar al tauler: est / nord
const DIGIT = /^(?:Digit|Numpad)([0-9])$/;
const CW = 240; const CH = 180;
const HIT_R = 0.085; const CAM_D = 0.95; const ZOOM_S = 0.45;   // radi d'encert d'un botó (m), distància de la càmera al tauler (m), durada de l'acostament (s)
const P = CHAM2.pent; const FACE_X = P.x - 0.075 - 0.02;      // pla on són els discs (x)
const nodeYZ = (n) => { const [u, v] = CHAM2.graph.nodes[n]; return [P.y + P.size / 2 - v * P.size, P.z + (u - 0.5) * P.size]; };
const smooth = (t) => t * t * (3 - 2 * t);
// Fase Z3: estadístiques de la pantalla final (puri i provable)
export function fmtTime(sec) { const t = Math.max(0, Math.floor(sec || 0)); const h = Math.floor(t / 3600); const m = Math.floor((t % 3600) / 60); const s = t % 60; return h ? `${h} h ${m} min` : `${m} min ${s} s`; }
const safeStats = (f) => { try { const x = f(); return x && Array.isArray(x.collectibles) && Array.isArray(x.documents) ? x : null; } catch (e) { return null; } };

export function createChamberUI({ puzzle, doc = (typeof document !== 'undefined' ? document : null), read, force, message = () => '', getView, getStats = null } = {}) {
  const cham = puzzle.cham; const slide = cham.slide; const G = CHAM2.graph;
  let kind = null; let frozen = null; let orig = null; let root = null; let cv = null; let cx = null; let line = null; let endEl = null; let curEl = null; let hintEl = null; let dirty = true; let after = null; let lastMsg = '';
  let sel = 0; let tIdx = 0; let hover = 0; let endT = 0; let zoomT = 0; let sx = 0; let sy = 0;     // sx, sy: cursor virtual en píxels de pantalla
  const view = () => { const v = getView ? getView() : null; return { fov: (v && v.fov) || 70, w: (v && v.w) || (typeof window !== 'undefined' && window.innerWidth) || 1280, h: (v && v.h) || (typeof window !== 'undefined' && window.innerHeight) || 720 }; };
  const ensure = () => {
    if (root || !doc) return;
    root = doc.createElement('div'); root.style.cssText = `position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:7;display:none;padding:14px 16px 10px;background:rgba(10,8,6,0.9);border:2px solid #6b5a3c;box-shadow:0 0 30px #000;text-align:center;font-family:${FONT_PIXEL};font-synthesis:none;font-size:${PIXEL_GRID}px;color:#d9ceb0;pointer-events:none;`;
    cv = doc.createElement('canvas'); cv.width = CW; cv.height = CH; cv.style.cssText = 'width:min(70vw,560px);height:auto;aspect-ratio:4/3;image-rendering:pixelated;display:block;margin:0 auto 8px;';
    line = doc.createElement('div'); line.style.cssText = `font-size:${PIXEL_GRID}px;line-height:1.2;max-width:min(86vw,720px);min-height:${PIXEL_GRID * 2.4}px;`;
    root.appendChild(cv); root.appendChild(line); doc.body.appendChild(root); try { cx = cv.getContext('2d'); } catch (e) { cx = null; }
    endEl = doc.createElement('div'); endEl.style.cssText = `position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:8;display:none;background:#000;opacity:0;pointer-events:none;color:#d9ceb0;font-family:${FONT_PIXEL};font-synthesis:none;font-size:${PIXEL_GRID}px;line-height:1.35;text-align:center;`;
    doc.body.appendChild(endEl);
    curEl = doc.createElement('div'); curEl.style.cssText = 'position:fixed;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;display:none;pointer-events:none;z-index:15;border:2px solid #f2d27a;transform:rotate(45deg);background:rgba(242,210,122,0.15);';   // cursor virtual (com el de la llosa del mausoleu): no és cap finestra
    hintEl = doc.createElement('div'); hintEl.style.cssText = `position:fixed;left:50%;top:9%;transform:translateX(-50%);display:none;pointer-events:none;z-index:15;max-width:86vw;text-align:center;font-family:${FONT_PIXEL};font-synthesis:none;font-size:${PIXEL_GRID}px;color:#e6dcb4;text-shadow:0 0 4px #000,0 0 8px #000;`;
    doc.body.appendChild(curEl); doc.body.appendChild(hintEl);
  };
  const hint = () => (kind === 'pent' ? 'Clic a un disc de bronze i després a un botó buit. R: tornar a començar. E: sortir.' : 'Quin és el número que falta? Escriu dues xifres i prem Intro. E: sortir.');

  // ---------------- pentàgon lliscant: ratolí → punt del tauler 3D ----------------
  const camPose = () => (frozen ? { y: frozen.eyeY, z: frozen.z } : { y: P.y, z: P.z });
  function boardPoint() {   // la càmera mira de front (est), així que el raig és trivial: offset horitzontal = z (cap a la dreta), vertical = y
    const v = view(); const k = Math.tan((v.fov * Math.PI) / 360) * CAM_D; const c = camPose();
    return { y: c.y + ((v.h / 2 - sy) / (v.h / 2)) * k, z: c.z + ((sx - v.w / 2) / (v.h / 2)) * k };
  }
  const nodeAt = (y, z) => { let best = 0; let bd = HIT_R; for (const n of slide.nodes) { const [ny, nz] = nodeYZ(n); const d = Math.hypot(y - ny, z - nz); if (d < bd) { bd = d; best = n; } } return best; };
  const legal = () => (sel ? slide.targets(sel) : []);
  const push = () => cham.setUI(sel, kind === 'pent' ? (hover || (sel && legal()[tIdx % Math.max(1, legal().length)]) || 0) : 0);
  function drawNum() {
    const g = cx; g.fillStyle = '#23262b'; g.fillRect(0, 0, CW, CH); for (let k = 0; k < 160; k++) { g.fillStyle = k % 2 ? '#2b2e33' : '#1b1d21'; g.fillRect((k * 53) % CW, (k * 31) % CH, 3 + k % 5, 2); }
    g.strokeStyle = '#0e0f12'; g.lineWidth = 3; g.strokeRect(6, 6, CW - 12, CH - 12);
    cham.nums.seq.forEach((n, i) => { const x = 22 + i * 39; if (n === '??') { g.fillStyle = '#5a2c1a'; g.beginPath(); g.ellipse(x, 60, 20, 28, 0.3, 0, 7); g.fill(); g.fillStyle = '#7a4326'; for (let q = 0; q < 16; q++) g.fillRect(x - 15 + (q * 7) % 30, 40 + (q * 11) % 42, 3, 2); } else drawDigits(g, n, x - digitsWidth(n, 4) / 2, 44, 4, '#d6d0b8'); });
    const b = cham.nums.buffer; for (let i = 0; i < 2; i++) { g.fillStyle = '#0e0f12'; g.fillRect(CW / 2 - 34 + i * 38, 114, 30, 40); drawDigits(g, b[i] || '_', CW / 2 - 34 + i * 38 + 5, 124, 5, '#e6dcb4'); }
  }
  function redraw() { if (!root) return; if (cx && kind === 'num') drawNum(); const m = message(); lastMsg = m; if (kind === 'num') line.textContent = m || hint(); if (hintEl && kind === 'pent') { hintEl.textContent = hint(); hintEl.style.display = m ? 'none' : 'block'; } dirty = false; }   // una sola explicació: si el joc ja mostra un missatge, la pista fixa s'amaga
  function place() { if (curEl && kind === 'pent' && zoomT >= 1) { curEl.style.display = 'block'; curEl.style.left = `${sx}px`; curEl.style.top = `${sy}px`; } }

  function openEnd() {
    ensure(); endT = 0; if (!endEl) return; endEl.style.display = 'block'; endEl.style.opacity = '0'; endEl.innerHTML = '';
    const box = doc.createElement('div'); box.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(86vw,760px);'; endEl.appendChild(box);
    const add = (txt, css) => { const d = doc.createElement('div'); d.style.cssText = css; d.textContent = txt; box.appendChild(d); };
    for (const l of END_TEXT.lines) add(l, 'margin:0 0 12px;'); add(END_TEXT.title, 'margin:16px 0 4px;color:#f2d27a;'); add(END_TEXT.sub, 'opacity:0.8;');
    const st = getStats ? safeStats(getStats) : null;   // Fase Z3: estadístiques de la partida
    if (st) { const sm = `font-size:${Math.round(PIXEL_GRID * 0.8)}px;margin:0 0 3px;`; add('Estadístiques', 'margin:16px 0 6px;color:#f2d27a;'); add(`Temps de joc: ${fmtTime(st.seconds)}`, sm); add(`Col·leccionables trobats: ${st.collectibles[0]} de ${st.collectibles[1]}`, sm); add(`Documents trobats: ${st.documents[0]} de ${st.documents[1]}`, sm); }
    add(END_TEXT.close, `margin-top:18px;font-size:${PIXEL_GRID * 0.9}px;opacity:0.6;`);
  }
  function open(k) {
    kind = k; cham.setUIOpen(true); const p = read(); const f = FOREST_PATH.fire; orig = { x: p.x, z: p.z, feetY: p.feetY, eyeY: p.eyeY, level: p.level, yaw: p.yaw, pitch: p.pitch };
    frozen = k === 'pent' ? { x: FACE_X - CAM_D, z: P.z, feetY: p.feetY, eyeY: P.y, level: p.level, yaw: YAW.pent, pitch: 0 }
      : { x: p.x, z: p.z, feetY: p.feetY, eyeY: p.eyeY, level: p.level, yaw: k === 'end' ? Math.atan2(-(f.x - p.x), -(f.z - p.z)) : YAW[k], pitch: k === 'end' ? 0.02 : 0.04 };
    after = null; dirty = true; sel = 0; tIdx = 0; hover = 0; zoomT = k === 'pent' ? 0 : 1; const v = view(); sx = v.w / 2; sy = v.h / 2;
    if (k === 'end') { openEnd(); return; }
    ensure(); if (k === 'pent') { slide.reset(); if (hintEl) hintEl.style.display = 'block'; push(); redraw(); return; }
    cham.nums.clear(); if (root) { root.style.display = 'block'; redraw(); }
  }
  function close() {
    if (kind === 'pent' && orig && force) force({ ...orig, yaw: YAW.pent, pitch: 0 });   // torna a la posició d'abans (la mirada queda cap al tauler)
    kind = null; frozen = null; after = null; hover = 0; sel = 0; cham.setUI(0, 0); cham.setUIOpen(false);
    if (root) root.style.display = 'none'; if (curEl) curEl.style.display = 'none'; if (hintEl) hintEl.style.display = 'none'; if (endEl) { endEl.style.display = 'none'; endEl.style.opacity = '0'; }
  }
  const move = (i, n) => { const r = cham.moveDisc(i, n); sel = 0; tIdx = 0; hover = 0; push(); if (r === 'solved') after = { t: 1.8 }; return r; };
  const choose = (i) => { sel = sel === i ? 0 : (slide.targets(i).length ? i : 0); tIdx = 0; hover = 0; push(); return sel; };

  const api = {
    get isOpen() { return kind !== null; }, get kind() { return kind; }, get selected() { return sel; }, get cursor() { return [sx, sy]; }, get hovered() { return hover; }, get zoom() { return zoomT; },
    open, close, boardPoint,
    // ratolí virtual (només 'pent'): dx, dy en píxels de pantalla
    handleMove(dx, dy) {
      if (kind !== 'pent' || after || zoomT < 1) return false; const v = view(); sx = Math.max(0, Math.min(v.w, sx + dx)); sy = Math.max(0, Math.min(v.h, sy + dy));
      const b = boardPoint(); const n = nodeAt(b.y, b.z); hover = sel ? (legal().includes(n) || slide.discAt(n) ? n : 0) : (slide.discAt(n) ? n : 0); dirty = true; push(); place(); return true;
    },
    handleClick() {
      if (kind !== 'pent' || after || zoomT < 1) return false; dirty = true; const b = boardPoint(); const n = nodeAt(b.y, b.z);
      if (!n) { sel = 0; push(); return true; }
      const i = slide.discAt(n); if (i) { choose(i); return true; }
      if (sel && slide.targets(sel).includes(n)) move(sel, n); else { sel = 0; push(); }
      return true;
    },
    // Retorna true si la tecla és del joc del tauler (cal no deixar-la passar a la resta del joc)
    handleKey(code) {
      if (!kind) return false;
      if (code === 'Escape') return false;                       // Esc = pausa del navegador: no el mengem
      if (kind === 'end') { if (code === 'KeyE' && endT > 3.5) close(); return true; }
      if (after) return true;
      dirty = true;
      if (code === 'KeyE' || code === 'KeyQ') { close(); return true; }
      const dm = DIGIT.exec(code);
      if (kind === 'pent') {
        if (code === 'KeyR') { slide.reset(); sel = 0; hover = 0; push(); }
        else if (dm && Number(dm[1]) >= 1 && Number(dm[1]) <= 4) { choose(Number(dm[1])); }
        else if (sel && (code === 'ArrowLeft' || code === 'ArrowRight')) { const L = legal(); if (L.length) { tIdx = (tIdx + (code === 'ArrowRight' ? 1 : L.length - 1)) % L.length; hover = 0; push(); } }
        else if (sel && (code === 'Enter' || code === 'NumpadEnter' || code === 'Space')) { const L = legal(); if (L.length) move(sel, L[tIdx % L.length]); }
      } else if (dm) cham.nums.type(dm[1]); else if (code === 'Backspace' || code === 'Delete') cham.nums.back(); else if (code === 'Enter' || code === 'NumpadEnter') { const r = cham.submitNumber(); if (r === 'win') after = { t: 1.8 }; }
      return true;
    },
    update(dt) {
      if (!kind) { const rq = cham.takeUIRequest(); if (rq) open(rq); return; }
      if (kind === 'pent' && zoomT < 1) { zoomT = Math.min(1, zoomT + dt / ZOOM_S); place(); }
      if (frozen) { if (kind === 'pent') { const k = smooth(zoomT); force({ x: orig.x + (frozen.x - orig.x) * k, z: orig.z + (frozen.z - orig.z) * k, feetY: frozen.feetY, eyeY: orig.eyeY + (frozen.eyeY - orig.eyeY) * k, level: frozen.level, yaw: frozen.yaw, pitch: orig.pitch * (1 - k) }); } else force(frozen); }
      if (kind === 'end') { endT += dt; if (endEl) endEl.style.opacity = String(Math.min(1, endT / 3)); return; }
      if (after) { after.t -= dt; if (after.t <= 0) close(); return; }
      if (message() !== lastMsg) dirty = true; if (dirty) redraw();
    },
  };
  if (doc && doc.addEventListener) {
    doc.addEventListener('keydown', (e) => { if (api.handleKey(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    doc.addEventListener('mousemove', (e) => { if (kind === 'pent') { api.handleMove(e.movementX || 0, e.movementY || 0); e.stopImmediatePropagation(); } }, true);
    doc.addEventListener('mousedown', (e) => { if (kind === 'pent' && e.button === 0) { api.handleClick(); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  return api;
}
