// =====================================================================
// THE FORGOTTEN VILLAGE — INTERFÍCIE ADAPTABLE (Fase X): menú de pausa i portada per a pantalles petites i grans
// =====================================================================
// pauseMenu.js i titleScreen.js (i theme.js) NO es toquen: aquesta fulla d'estil s'afegeix DESPRÉS de les seves i només en canvia la
// disposició (mides, columnes, marges i mides dels botons). Les mides de lletra no es redueixen mai per sota del mínim del joc (TEXT_MIN).
//   · Pantalla estreta o baixa (mòbil, també en horitzontal): el menú ocupa tota la pantalla i les pestanyes passen a una barra horitzontal.
//   · Pantalla tàctil: botons més grans (≥ 44 px) i sense la indicació «Esc».
//   · Pantalla gran (monitor gran, 4K): el quadre del menú s'amplia (zoom) perquè no quedi petit al mig.
//   · Es respecten els marges segurs dels mòbils amb osca (safe-area) i l'alçada real amb barra del navegador (dvh).
export const BREAKPOINTS = { narrow: 760, short: 520, bigW: 1500, bigH: 950, hugeW: 2200, hugeH: 1300 };
const B = BREAKPOINTS;
const COMPACT = `(max-width: ${B.narrow}px), (max-height: ${B.short}px)`;

export const RESPONSIVE_CSS = `
.fv-pause { padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); box-sizing: border-box; }
.fv-title-screen { overflow-y: auto !important; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); box-sizing: border-box; }
@media (min-width: ${B.bigW}px) and (min-height: ${B.bigH}px) { .fv-frame { zoom: 1.35; } }
@media (min-width: ${B.hugeW}px) and (min-height: ${B.hugeH}px) { .fv-frame { zoom: 1.9; } }
@media ${COMPACT} {
  .fv-frame { width: 100% !important; height: 100% !important; max-height: 100% !important; flex-direction: column !important; border: 0 !important; zoom: 1 !important; }
  .fv-nav { width: auto !important; flex: none !important; flex-direction: row !important; align-items: center !important; gap: 2px !important; padding: 6px 8px !important;
    overflow-x: auto !important; overflow-y: hidden !important; border-right: 0 !important; border-bottom: 1px solid #2a2a2e; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
  .fv-nav::-webkit-scrollbar { display: none; }
  .fv-title, .fv-spacer { display: none !important; }
  .fv-hint { margin: 0 6px !important; white-space: nowrap; flex: none; }
  .fv-nav .fv-btn { flex: none !important; white-space: nowrap; border-left: 0 !important; border-bottom: 3px solid transparent !important; padding: 10px 14px !important; text-align: center !important; }
  .fv-nav .fv-btn.fv-active { border-bottom-color: #e4e1d8 !important; }
  .fv-nav .fv-resume { margin: 0 0 0 6px !important; padding-top: 10px !important; border-top: 0 !important; border-left: 1px solid #2a2a2e; }
  .fv-content { padding: 12px 14px !important; -webkit-overflow-scrolling: touch; }
  .fv-key { flex-wrap: wrap; gap: 10px !important; }
  .fv-tag { margin-left: 0 !important; }
  .fv-vol { flex-wrap: wrap; }
  .fv-vol-name { width: auto !important; }
  .fv-docview { padding: 12px 14px !important; }
  .fv-map { gap: 10px !important; }
  .fv-map canvas { max-height: calc(100vh - 150px) !important; max-height: calc(100dvh - 150px) !important; }
  .fv-legend { min-width: 140px !important; }
  .fv-ts-controls div { gap: 12px !important; }
  .fv-ts-controls b { width: 84px !important; }
}
@media (pointer: coarse) {
  .fv-nav .fv-btn { min-height: 48px; }
  .fv-act, .fv-doc { min-height: 44px; }
  .fv-pip { width: 44px !important; height: 44px !important; }
  .fv-pip.fv-mute { width: 64px !important; }
  .fv-ts-item { padding: 14px 30px !important; min-height: 48px; }
  .fv-hint { display: none !important; }
}
`;

export function installResponsiveUI(doc = document) {
  const st = doc.createElement('style'); st.setAttribute('data-fv', 'responsive'); st.textContent = RESPONSIVE_CSS; doc.head.appendChild(st); return st;
}
