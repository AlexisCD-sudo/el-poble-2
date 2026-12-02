// =====================================================================
// EL POBLE — DIRECCIÓ ARTÍSTICA PS2 (Fase K): TOTS els valors visuals nous, en un sol lloc
// =====================================================================
// Dades pures (cap import de three, cap DOM en importar-lo). Interruptor per comparar «abans / després» SENSE tocar codi:
//   · joc normal ........ direcció artística nova activa
//   · afegir `?art=legacy` a l'adreça (p. ex. http://localhost:5173/el-poble-2/?art=legacy) → valors anteriors a la Fase K
// Els valors són un PUNT DE PARTIDA conservador (no s'han pogut veure en pantalla en preparar-los): s'afinen aquí, sense tocar el codi.
// =====================================================================

export const LEGACY_WORLD = {
  hemi: { sky: 0x9aafd0, ground: 0x303040, intensity: 1.5 },
  moon: { color: 0xb5c9ff, intensity: 1.2 },
  fog: { near: 8, far: 60 },
  vignette: 0,
  refine: false,
};

export const ART_WORLD = {
  hemi: { sky: 0x8296bc, ground: 0x151822, intensity: 1.1 },   // ambient més baix i terra més fosc → més contrast (les ombres «cauen»)
  moon: { color: 0xa9bff0, intensity: 0.9 },
  fog: { near: 6, far: 50 },                                   // el color de la boira NO canvia (ha de coincidir amb l'horitzó del cel)
  vignette: 0.22,                                              // opacitat màxima de la vinyeta (CSS, cost gairebé nul)
  refine: true,                                                // textures refinades (vegeu textureRefine.js)
};

// El món 3D utilitza per defecte els materials originals.
export const MATERIALS_V2_ENABLED = false;

// Quines textures es refinen i amb quins paràmetres (veure textureRefine.js). Només textures SENSE transparència.
export const REFINE = {
  // Fase M: pedra, teulada, fusta i terra es pinten ja a 128/128/64/64 px (materialArt.js) → només es refinen SENSE ampliar (up: 1): taques, humitat i gra suaus.
  stone:     { up: 1, grain: 0.03, stains: 0.14, damp: 0.16, grime: 0.10, seed: 101 },
  facade:    { up: 1, grain: 0.012, stains: 0.05, damp: 0.05, grime: 0.04, seed: 107 },   // Fase M.1: façanes llises; refinament gairebé nul (només filtre de mipmaps i anisotropia)
  stoneWorn: { up: 2, grain: 0.07, stains: 0.20, damp: 0.20, grime: 0.20, seed: 102 },
  roof:      { up: 1, grain: 0.03, stains: 0.12, damp: 0.14, grime: 0.08, seed: 103 },
  wood:      { up: 1, grain: 0.035, stains: 0.12, damp: 0.10, grime: 0.12, seed: 104 },
  cobble:    { up: 2, grain: 0.06, stains: 0.20, damp: 0.35, grime: 0.22, seed: 105 },
  dirt:      { up: 1, grain: 0.03, stains: 0.10, damp: 0.12, grime: 0.06, seed: 106 },
};

// Tipografies (fitxers a public/fonts/, vegeu public/fonts/LLEGEIX-ME.txt). Cap servei extern.
export const FONT_FILES = {
  title: { family: 'Anton', file: 'Anton-Regular', weight: '400' },
  ui: { family: 'Pixelify Sans', file: 'PixelifySans-Regular', weight: '400 700' },
};

export function artEnabled(loc = (typeof location !== 'undefined' ? location : null)) {
  return !(loc && typeof loc.search === 'string' && /[?&]art=legacy(&|$)/.test(loc.search));
}
// `undergroundView()` (main.js → cryptFrame) reescriu la intensitat de les llums globals a cada fotograma amb els valors de la superfície
// (1.5 i 1.2, a layout.js, que no es toca): per això la direcció nova s'aplica com a FACTOR que s'esvaeix en baixar a la cripta.
export function lightScale(plan = worldPlan()) {
  return { hemi: plan.hemi.intensity / LEGACY_WORLD.hemi.intensity, moon: plan.moon.intensity / LEGACY_WORLD.moon.intensity };
}
export function worldPlan(enabled = artEnabled()) { return enabled ? ART_WORLD : LEGACY_WORLD; }

// =====================================================================
// LLUMS D'INTERIOR (Fase L): ajust de les llums JA EXISTENTS (cap llum nova → cap cost de shader afegit)
// =====================================================================
// Les dades originals (layout.js, belfryData.js, mausoleumData.js, opcions de village.js) NO es toquen: aquí hi ha només FACTORS i desplaçaments,
// aplicats en crear/actualitzar cada llum. `i` = factor d'intensitat, `d` = factor d'abast (distance), `dx/dy/dz` = desplaçament (m) de la posició.
// Amb `?art=legacy` tots els factors valen 1 i els desplaçaments 0 (els valors anteriors a la Fase K).
// Valors triats amb `node tools/analitza-llums.js` (model de la il·luminació de Three.js sobre cada interior; vegeu docs/FASE_L_LLUMS_INTERIORS.md).
export const IDENTITY_TUNING = { i: 1, d: 1, dx: 0, dy: 0, dz: 0 };
export const LIGHT_TUNING = {
  // Cases: abans 1,5–1,6 d'intensitat i 2,9 m d'abast (una taca minúscula que no arribava ni a les cantonades). Ara il·lumina tota l'estança amb degradat.
  'L-HA':  { i: 18, d: 2.3, dx: 0, dy: 0.3, dz: -0.8 },   // cap a la calaixera (clau del guardià)
  'L-HB':  { i: 16, d: 2.3, dx: -0.5, dy: 0.3, dz: -0.9 },   // la llum era a 1 m de la paret sud: s'acosta al centre per no «regalimar» cap a fora
  'L-HC0': { i: 16, d: 2.3, dx: 0, dy: 0.3, dz: 0 },
  'L-HC1': { i: 26, d: 2.3, dx: 0, dy: 0.2, dz: 0 },
  // Església: la llum dels ciris de l'altar (a 1,5 m d'alçada, al fons) amb abast 9 no arribava a la meitat de la nau. S'alça i s'avança cap a la nau.
  CHURCH:  { i: 16, d: 1.6, dx: 0, dy: 1.5, dz: 1.5 },
  MAU:     { i: 14, d: 1, dx: 0, dy: 0, dz: 0 },              // la sala i la cambra feien 1,5: només es veia l'ambient
  CRYPT:   { i: 1.4, d: 1, dx: 0, dy: 0, dz: 0 },            // ja era la millor il·luminada: només s'aclareixen la gran sala i l'escala
  BEL:     { i: 6, d: 1.3, dx: 0, dy: 0, dz: 0 },            // factor sobre el pla de belfryLightPlan (cada tram de l'escala)
};
// `base` = { intensity, distance, x, y, z } (x/y/z opcionals). Retorna una còpia ajustada (o idèntica amb ?art=legacy).
export function tuneLight(id, base, enabled = artEnabled()) {
  const t = enabled ? (LIGHT_TUNING[id] || IDENTITY_TUNING) : IDENTITY_TUNING;
  const out = { ...base, intensity: base.intensity * t.i, distance: base.distance * t.d, i: t.i, d: t.d };
  if (base.x !== undefined) out.x = base.x + t.dx; if (base.y !== undefined) out.y = base.y + t.dy; if (base.z !== undefined) out.z = base.z + t.dz;
  return out;
}
// Tot el que main.js necessita en una sola crida (per no inflar-lo): factors de la cripta, el mausoleu i el campanar.
export function tunedLights(mausoleum, crypt, enabled = artEnabled()) {
  return { mau: tuneLight('MAU', mausoleum.light, enabled), crypt: tuneLight('CRYPT', crypt.light, enabled), bel: tuneLight('BEL', { intensity: 1, distance: 1 }, enabled) };
}

// Vinyeta CSS (només amb la direcció nova). pointer-events: none → no afecta el pointer lock ni els clics.
export function installVignette(doc, plan = worldPlan()) {
  if (!doc || !plan.vignette) return null;
  const v = doc.createElement('div'); v.dataset.role = 'vignette';
  v.style.cssText = `position:fixed;inset:0;z-index:5;pointer-events:none;background:radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,${plan.vignette}) 100%);`;
  doc.body.appendChild(v); return v;
}
