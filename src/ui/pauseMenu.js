// =====================================================================
// THE FORGOTTEN VILLAGE — MENÚ DE PAUSA (Fase D.3.1; redissenyat a la Fase K: fosc i minimalista, amb la pestanya Controls)
// =====================================================================
// Només dibuixa i delega: no conté lògica del joc. Es crea amb `createPauseMenu({ model, actions, drawMap })`:
//   model   = { getInventory() → entrades, getDocuments() → entrades, getMap() → model del mapa, getSaveInfo() → { status, savedAt } }
//   actions = { resume(), save() → { ok, message }, load() → { ok, message } }
// La capa és INTERACTIVA (el ratolí és lliure mentre és oberta). Sense animacions CSS ni transparències cares: és un fons fosc pla.
// Seccions: Inventari, Documents, Mapa, Controls, So (si hi ha àudio), Guardar, Carregar + «Tornar al joc». Tot el text és en català.
// =====================================================================
import { SYMBOL_BITMAPS } from '../world/cryptSymbols.js';
import { inventorySummary, collectibleSummary, NO_DOCUMENTS_TEXT, NO_SAVE_TEXT } from './menuModel.js';
import { mapSize, MAP_SCALE } from './mapView.js';
import { formatSavedAt } from '../game/saveGame.js';
import { FONT_PIXEL, TEXT_MIN, PIXEL_GRID, COLORS, createArrow } from './theme.js';   // Fase K: tipografia interior (Pixelify Sans)
import { CONTROLS } from './titleScreen.js';

export const TABS = [['inventari', 'Inventari'], ['documents', 'Documents'], ['mapa', 'Mapa'], ['controls', 'Controls'], ['guardar', 'Guardar'], ['carregar', 'Carregar']];

const DEFAULT_HINT = 'P o Esc - tornar al joc';
const FONT = FONT_PIXEL; const BIG = PIXEL_GRID; const SMALL = TEXT_MIN;   // mida base i mida mínima de la interfície
const INK = '#1d1b17';   // tinta fosca: només per als símbols dibuixats sobre el paper dels documents
const MATERIAL_COLOR = { bronze: '#a47b3f', iron: '#6a6e7a', blackIron: '#34343c' };

const CSS = `
.fv-pause { position: fixed; inset: 0; z-index: 1000; display: none; align-items: center; justify-content: center; background: rgba(0,0,0,0.93); font-family: ${FONT}; font-synthesis: none; color: ${COLORS.bone}; user-select: none; }
.fv-frame { box-sizing: border-box; width: min(96vw, 980px); height: min(92vh, 660px); display: flex; border: 1px solid ${COLORS.line}; background: ${COLORS.panel}; }
.fv-nav { width: 240px; flex: none; display: flex; flex-direction: column; padding: 18px 0; gap: 2px; background: #060608; border-right: 1px solid ${COLORS.line}; overflow: hidden; }
.fv-title { font-family: ${FONT}; text-align: left; color: ${COLORS.boneDim}; font-size: ${SMALL}px; letter-spacing: 0.22em; text-transform: uppercase; line-height: 1.1; font-weight: normal; margin: 0 18px 14px; padding-bottom: 12px; border-bottom: 1px solid ${COLORS.line}; }
.fv-btn { font-family: ${FONT}; font-size: ${BIG}px; letter-spacing: 0.03em; line-height: 1; padding: 9px 18px 9px 15px; color: #7d7c77; background: none; border: 0; border-left: 3px solid transparent; border-radius: 0; cursor: pointer; text-align: left; font-weight: normal; transition: color 120ms ease, background 120ms ease; }
.fv-nav .fv-btn[data-tab] { font-family: ${FONT}; font-size: ${BIG}px; line-height: 1; }
.fv-btn:hover, .fv-btn:focus-visible { color: ${COLORS.bone}; background: #0e0e11; outline: none; }
.fv-btn.fv-active { color: ${COLORS.bone}; background: #141418; border-left-color: ${COLORS.bone}; }
.fv-spacer { flex: 1; }
.fv-resume { margin-top: 6px; border-top: 1px solid ${COLORS.line}; padding-top: 14px; }
.fv-hint { text-align: left; color: #6b6a66; font-size: ${SMALL}px; line-height: 1.1; margin: 6px 18px 0; }
.fv-content { flex: 1; min-width: 0; overflow: auto; padding: 22px 28px; background: ${COLORS.panel}; color: #d0cec6; scrollbar-color: #3a3a3e #0a0a0c; }
.fv-h { margin: 0 0 2px; font-family: ${FONT}; font-weight: normal; font-size: ${BIG + 4}px; letter-spacing: 0.06em; line-height: 1.1; color: ${COLORS.bone}; }
.fv-sub { margin: 0 0 16px; font-size: ${SMALL}px; line-height: 1.2; color: ${COLORS.boneDim}; border-bottom: 1px solid ${COLORS.line}; padding-bottom: 8px; }
.fv-key { display: flex; gap: 14px; align-items: center; padding: 10px 12px; margin-bottom: 10px; border: 1px solid #34343a; background: #101013; }
.fv-key.fv-locked { border-style: dashed; opacity: 0.6; background: #0c0c0e; }
.fv-key canvas { image-rendering: pixelated; flex: none; background: #17171a; border: 1px solid #2a2a2e; }
.fv-key > div:nth-child(2), .fv-key.fv-obj > div:first-child { flex: 1; min-width: 0; }
.fv-key.fv-obj .fv-tag { flex: none; align-self: center; }
.fv-key-name { font-family: ${FONT}; font-size: ${BIG}px; font-weight: normal; letter-spacing: 0.02em; line-height: 1.1; color: ${COLORS.bone}; }
.fv-key-desc { font-size: ${SMALL}px; margin-top: 3px; line-height: 1.25; color: ${COLORS.boneDim}; }
.fv-tag { margin-left: auto; font-size: ${SMALL}px; font-weight: normal; letter-spacing: 0.08em; line-height: 1; padding: 5px 9px; border: 1px solid #44444a; color: ${COLORS.boneDim}; white-space: nowrap; }
.fv-tag.fv-got { background: ${COLORS.bone}; color: #0a0a0c; border-color: ${COLORS.bone}; }
.fv-docs { display: flex; flex-direction: column; gap: 14px; }
.fv-doclist { display: flex; flex-direction: row; flex-wrap: wrap; gap: 8px; }
.fv-doc { text-align: left; font-family: ${FONT}; font-size: ${SMALL + 2}px; line-height: 1.1; color: #8a8984; background: none; border: 1px solid #34343a; padding: 6px 12px; cursor: pointer; }
.fv-doc.fv-active, .fv-doc:hover { color: ${COLORS.bone}; border-color: ${COLORS.bone}; }
.fv-docview { min-width: 0; padding: 18px 24px; border: 0; background: #d9d4c3; color: ${INK}; box-shadow: 0 0 0 1px #000; }
.fv-doc-title { font-family: ${FONT}; font-size: ${BIG}px; font-weight: normal; line-height: 1.1; margin-bottom: 3px; }
.fv-doc-src { font-size: ${SMALL}px; line-height: 1.2; opacity: 0.7; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid rgba(29,27,23,0.35); }
.fv-doc-text { font-size: ${BIG - 2}px; line-height: 1.35; white-space: pre-line; }
.fv-doc-symbols { display: flex; gap: 20px; align-items: center; margin-top: 16px; }
.fv-doc-symbols canvas { image-rendering: pixelated; }
.fv-map { display: flex; gap: 18px; align-items: flex-start; flex-wrap: wrap; }
.fv-map canvas { flex: none; border: 1px solid #3a3a3e; max-width: 100%; max-height: calc(min(92vh, 660px) - 150px); width: auto; height: auto; }
.fv-legend { flex: 1; min-width: 200px; font-size: ${SMALL}px; line-height: 1.2; color: ${COLORS.boneDim}; }
.fv-legend div { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.fv-swatch { width: 22px; height: 14px; flex: none; border: 1px solid #777; }
.fv-pointer { width: 0; height: 0; flex: none; margin: 0 4px 0 6px; border-left: 14px solid #b04a3e; border-top: 8px solid transparent; border-bottom: 8px solid transparent; }
.fv-act { font-size: ${BIG}px; line-height: 1; padding: 9px 22px; margin: 12px 0; color: ${COLORS.bone}; background: none; border: 1px solid ${COLORS.bone}; border-radius: 0; cursor: pointer; font-family: ${FONT}; letter-spacing: 0.03em; font-weight: normal; transition: background 120ms ease, color 120ms ease; }
.fv-act:hover, .fv-act:focus-visible { background: ${COLORS.bone}; color: #0a0a0c; outline: none; }
.fv-note { margin-top: 12px; padding: 9px 14px; font-size: ${SMALL}px; line-height: 1.25; border: 1px solid #34343a; background: #101013; min-height: 28px; color: ${COLORS.boneDim}; }
.fv-note.fv-ok { border-color: #4a6a3a; color: #b3d0a3; }
.fv-note.fv-err { border-color: #7a3a32; color: #e0a39b; }
.fv-p { font-size: ${SMALL}px; line-height: 1.3; margin: 7px 0; color: #b6b4ac; }
.fv-vol { display: flex; align-items: center; gap: 14px; padding: 8px 12px; margin-bottom: 10px; border: 1px solid #34343a; background: #101013; }
.fv-vol-name { font-family: ${FONT}; font-size: ${BIG}px; line-height: 1.1; width: 170px; flex: none; color: ${COLORS.bone}; }
.fv-pips { display: flex; gap: 8px; align-items: center; }
.fv-pip { width: 34px; height: 34px; padding: 0; cursor: pointer; border: 1px solid #54545a; background: none; border-radius: 0; }
.fv-pip.fv-on { background: ${COLORS.bone}; border-color: ${COLORS.bone}; }
.fv-pip:hover, .fv-pip:focus-visible { outline: 1px solid ${COLORS.bone}; outline-offset: 2px; }
.fv-pip.fv-mute { width: 52px; font-family: ${FONT}; font-size: ${SMALL}px; line-height: 1; color: ${COLORS.boneDim}; }
.fv-pip.fv-mute.fv-on { color: #0a0a0c; }
.fv-ctl { display: flex; gap: 22px; padding: 9px 0; border-bottom: 1px solid #1c1c20; font-size: ${SMALL + 2}px; line-height: 1.25; color: #b6b4ac; }
.fv-ctl b { flex: none; width: 130px; font-weight: normal; letter-spacing: 0.05em; color: ${COLORS.bone}; }
@media (max-width: 720px) { .fv-frame { flex-direction: column; height: 96vh; } .fv-nav { width: auto; flex-direction: row; flex-wrap: wrap; padding: 8px; } .fv-title { display: none; } .fv-spacer { display: none; } .fv-map { flex-direction: column; } .fv-btn { padding: 8px 12px; } }
`;

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

// Icona pixel-art d'una clau (anella amb el símbol dins) en un canvas petit.
export function keyIcon(entry, size = 5) {
  const c = document.createElement('canvas'); c.width = 24; c.height = 12; c.style.cssText = `width:${24 * size}px;height:${12 * size}px;`;
  const ctx = c.getContext('2d'); if (!ctx) return c;
  const col = entry.collected ? (MATERIAL_COLOR[entry.material] || '#777') : '#4b4540';
  ctx.fillStyle = col;
  ctx.fillRect(9, 5, 14, 2); ctx.fillRect(19, 7, 2, 3); ctx.fillRect(22, 7, 1, 2);  // canya i dents
  ctx.fillRect(1, 2, 8, 8); ctx.clearRect(2, 3, 6, 6); ctx.fillRect(1, 2, 8, 1); ctx.fillRect(1, 9, 8, 1);   // anella
  ctx.clearRect(2, 3, 6, 6);
  if (entry.collected && entry.symbol === 'bells3') {   // Fase E: tres campanes diminutes dins l'anella (el mostreig 1 de cada 2 del mapa de bits no les dibuixaria bé)
    ctx.fillStyle = '#e3d6b2';
    for (let k = 0; k < 3; k++) { const x = 2 + k * 2; ctx.fillRect(x, 4, 1, 1); ctx.fillRect(x, 5, 2, 2); ctx.fillRect(x, 7, 1, 1); }
  } else if (entry.collected && entry.symbol && SYMBOL_BITMAPS[entry.symbol]) { // símbol dins l'anella (ocupa 6×6 aprox.)
    const b = SYMBOL_BITMAPS[entry.symbol]; ctx.fillStyle = '#e3d6b2';
    const ox = 5 - Math.floor(b[0].length / 4); const oy = 6 - Math.floor(b.length / 4);
    b.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#' && x % 2 === 0 && y % 2 === 0) ctx.fillRect(ox + x / 2, oy + y / 2, 1, 1); }));
  } else if (!entry.collected) { ctx.fillStyle = '#8d7d5d'; ctx.fillRect(4, 4, 2, 1); ctx.fillRect(5, 5, 1, 1); ctx.fillRect(4, 6, 2, 1); ctx.fillRect(4, 8, 1, 1); } // «?» minúscul
  return c;
}

function symbolCanvas(name, scale = 6) {
  const bmp = SYMBOL_BITMAPS[name]; const c = document.createElement('canvas'); c.width = bmp[0].length; c.height = bmp.length;
  c.style.cssText = `width:${c.width * scale}px;height:${c.height * scale}px;`;
  const ctx = c.getContext('2d'); if (ctx) { ctx.fillStyle = INK; bmp.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '#') ctx.fillRect(x, y, 1, 1); })); }
  return c;
}

export function createPauseMenu({ model, actions, drawMap, parent = document.body }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const root = el('div', 'fv-pause'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Menú de pausa');
  const frame = el('div', 'fv-frame'); const nav = el('div', 'fv-nav'); const content = el('div', 'fv-content');
  nav.appendChild(el('div', 'fv-title', 'Pausa'));
  const buttons = {};
  const tabList = model.audio ? [...TABS.slice(0, 4), ['so', 'So'], ...TABS.slice(4)] : TABS;   // Fase G: la pestanya «So» només hi és si el joc té àudio (Fase K: després de Controls)
  for (const [id, text] of tabList) { const b = el('button', 'fv-btn', text); b.type = 'button'; b.dataset.tab = id; b.addEventListener('click', () => api.select(id)); nav.appendChild(b); buttons[id] = b; }
  nav.appendChild(el('div', 'fv-spacer'));
  const resumeBtn = el('button', 'fv-btn fv-resume', 'Tornar al joc'); resumeBtn.type = 'button'; resumeBtn.dataset.action = 'resume';
  resumeBtn.addEventListener('click', () => actions.resume());
  const hintEl = el('div', 'fv-hint', DEFAULT_HINT); hintEl.dataset.role = 'hint';
  nav.appendChild(resumeBtn); nav.appendChild(hintEl);
  frame.appendChild(nav); frame.appendChild(content); root.appendChild(frame); parent.appendChild(root);
  // El menú és interactiu: els clics no han d'arribar a res més (i el context menú no hi fa res).
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  let visible = false; let tab = 'inventari'; let selectedDoc = null; let notice = { text: '', kind: '' };

  const header = (title, sub) => { content.appendChild(el('h2', 'fv-h', title)); content.appendChild(el('p', 'fv-sub', sub)); };
  const noteBox = () => { const n = el('div', `fv-note${notice.kind ? ` fv-${notice.kind}` : ''}`, notice.text); n.dataset.role = 'notice'; if (!notice.text) n.style.display = 'none'; n.setAttribute('aria-live', 'polite'); return n; };

  function renderInventory() {
    const entries = model.getInventory();
    header('Inventari', inventorySummary(entries));
    content.appendChild(el('h3', 'fv-sub', 'Claus'));
    for (const e of entries) {
      const row = el('div', `fv-key${e.collected ? '' : ' fv-locked'}`); row.dataset.key = e.id; row.dataset.collected = String(e.collected);
      row.appendChild(keyIcon(e));
      const info = el('div'); info.appendChild(el('div', 'fv-key-name', e.name)); info.appendChild(el('div', 'fv-key-desc', e.description.charAt(0).toUpperCase() + e.description.slice(1) + (e.collected ? '.' : '')));
      row.appendChild(info); row.appendChild(el('div', `fv-tag${e.collected ? ' fv-got' : ''}`, e.collected ? 'RECOLLIDA' : 'BLOQUEJADA'));
      content.appendChild(row);
    }
    content.appendChild(el('p', 'fv-p', 'Les claus no es poden fer servir des d\'aquest menú: cal portar-les davant del seu pany.'));
    const objs = model.getCollectibles ? model.getCollectibles() : [];
    if (objs.length) {   // Fase Z3: objectes de la gent del poble (separats de les claus)
      content.appendChild(el('h3', 'fv-sub', `Objectes · ${collectibleSummary(objs)}`));
      for (const o of objs) {
        const row = el('div', `fv-key fv-obj${o.collected ? '' : ' fv-locked'}`); row.dataset.object = o.id; row.dataset.collected = String(o.collected);
        const info = el('div'); info.appendChild(el('div', 'fv-key-name', o.name)); info.appendChild(el('div', 'fv-key-desc', o.description));
        row.appendChild(info); row.appendChild(el('div', `fv-tag${o.collected ? ' fv-got' : ''}`, o.collected ? 'TROBAT' : 'PER TROBAR'));
        content.appendChild(row);
      }
    }
  }
  function renderDocuments() {
    const docs = model.getDocuments();
    header('Documents', docs.length ? `${docs.length} descobert${docs.length === 1 ? '' : 's'}` : 'Cap document');
    if (!docs.length) { content.appendChild(el('p', 'fv-p', NO_DOCUMENTS_TEXT)); return; }
    if (!docs.some((d) => d.id === selectedDoc)) selectedDoc = docs[0].id;
    const wrap = el('div', 'fv-docs'); const list = el('div', 'fv-doclist'); const view = el('div', 'fv-docview');
    for (const d of docs) {
      const b = el('button', `fv-doc${d.id === selectedDoc ? ' fv-active' : ''}`, d.title); b.type = 'button'; b.dataset.doc = d.id;
      b.addEventListener('click', () => { selectedDoc = d.id; render(); }); list.appendChild(b);
    }
    const d = docs.find((q) => q.id === selectedDoc);
    view.appendChild(el('div', 'fv-doc-title', d.title)); view.appendChild(el('div', 'fv-doc-src', d.source)); view.appendChild(el('div', 'fv-doc-text', d.text));
    if (d.symbols.length) {
      const row = el('div', 'fv-doc-symbols');
      d.symbols.forEach((s, i) => { row.appendChild(symbolCanvas(s)); if (i < d.symbols.length - 1) row.appendChild(createArrow()); });
      view.appendChild(row);
    }
    wrap.appendChild(list); wrap.appendChild(view); content.appendChild(wrap);
  }
  function renderMap() {
    header('Mapa', 'Esquema del que has vist del poble');
    const m = model.getMap(); const { w, h } = mapSize(m.bounds, MAP_SCALE);
    const wrap = el('div', 'fv-map'); const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; canvas.dataset.role = 'map';
    const ctx = canvas.getContext('2d'); if (ctx) drawMap(ctx, m);
    wrap.appendChild(canvas);
    const lg = el('div', 'fv-legend');
    const sw = (bg, extra, text) => { const r = el('div'); const s = el('span', 'fv-swatch'); s.style.cssText = `background:${bg};${extra}`; r.appendChild(s); r.appendChild(el('span', '', text)); lg.appendChild(r); };
    sw('#8a6f4a', '', 'Lloc visitat'); sw('#b79f6c', '', 'Lloc conegut, encara no visitat');
    sw('repeating-linear-gradient(45deg,#a8ae8a 0 3px,#4d4230 3px 4px)', 'border-style:dashed;', 'Lloc no accessible (tancat)');
    const you = el('div'); you.appendChild(el('span', 'fv-pointer')); you.appendChild(el('span', '', 'Tu (apunta cap a on mires)')); lg.appendChild(you);
    lg.appendChild(el('p', 'fv-p', 'Només hi surt el que has descobert.'));
    wrap.appendChild(lg); content.appendChild(wrap);
  }
  function renderSave() {
    header('Guardar', 'Desa la partida en aquest navegador');
    const info = model.getSaveInfo();
    content.appendChild(el('p', 'fv-p', info.status === 'ok' ? `Última partida desada: ${formatSavedAt(info.savedAt)}` : NO_SAVE_TEXT));
    content.appendChild(el('p', 'fv-p', 'Es desen la posició, l\'inventari, les portes, la porta secreta, la cripta, el sarcòfag, les claus i els documents. No es pot desar mentre hi ha una animació en curs ni des d\'una posició no vàlida. Desar sobreescriu la partida anterior.'));
    const b = el('button', 'fv-act', 'Guardar partida'); b.type = 'button'; b.dataset.action = 'save';
    b.addEventListener('click', () => { const r = actions.save(); notice = { text: r.message, kind: r.ok ? 'ok' : 'err' }; render(); });
    content.appendChild(b); content.appendChild(noteBox());
  }
  function renderLoad() {
    header('Carregar', 'Recupera l\'última partida desada');
    const info = model.getSaveInfo();
    if (info.status === 'ok') content.appendChild(el('p', 'fv-p', `Última partida desada: ${formatSavedAt(info.savedAt)}`));
    else if (info.status === 'corrupt') content.appendChild(el('p', 'fv-p', 'La partida desada està malmesa i no es pot carregar.'));
    else if (info.status === 'unavailable') content.appendChild(el('p', 'fv-p', 'El navegador no permet accedir a l\'emmagatzematge: no es pot carregar.'));
    else content.appendChild(el('p', 'fv-p', NO_SAVE_TEXT));
    content.appendChild(el('p', 'fv-p', 'Carregar substitueix l\'estat actual de la partida pel que hi havia en desar-la. El progrés no desat es perd.'));
    const b = el('button', 'fv-act', 'Carregar l\'última partida'); b.type = 'button'; b.dataset.action = 'load';
    b.addEventListener('click', () => { const r = actions.load(); notice = { text: r.message, kind: r.ok ? 'ok' : 'err' }; render(); });
    content.appendChild(b); content.appendChild(noteBox());
  }

  // Fase G: tres volums independents (efectes, ambient, música) en graus de 0 a 5. Sense xifres: la font no té el zero, així que es veuen com a quadrats.
  function renderSound() {
    header('So', 'Volum de cada capa; el canvi és immediat i es recorda');
    for (const [ch, name] of [['sfx', 'Efectes'], ['ambient', 'Ambient'], ['music', 'Música']]) {
      const row = el('div', 'fv-vol'); row.dataset.channel = ch; row.appendChild(el('div', 'fv-vol-name', name));
      const pips = el('div', 'fv-pips'); const cur = model.audio.get(ch);
      const mute = el('button', `fv-pip fv-mute${cur === 0 ? ' fv-on' : ''}`, 'Mut'); mute.type = 'button'; mute.dataset.step = '0'; pips.appendChild(mute);
      for (let k = 1; k <= 5; k++) { const b = el('button', `fv-pip${k <= cur ? ' fv-on' : ''}`); b.type = 'button'; b.dataset.step = String(k); b.setAttribute('aria-label', `${name}: grau ${k}`); pips.appendChild(b); }
      pips.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; model.audio.set(ch, Number(b.dataset.step)); render(); });
      row.appendChild(pips); content.appendChild(row);
    }
    content.appendChild(el('p', 'fv-p', 'La música només apareix en moments especials i sempre queda per sota dels ambients.'));
  }

  // Fase K: pantalla de controls (les mateixes línies que la portada: una sola font de text, `CONTROLS`).
  function renderControls() {
    header('Controls', 'Com es juga');
    for (const [k, t] of CONTROLS) { const row = el('div', 'fv-ctl'); row.dataset.role = 'control'; row.appendChild(el('b', '', k)); row.appendChild(el('span', '', t)); content.appendChild(row); }
  }

  function render() {
    content.textContent = '';
    for (const [id] of tabList) buttons[id].classList.toggle('fv-active', id === tab);
    ({ inventari: renderInventory, documents: renderDocuments, mapa: renderMap, controls: renderControls, guardar: renderSave, carregar: renderLoad, so: renderSound })[tab]();
  }

  const api = {
    element: root,
    get tab() { return tab; },
    select(id) { if (!buttons[id]) return; if (id !== tab) notice = { text: '', kind: '' }; tab = id; render(); },
    show() { visible = true; root.style.display = 'flex'; hintEl.textContent = DEFAULT_HINT; render(); },
    setHint(text) { hintEl.textContent = text || DEFAULT_HINT; },
    hide() { visible = false; root.style.display = 'none'; },
    isVisible: () => visible,
    refresh() { if (visible) render(); },
    notify(text, kind = '') { notice = { text, kind }; if (visible) render(); },
  };
  return api;
}
