// =====================================================================
// THE FORGOTTEN VILLAGE — CONTROLS TÀCTILS (Fase X): mòbil i tauleta, a més del teclat, el ratolí i el comandament
// =====================================================================
// Tradueix els dits a les MATEIXES accions que ja existeixen (com fa gamepad.js): no toca la lògica del joc.
//   Joc:        dit a la meitat esquerra = joystick (W A S D) · dit a la dreta = mirar · botó E = interaccionar · botó II = pausa
//   Tauler de lloses (mausoleu): el dit mou el cursor i arrossega la llosa · botons R (reiniciar) i E (sortir)
//   Pentàgon de la cabana: arrossegar = moure el cursor · tocar = triar · botons 1-4, ◄ ► OK, R i E
//   Teclat numèric de la cabana: botons 0-9, ← (esborrar), OK i E (tancar)
// Dues capes: `createTouchCore` és lògica pura (es prova a Node sense navegador); `createTouchControls` hi afegeix el DOM.
// Les xifres dels botons es dibuixen amb src/ui/pixelDigits.js (la font del joc no té xifres àrabs); les lletres, amb FONT_PIXEL.
import { FONT_PIXEL } from '../ui/theme.js';
import { drawDigits, digitsWidth } from '../ui/pixelDigits.js';

export const TOUCH = { joyZone: 0.45, joyRadius: 64, joyOn: 0.35, tapPx: 12, tapMs: 350, lookSens: 0.0052, maxStep: 90 };

// Joystick → tecles (pura): dx, dy en píxels respecte al punt on s'ha posat el dit.
export function joyDirs(dx, dy, radius = TOUCH.joyRadius, on = TOUCH.joyOn) {
  const fx = Math.max(-1, Math.min(1, dx / radius)); const fy = Math.max(-1, Math.min(1, dy / radius));
  return { forward: fy < -on, back: fy > on, left: fx < -on, right: fx > on };
}
// Hi ha pantalla tàctil «principal»? (mòbil/tauleta). Un portàtil amb ratolí no hi entra fins que algú toca la pantalla abans de començar.
export function isTouchDevice(win) {
  try { if (!win) return false; if (win.matchMedia && win.matchMedia('(pointer: coarse)').matches && !win.matchMedia('(pointer: fine)').matches) return true; } catch (e) { /* res */ }
  return false;
}

const KEYS = [['forward', 'KeyW'], ['back', 'KeyS'], ['left', 'KeyA'], ['right', 'KeyD']];
// h: { key(code, down), look(dx, dy), pointerDown(x, y), pointerMove(x, y), pointerUp(), tap(), now() }
export function createTouchCore(h, cfg = TOUCH) {
  let mode = 'off'; let joy = null; let lk = null; const held = { forward: false, back: false, left: false, right: false };
  const now = h.now || (() => Date.now());
  const setDirs = (d) => { for (const [n, c] of KEYS) if (held[n] !== d[n]) { held[n] = d[n]; h.key(c, d[n]); } };
  const cancel = () => { setDirs({ forward: false, back: false, left: false, right: false }); joy = null; if (lk && lk.slab) h.pointerUp(); lk = null; };
  return {
    get mode() { return mode; }, get joystick() { return joy ? { ...joy } : null; }, get held() { return { ...held }; }, get looking() { return !!lk; },
    setMode(m) { if (m === mode) return; cancel(); mode = m; },
    start(id, x, y, W) {
      if (mode === 'play') {
        if (x < W * cfg.joyZone && !joy) joy = { id, ox: x, oy: y, x, y };
        else if (!lk) lk = { id, x, y, moved: 0, t0: now() };
      } else if (mode === 'slab') { if (!lk) { lk = { id, x, y, moved: 0, t0: now(), slab: true }; h.pointerDown(x, y); } }
      else if (mode === 'pent') { if (!lk) lk = { id, x, y, moved: 0, t0: now() }; }
    },
    move(id, x, y) {
      if (joy && joy.id === id) { joy.x = x; joy.y = y; setDirs(joyDirs(x - joy.ox, y - joy.oy, cfg.joyRadius, cfg.joyOn)); return; }
      if (!lk || lk.id !== id) return;
      const dx = x - lk.x; const dy = y - lk.y; lk.x = x; lk.y = y; lk.moved += Math.abs(dx) + Math.abs(dy);
      if (lk.slab) h.pointerMove(x, y);
      else h.look(Math.max(-cfg.maxStep, Math.min(cfg.maxStep, dx)), Math.max(-cfg.maxStep, Math.min(cfg.maxStep, dy)));
    },
    end(id) {
      if (joy && joy.id === id) { setDirs({ forward: false, back: false, left: false, right: false }); joy = null; return; }
      if (!lk || lk.id !== id) return; const l = lk; lk = null;
      if (l.slab) h.pointerUp(); else if (mode === 'pent' && l.moved < cfg.tapPx && now() - l.t0 < cfg.tapMs) h.tap();
    },
    cancel,
  };
}

// Botons visibles segons el mode: [etiqueta, codi de tecla, posició]. Les xifres es dibuixen com a gràfics.
export function buttonsFor(mode) {
  const num = (n) => ({ label: String(n), code: `Digit${n}` });
  if (mode === 'play') return [{ label: 'E', code: 'KeyE', pos: 'act' }];
  if (mode === 'slab') return [{ label: 'E', code: 'KeyE', pos: 'act' }, { label: 'R', code: 'KeyR', pos: 'act2' }];
  if (mode === 'end') return [{ label: 'E', code: 'KeyE', pos: 'act' }];
  if (mode === 'pent') return [{ label: 'E', code: 'KeyE', pos: 'act' }, { label: 'R', code: 'KeyR', pos: 'act2' }, ...[1, 2, 3, 4].map((n) => ({ ...num(n), pos: 'row' })),
    { label: '<', code: 'ArrowLeft', pos: 'row' }, { label: '>', code: 'ArrowRight', pos: 'row' }, { label: 'OK', code: 'Enter', pos: 'row' }];
  if (mode === 'num') return [{ label: 'E', code: 'KeyE', pos: 'act' }, ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => ({ ...num(n), pos: 'row' })), { label: '<', code: 'Backspace', pos: 'row' }, { label: 'OK', code: 'Enter', pos: 'row' }];
  return [];
}

const CSS = `
html, body { touch-action: none; overscroll-behavior: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
.fv-touch { position: fixed; inset: 0; z-index: 6; display: none; touch-action: none; -webkit-tap-highlight-color: transparent; }
.fv-touch.on { display: block; }
.fv-t-btn { position: absolute; width: var(--tb); height: var(--tb); border-radius: 50%; border: 2px solid rgba(228,225,216,.55); background: rgba(10,10,12,.55); color: #e4e1d8;
  font-family: ${FONT_PIXEL}; font-size: 24px; display: flex; align-items: center; justify-content: center; padding: 0; margin: 0; touch-action: none; font-synthesis: none; }
.fv-t-btn.down { background: rgba(228,225,216,.35); }
.fv-t-btn canvas { pointer-events: none; image-rendering: pixelated; }
.fv-t-pause { top: max(10px, env(safe-area-inset-top)); right: max(10px, env(safe-area-inset-right)); width: calc(var(--tb) * .8); height: calc(var(--tb) * .8); border-radius: 12px; }
.fv-t-act { right: max(22px, env(safe-area-inset-right)); bottom: max(26px, env(safe-area-inset-bottom)); width: calc(var(--tb) * 1.15); height: calc(var(--tb) * 1.15); }
.fv-t-act2 { right: calc(max(22px, env(safe-area-inset-right)) + var(--tb) * 1.3); bottom: max(26px, env(safe-area-inset-bottom)); }
.fv-t-row { position: absolute; left: 50%; bottom: max(10px, env(safe-area-inset-bottom)); transform: translateX(-50%); display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; max-width: calc(100vw - var(--tb) * 3.2); }
.fv-t-row .fv-t-btn { position: static; border-radius: 10px; width: calc(var(--tb) * .85); height: calc(var(--tb) * .85); }
.fv-t-joy { position: absolute; width: 128px; height: 128px; margin: -64px 0 0 -64px; border-radius: 50%; border: 2px solid rgba(228,225,216,.35); background: rgba(10,10,12,.25); pointer-events: none; display: none; }
.fv-t-knob { position: absolute; left: 50%; top: 50%; width: 52px; height: 52px; margin: -26px 0 0 -26px; border-radius: 50%; background: rgba(228,225,216,.35); border: 2px solid rgba(228,225,216,.6); }
`;

export function createTouchControls({ doc, win, key, look, pointerDown, pointerMove, pointerUp, tap, onPause, mode }) {
  const core = createTouchCore({ key, look, pointerDown, pointerMove, pointerUp, tap });
  const root = doc.createElement('div'); root.className = 'fv-touch';
  const st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st);
  const joyEl = doc.createElement('div'); joyEl.className = 'fv-t-joy'; const knob = doc.createElement('div'); knob.className = 'fv-t-knob'; joyEl.appendChild(knob); root.appendChild(joyEl);
  const fit = () => { const m = Math.min(win.innerWidth, win.innerHeight); root.style.setProperty('--tb', `${Math.max(48, Math.min(76, Math.round(m * 0.13)))}px`); };
  fit(); win.addEventListener('resize', fit);
  const pauseBtn = doc.createElement('button'); pauseBtn.className = 'fv-t-btn fv-t-pause'; pauseBtn.textContent = 'II'; pauseBtn.setAttribute('aria-label', 'Pausa'); root.appendChild(pauseBtn);
  const row = doc.createElement('div'); row.className = 'fv-t-row'; root.appendChild(row);
  let shown = null; const btns = [];
  function build(m) {
    for (const b of btns) b.remove(); btns.length = 0; row.replaceChildren();
    for (const d of buttonsFor(m)) {
      const b = doc.createElement('button'); b.className = 'fv-t-btn' + (d.pos === 'act' ? ' fv-t-act' : d.pos === 'act2' ? ' fv-t-act2' : ''); b.setAttribute('aria-label', d.label);
      if (/^\d$/.test(d.label)) { const c = doc.createElement('canvas'); const s = 4; c.width = digitsWidth(d.label, s); c.height = 5 * s; drawDigits(c.getContext('2d'), d.label, 0, 0, s, '#e4e1d8'); b.appendChild(c); }
      else b.textContent = d.label;   // només ASCII: la font de la interfície no té ◄ ni ►
      const down = (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); key(d.code, true); };
      const up = (e) => { e.preventDefault(); e.stopPropagation(); b.classList.remove('down'); key(d.code, false); };
      b.addEventListener('touchstart', down, { passive: false }); b.addEventListener('touchend', up, { passive: false }); b.addEventListener('touchcancel', up, { passive: false });
      (d.pos === 'row' ? row : root).appendChild(b); btns.push(b);
    }
    shown = m;
  }
  const ptr = (e, fn) => { for (const t of e.changedTouches) fn(t.identifier, t.clientX, t.clientY); };
  root.addEventListener('touchstart', (e) => { e.preventDefault(); ptr(e, (id, x, y) => { core.start(id, x, y, win.innerWidth); const j = core.joystick; if (j && j.id === id) { joyEl.style.display = 'block'; joyEl.style.left = `${j.ox}px`; joyEl.style.top = `${j.oy}px`; knob.style.transform = 'translate(0,0)'; } }); }, { passive: false });
  root.addEventListener('touchmove', (e) => { e.preventDefault(); ptr(e, (id, x, y) => { core.move(id, x, y); const j = core.joystick; if (j && j.id === id) { const dx = x - j.ox; const dy = y - j.oy; const m = Math.hypot(dx, dy) || 1; const k = Math.min(1, TOUCH.joyRadius / m); knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; } }); }, { passive: false });
  const endT = (e) => { e.preventDefault(); ptr(e, (id) => { core.end(id); if (!core.joystick) joyEl.style.display = 'none'; }); };
  root.addEventListener('touchend', endT, { passive: false }); root.addEventListener('touchcancel', endT, { passive: false });
  pauseBtn.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); core.cancel(); onPause(); }, { passive: false });
  doc.body.appendChild(root);
  return {
    core, root,
    // Es crida cada fotograma: `mode()` → 'off' | 'play' | 'slab' | 'pent' | 'num' | 'end'
    update() { const m = mode(); core.setMode(m); if (m !== shown) { build(m); root.classList.toggle('on', m !== 'off'); if (m === 'off') joyEl.style.display = 'none'; } },
  };
}
