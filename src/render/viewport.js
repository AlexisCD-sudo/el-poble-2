// =====================================================================
// THE FORGOTTEN VILLAGE — MIDA DE RENDER (Fase Y). Mòdul PUR (sense three ni DOM): es pot provar des de la terminal.
// =====================================================================
// Abans el joc dibuixava UN píxel per cada píxel CSS de la finestra: en un monitor gran o 4K (3840×2160 = 8,3 M de píxels amb boira, ombres i
// llanterna) la targeta gràfica no ho aguantava i el joc anava a batzegades. Ara la resolució interna té un límit de píxels (per defecte 1920×1080
// ≈ 2 M) i el navegador estira el canvas fins a omplir la finestra. Amb finestres més petites no canvia res (escala 1, com fins ara).
export const RENDER = { maxPixels: 1920 * 1080, minSide: 2 };

// cssW, cssH: mida de la finestra en píxels CSS. Retorna la mida interna del canvas (enters ≥ minSide), la mateixa proporció i l'escala aplicada.
export function computeRenderSize(cssW, cssH, opts = {}) {
  const maxPixels = opts.maxPixels || RENDER.maxPixels; const min = opts.minSide || RENDER.minSide;
  const w = Number.isFinite(cssW) && cssW > 0 ? cssW : 1; const h = Number.isFinite(cssH) && cssH > 0 ? cssH : 1;
  const k = w * h > maxPixels ? Math.sqrt(maxPixels / (w * h)) : 1;
  return { width: Math.max(min, Math.round(w * k)), height: Math.max(min, Math.round(h * k)), scale: k, cssW: w, cssH: h };
}
