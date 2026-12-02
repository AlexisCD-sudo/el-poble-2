// =====================================================================
// THE FORGOTTEN VILLAGE — NOTA DE LA CAIXA-PISTA (Fase D.3): text + tres símbols pixel-art (Campana → Lluna → Creu)
// =====================================================================
// Capa DOM sense interacció (pointer-events: none): no afecta el pointer lock. Es mostra/amaga amb setVisible().
import { SYMBOL_BITMAPS, SYMBOL_NAMES } from '../world/cryptSymbols.js';
import { FONT_PIXEL, TEXT_MIN, PIXEL_GRID, createArrow } from './theme.js'; // Fase D.6: font única

export function createNoteView(def, parent = document.body) {
  const box = document.createElement('div');
  box.style.cssText = `
    position: fixed; left: 50%; top: 38%; transform: translate(-50%, -50%); display: none;
    padding: 20px 28px 16px; width: max-content; max-width: min(600px, 92vw); box-sizing: border-box; text-align: center; pointer-events: none; user-select: none;
    background: #d9d4c3; color: #1d1b17; border: 2px solid #1d1b17; border-radius: 0;   /* Fase K: paper sobri */
    box-shadow: 0 0 40px rgba(0,0,0,0.7); font-family: ${FONT_PIXEL}; font-synthesis: none; font-size: ${PIXEL_GRID}px; line-height: 1.3;
  `;
  const text = document.createElement('div');
  text.textContent = `"${def.clue.text.replace(/^[\u00ab"]|[\u00bb"]$/g, '')}"`;
  box.appendChild(text);
  const row = document.createElement('div');
  row.style.cssText = 'display: flex; justify-content: center; align-items: center; gap: 22px; margin-top: 16px;';
  def.clue.order.forEach((name, i) => {
    const bmp = SYMBOL_BITMAPS[name]; const S = 8;
    const c = document.createElement('canvas');
    c.width = bmp[0].length; c.height = bmp.length;
    c.style.cssText = `width: ${c.width * S}px; height: ${c.height * S}px; image-rendering: pixelated;`;
    c.title = SYMBOL_NAMES[name];
    const ctx = c.getContext('2d');
    if (ctx) { ctx.fillStyle = '#2b2013'; bmp.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '#') ctx.fillRect(x, y, 1, 1); })); }
    row.appendChild(c);
    if (i < def.clue.order.length - 1) row.appendChild(createArrow(document, { width: 40, height: 16 }));
  });
  box.appendChild(row);
  const foot = document.createElement('div');
  foot.textContent = 'E - tancar la nota';
  foot.style.cssText = `margin-top: 12px; font-size: ${TEXT_MIN}px; line-height: 1.1; opacity: 0.7;`;
  box.appendChild(foot);
  parent.appendChild(box);
  let shown = false;
  return {
    element: box,
    setVisible(v) { if (v !== shown) { shown = v; box.style.display = v ? 'block' : 'none'; } },
    isVisible: () => shown,
  };
}

// ---------------------------------------------------------------------
// Fase I — LECTURA D'UN DOCUMENT DEL MÓN: paper segons el tipus (quadern, carta, nota, registre, còpia), amb data, text complet i, al registre,
// una anotació al marge amb «una altra lletra». Capa DOM sense interacció (no afecta el pointer lock). Fase K: tipografia interior (Pixelify Sans).
// `show(def)` amb el document obert (o null per amagar-lo). El text es mostra TAL COM ÉS (saltos de paràgraf inclosos).
// ---------------------------------------------------------------------
const PAPER = {
  notebook: { bg: '#cfc7b0', ink: '#2a2418', border: '#3a3326', rule: true },
  letter: { bg: '#dcd0b4', ink: '#2b2013', border: '#6a5a40', rule: false },
  note: { bg: '#e2dccb', ink: '#262018', border: '#7a6e58', rule: false },
  register: { bg: '#cdc3a4', ink: '#2a2418', border: '#4a4030', rule: true },
  copy: { bg: '#d6cfbd', ink: '#2e2a22', border: '#6a6454', rule: false },
  mayor: { bg: '#e0d6bc', ink: '#2b2013', border: '#6a4a40', rule: false },
};

export function createReadView(parent = document.body) {
  const box = document.createElement('div');
  box.dataset.role = 'read-view';
  box.style.cssText = `
    position: fixed; left: 50%; top: 46%; transform: translate(-50%, -50%); display: none; z-index: 20;
    padding: 22px 32px 16px; width: max-content; max-width: min(820px, 94vw); max-height: 92vh; overflow: hidden; box-sizing: border-box;
    pointer-events: none; user-select: none; box-shadow: 0 0 40px rgba(0,0,0,0.75); border-radius: 2px;
    font-family: ${FONT_PIXEL}; font-synthesis: none; font-size: ${PIXEL_GRID}px; line-height: 1.2;
  `;
  parent.appendChild(box);
  let shownId = null;
  const div = (css, text) => { const e = document.createElement('div'); e.style.cssText = css; if (text !== undefined) e.textContent = text; return e; };
  function fill(def) {
    const p = PAPER[def.kind] || PAPER.letter; const long = (def.text || '').length > 600;
    box.textContent = '';
    box.style.background = p.bg; box.style.color = p.ink; box.style.border = `3px solid ${p.border}`;
    box.appendChild(div(`font-size: ${PIXEL_GRID}px; line-height: 1.1; margin-bottom: 2px;`, def.title));
    box.appendChild(div(`font-size: ${TEXT_MIN}px; line-height: 1.1; opacity: 0.7; margin-bottom: 14px; padding-bottom: 8px; border-bottom: 2px solid ${p.border};`, def.date));
    if (def.kind === 'register') {
      def.entries.forEach((e) => {
        const row = div(`display: flex; align-items: center; gap: 18px; margin: 6px 0; font-size: ${PIXEL_GRID}px;`);
        row.appendChild(div('flex: none;', e));
        row.appendChild(div(`flex: 1; min-width: 160px; height: 10px; opacity: 0.45; background: repeating-linear-gradient(90deg, ${p.ink} 0 3px, transparent 3px 7px); clip-path: polygon(0 40%, 100% 10%, 100% 60%, 0 90%);`));   // línia manuscrita il·legible (dibuixada, no és text)
        box.appendChild(row);
      });
      const margin = div(`margin: 16px 0 0 auto; width: 78%; padding: 8px 12px; border: 2px dashed #3a4a6a; color: #2a3a66; transform: rotate(-1.2deg); font-size: ${TEXT_MIN}px; line-height: 1.2;`);
      margin.appendChild(div('opacity: 0.8; margin-bottom: 4px;', def.marginLabel));
      margin.appendChild(div('', def.margin));
      box.appendChild(margin);
    } else {
      const body = div(`white-space: pre-line; font-size: ${long ? TEXT_MIN : PIXEL_GRID}px; line-height: ${long ? 1.25 : 1.2};`, def.text);
      if (p.rule) body.style.cssText += `background-image: repeating-linear-gradient(transparent 0 ${long ? 29 : 35}px, rgba(40,36,24,0.18) ${long ? 29 : 35}px ${long ? 30 : 36}px);`;
      box.appendChild(body);
    }
    box.appendChild(div(`margin-top: 14px; font-size: ${TEXT_MIN}px; line-height: 1.1; opacity: 0.7; text-align: center;`, 'E - tancar la lectura'));
  }
  return {
    element: box,
    show(def) {
      const id = def ? def.id : null;
      if (id === shownId) return;
      shownId = id;
      if (def) { fill(def); box.style.display = 'block'; } else box.style.display = 'none';
    },
    isVisible: () => shownId !== null,
  };
}
