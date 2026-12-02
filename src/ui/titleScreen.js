// =====================================================================
// EL POBLE — PORTADA (Fase K): negre, títol gran i tres opcions discretes
// =====================================================================
// Fons negre pur, «EL POBLE» centrat (Anton, blanc trencat, desgast molt subtil), sense subtítol ni imatges. A sota: Nova partida, Continuar, Controls.
//   · Selecció: ratolí (passar-hi per sobre i clic) o teclat (fletxes / W S, Intro; Esc torna enrere des de Controls).
//   · Estats: seleccionada (clara, amb una barra fina), inactiva (gris) i desactivada (molt fosca: «Continuar» sense partida desada).
//   · Transicions: aparició suau (fade) de la pantalla; sense animacions que enganxin ni parpelleigs. Respecta «prefers-reduced-motion».
// És la MATEIXA capa `overlay` de main.js: main.js la mostra/amaga (display flex/none) segons el pointer lock. No té lògica de joc: delega a
// `opts.onNew()`, `opts.onContinue() → { ok, message }` i `opts.hasSave() → bool` (main.js hi posa doLoad/readSave i requestLock).
// =====================================================================
import { FONT_PIXEL, FONT_TITLE, TEXT_MIN, PIXEL_GRID, COLORS, TITLE_IMAGE } from './theme.js';
import { NO_SAVE_TEXT } from './menuModel.js';

export const GAME_TITLE = 'El Poble';
export const TITLE_TEXT = 'EL POBLE';
export const GAME_SUBTITLE = '';                       // Fase K: la portada no té subtítol
export const START_TEXT = 'Nova partida';
export const CONTROLS = [
  ['W A S D', 'moure\'s'],
  ['Ratolí', 'mirar al voltant'],
  ['E', 'interactuar (portes, calaixos, claus, reixa)'],
  ['Lloses', 'E per entrar i sortir; fletxes, WASD o ratolí per moure; R per reiniciar'],
  ['Esc', 'menú de pausa (inventari, documents, mapa, controls, so, guardar i carregar)'],
];
export const MENU_ITEMS = [['new', 'Nova partida'], ['continue', 'Continuar'], ['controls', 'Controls']];

// Desgast molt subtil: petites taques negres sobre les lletres (soroll SVG; si el navegador no el dibuixa, el títol es veu net igualment).
const WEAR = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='420' height='260'><filter id='n' x='0' y='0' width='100%25' height='100%25'><feTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  7 0 0 0 -4.5'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")";

const CSS = `
.fv-title-screen { position: fixed; inset: 0; z-index: 900; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden;
  background: #000; color: ${COLORS.bone}; font-family: ${FONT_PIXEL}; font-synthesis: none; text-align: center; user-select: none; animation: fv-ts-in 700ms ease-out both; }
@keyframes fv-ts-in { from { opacity: 0; } to { opacity: 1; } }
.fv-ts-title { position: relative; margin: 0 0 clamp(28px, 7vh, 80px); padding: 0 0.05em; font-family: ${FONT_TITLE}; font-weight: 400; font-synthesis: none;
  font-size: clamp(72px, 19vw, 300px); line-height: 1; letter-spacing: 0.06em; color: ${COLORS.bone}; text-transform: uppercase; }
.fv-ts-title::after { content: ''; position: absolute; inset: 0; background-image: ${WEAR}; background-size: 420px 260px; pointer-events: none; }
.fv-ts-menu { display: flex; flex-direction: column; align-items: center; gap: 4px; min-height: 150px; }
.fv-ts-item { position: relative; font-family: ${FONT_PIXEL}; font-size: ${TEXT_MIN + 2}px; letter-spacing: 0.14em; line-height: 1; padding: 8px 28px; margin: 0; border: 0; background: none;
  color: ${COLORS.boneDim}; cursor: pointer; text-transform: uppercase; transition: color 140ms ease; font-synthesis: none; outline: none; }
.fv-ts-item::before, .fv-ts-item::after { content: ''; position: absolute; top: 50%; width: 14px; height: 2px; margin-top: -1px; background: ${COLORS.bone}; opacity: 0; transition: opacity 140ms ease; }
.fv-ts-item::before { left: 2px; } .fv-ts-item::after { right: 2px; }
.fv-ts-item.fv-sel { color: ${COLORS.bone}; } .fv-ts-item.fv-sel::before, .fv-ts-item.fv-sel::after { opacity: 0.85; }
.fv-ts-item.fv-off { color: #3d3d40; cursor: default; } .fv-ts-item.fv-off.fv-sel::before, .fv-ts-item.fv-off.fv-sel::after { opacity: 0.25; }
.fv-ts-status { margin-top: 18px; min-height: ${TEXT_MIN}px; font-size: ${TEXT_MIN}px; line-height: 1; color: ${COLORS.boneDim}; letter-spacing: 0.06em; }
.fv-ts-controls { display: flex; flex-direction: column; gap: 10px; align-items: stretch; text-align: left; max-width: min(86vw, 760px); }
.fv-ts-controls div { display: flex; gap: 22px; font-size: ${TEXT_MIN}px; line-height: 1.25; color: ${COLORS.boneDim}; }
.fv-ts-controls b { flex: none; width: 120px; font-weight: 400; color: ${COLORS.bone}; letter-spacing: 0.06em; }
.fv-ts-back { margin-top: 12px; }
@media (max-height: 520px) { .fv-ts-title { font-size: clamp(60px, 16vh, 140px); margin-bottom: 3vh; } .fv-ts-menu { min-height: 0; } }
@media (prefers-reduced-motion: reduce) { .fv-title-screen { animation: none; } .fv-ts-item, .fv-ts-item::before, .fv-ts-item::after { transition: none; } }
`;

// Compatibilitat (Fase D.5): factor enter d'ampliació de l'antiga imatge del títol. Ja no s'usa a la portada; es conserva perquè és pura i està provada.
export function titleScale(vw, vh) {
  const byW = (vw * 0.72) / TITLE_IMAGE.width; const byH = (vh * 0.30) / TITLE_IMAGE.height;
  return Math.max(1, Math.floor(Math.min(byW, byH, 14)));
}

// Lògica pura de la selecció (es prova a Node): següent índex activable en la direcció `dir` (+1/−1), saltant les opcions desactivades.
export function nextEnabled(items, from, dir) {
  const n = items.length; for (let k = 1; k <= n; k++) { const i = (((from + dir * k) % n) + n) % n; if (!items[i].disabled) return i; }
  return from;
}

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

// Crea la portada dins de `parent` i en retorna l'element arrel (visible per defecte, display: flex).
export function createTitleScreen(parent = document.body, opts = {}) {
  const { onNew = () => {}, onContinue = () => ({ ok: false, message: NO_SAVE_TEXT }), hasSave = () => false } = opts;
  const style = document.createElement('style'); style.id = 'fv-title-css'; style.textContent = CSS; document.head.appendChild(style);
  const root = el('div', 'fv-title-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', GAME_TITLE);
  const title = el('h1', 'fv-ts-title', TITLE_TEXT); title.setAttribute('aria-label', GAME_TITLE);
  const menu = el('div', 'fv-ts-menu'); const status = el('div', 'fv-ts-status');
  root.appendChild(title); root.appendChild(menu); root.appendChild(status);
  parent.appendChild(root);

  let view = 'menu'; let sel = 0; let items = []; const nodes = [];

  function setStatus(text) { status.textContent = text || ''; }
  function paint() { nodes.forEach((n, i) => { n.classList.toggle('fv-sel', i === sel); n.classList.toggle('fv-off', !!items[i].disabled); n.setAttribute('aria-disabled', String(!!items[i].disabled)); }); }
  function build() {
    menu.textContent = ''; nodes.length = 0; setStatus('');
    if (view === 'menu') {
      const saved = !!hasSave();
      items = MENU_ITEMS.map(([id, text]) => ({ id, text, disabled: id === 'continue' && !saved }));
      sel = items.findIndex((i) => i.id === (saved ? 'continue' : 'new'));
    } else {
      const list = el('div', 'fv-ts-controls');
      for (const [k, t] of CONTROLS) { const row = el('div'); row.appendChild(el('b', '', k)); row.appendChild(el('span', '', t)); list.appendChild(row); }
      menu.appendChild(list);
      items = [{ id: 'back', text: 'Tornar', disabled: false }]; sel = 0;
    }
    items.forEach((it, i) => {
      const b = el('button', `fv-ts-item${view === 'controls' ? ' fv-ts-back' : ''}`, it.text); b.type = 'button'; b.tabIndex = -1; b.dataset.id = it.id;
      b.addEventListener('mouseenter', () => { sel = i; paint(); if (it.disabled) setStatus(NO_SAVE_TEXT); else setStatus(''); });
      b.addEventListener('click', (e) => { e.stopPropagation(); activate(i); });
      menu.appendChild(b); nodes.push(b);
    });
    paint();
  }
  function activate(i) {
    const it = items[i]; if (!it) return;
    if (it.disabled) { setStatus(NO_SAVE_TEXT); return; }
    if (it.id === 'new') onNew();
    else if (it.id === 'continue') { const r = onContinue() || { ok: false, message: '' }; if (!r.ok) setStatus(r.message || ''); }
    else if (it.id === 'controls') { view = 'controls'; build(); }
    else if (it.id === 'back') { view = 'menu'; build(); }
  }
  function visible() { return root.isConnected && root.style.display !== 'none'; }
  const onKey = (e) => {
    if (!visible() || e.repeat && e.code !== 'ArrowUp' && e.code !== 'ArrowDown') return;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { sel = nextEnabled(items, sel, 1); paint(); setStatus(''); e.preventDefault(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { sel = nextEnabled(items, sel, -1); paint(); setStatus(''); e.preventDefault(); }
    else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { activate(sel); e.preventDefault(); }
    else if ((e.code === 'Escape' || e.code === 'Backspace') && view === 'controls') { view = 'menu'; build(); e.preventDefault(); }
  };
  document.addEventListener('keydown', onKey);
  root.fvTitle = { refresh: build, activate, get view() { return view; }, get selected() { return items[sel] && items[sel].id; }, items: () => items.slice(), dispose: () => document.removeEventListener('keydown', onKey) };
  build();
  return root;
}
