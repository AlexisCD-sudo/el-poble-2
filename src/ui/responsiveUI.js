// =====================================================================
// THE FORGOTTEN VILLAGE — INTERFÍCIE ADAPTABLE (Fase X, refeta a la Fase Y): menú de pausa minimalista i textos més petits
// =====================================================================
// pauseMenu.js, titleScreen.js, noteView.js i theme.js NO es toquen (els seus hashes estan protegits): aquesta fulla d'estil s'afegeix DESPRÉS de les seves
// i en canvia la disposició i les mides amb `!important`. Les constants del codi font (TEXT_MIN = 22, PIXEL_GRID = 28) no canvien; aquí només es redueix el que es veu.
//   · Menú de pausa (Fase Y): un sol quadre petit i net, el mateix a totes les mides — una barra de pestanyes a dalt (el títol a l'esquerra i «Tornar al joc» a la dreta),
//     el contingut a sota i la indicació «Esc» com a peu discret. Lletres de 13–18 px (abans 22–32) i icones més petites. Mai no s'amplia en pantalles grans.
//   · Pantalla estreta o baixa (mòbil, també en horitzontal): el quadre ocupa tota la pantalla, la barra de pestanyes es desplaça i les lletres encara són una mica més petites.
//   · Textos de joc (indicació de la tecla E, missatges, inventari, notes i documents): `.fv-hud` (afegit a main.js) es redueix a ~70 % en pantalles petites/tàctils
//     perquè ja no ocupin tota la pantalla, i creix una mica en pantalles molt grans.
//   · Pantalla tàctil: botons ≥ 44 px i sense la indicació «Esc». Es respecten els marges segurs (safe-area) i l'alçada real (dvh).
export const BREAKPOINTS = { narrow: 760, short: 520, bigW: 1900, bigH: 1000 };
export const UI_MIN_PX = 13;   // mida mínima de lletra que fa servir aquesta fulla (menú de pausa, portada i textos del mòbil)
const B = BREAKPOINTS;
const COMPACT = `(max-width: ${B.narrow}px), (max-height: ${B.short}px)`;

export const RESPONSIVE_CSS = `
.fv-pause { padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); box-sizing: border-box; background: rgba(0,0,0,0.9) !important; }
.fv-title-screen { overflow-y: auto !important; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); box-sizing: border-box; }
.fv-frame { position: relative; width: min(94vw, 900px) !important; height: min(84vh, 520px) !important; flex-direction: column !important; }
.fv-nav { width: auto !important; flex: none !important; flex-direction: row !important; align-items: center !important; gap: 2px !important; padding: 0 8px !important;
  overflow-x: auto !important; overflow-y: hidden !important; border-right: 0 !important; border-bottom: 1px solid #2a2a2e; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
.fv-nav::-webkit-scrollbar { display: none; }
.fv-title { display: block !important; flex: none; margin: 0 12px 0 6px !important; padding: 0 !important; border: 0 !important; font-size: 13px !important; letter-spacing: 0.2em !important; }
.fv-spacer { display: block !important; flex: 1 !important; }
.fv-nav .fv-btn { flex: none !important; white-space: nowrap; border-left: 0 !important; border-bottom: 2px solid transparent !important; padding: 11px 10px !important; font-size: 16px !important; text-align: center !important; }
.fv-nav .fv-btn.fv-active { border-bottom-color: #e4e1d8 !important; }
.fv-nav .fv-resume { margin: 0 0 0 6px !important; padding-top: 11px !important; border-top: 0 !important; border-left: 1px solid #2a2a2e; }
.fv-hint { position: absolute; right: 12px; bottom: 5px; margin: 0 !important; font-size: 13px !important; color: #55544f !important; }
.fv-content { padding: 14px 18px 26px !important; -webkit-overflow-scrolling: touch; }
.fv-h { font-size: 21px !important; } .fv-sub { font-size: 14px !important; margin-bottom: 12px !important; }
.fv-key { padding: 7px 10px !important; margin-bottom: 7px !important; gap: 10px !important; } .fv-key canvas { width: 72px !important; height: 36px !important; }
.fv-key-name { font-size: 17px !important; } .fv-key-desc { font-size: 14px !important; } .fv-tag { font-size: 13px !important; padding: 4px 7px !important; margin-left: 0 !important; }
.fv-doc { font-size: 15px !important; padding: 5px 10px !important; } .fv-doc-title { font-size: 18px !important; } .fv-doc-src { font-size: 13px !important; } .fv-doc-text { font-size: 16px !important; }
.fv-docview { padding: 12px 16px !important; }
.fv-legend { font-size: 14px !important; min-width: 140px !important; } .fv-map canvas { max-height: calc(min(84vh, 520px) - 120px) !important; }
.fv-act { font-size: 17px !important; padding: 7px 16px !important; margin: 8px 0 !important; }
.fv-note { font-size: 14px !important; padding: 7px 10px !important; } .fv-p { font-size: 14px !important; margin: 5px 0 !important; }
.fv-vol { padding: 6px 10px !important; margin-bottom: 7px !important; gap: 10px !important; flex-wrap: wrap; } .fv-vol-name { font-size: 17px !important; width: 110px !important; }
.fv-pip { width: 28px !important; height: 28px !important; } .fv-pip.fv-mute { width: 48px !important; font-size: 13px !important; }
.fv-ctl { font-size: 15px !important; gap: 14px !important; padding: 6px 0 !important; } .fv-ctl b { width: 100px !important; }
.fv-hud { zoom: 1; }
@media (min-width: ${B.bigW}px) and (min-height: ${B.bigH}px) { .fv-hud { zoom: 1.25; } }
@media ${COMPACT} {
  .fv-frame { width: 100% !important; height: 100% !important; max-height: 100% !important; border: 0 !important; }
  .fv-title, .fv-spacer { display: none !important; }
  .fv-nav { padding: 0 4px !important; }
  .fv-nav .fv-btn { font-size: 15px !important; padding: 10px 9px !important; }
  .fv-nav .fv-resume { margin-left: auto !important; }
  .fv-hint { display: none !important; }
  .fv-content { padding: 10px 12px !important; }
  .fv-key { flex-wrap: wrap; } .fv-map { gap: 10px !important; flex-direction: column; }
  .fv-map canvas { max-height: calc(100vh - 120px) !important; max-height: calc(100dvh - 120px) !important; }
  .fv-ts-item { font-size: 18px !important; } .fv-ts-status { font-size: 14px !important; } .fv-ts-controls div { font-size: 14px !important; gap: 12px !important; } .fv-ts-controls b { width: 84px !important; }
  .fv-hud { zoom: 0.7; }
}
@media (pointer: coarse) {
  .fv-nav .fv-btn { min-height: 44px; }
  .fv-act, .fv-doc { min-height: 40px; }
  .fv-pip { width: 40px !important; height: 40px !important; } .fv-pip.fv-mute { width: 60px !important; }
  .fv-ts-item { padding: 14px 30px !important; min-height: 48px; }
  .fv-hint { display: none !important; }
  .fv-hud { zoom: 0.7; }
}
`;

export function installResponsiveUI(doc = document) {
  const st = doc.createElement('style'); st.setAttribute('data-fv', 'responsive'); st.textContent = RESPONSIVE_CSS; doc.head.appendChild(st); return st;
}
