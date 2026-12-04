// =====================================================================
// THE FORGOTTEN VILLAGE — SONS D'INTERACCIÓ I PASSOS NOUS (Fase G): síntesi, sense fitxers
// =====================================================================
// Complementa (no substitueix) src/audio/cryptSounds.js: aquells 20 sons segueixen sent els de la cripta, el mausoleu i el campanar.
// Aquí hi ha el que faltava: tancar la porta de l'església, portes de les cases, calaix, arca, recollir una clau, inserir una clau,
// reixa del cementiri i els passos (pedra, fusta, terra, grava, subterrani). Cada reproducció varia el to i el volum una mica.
export const SFX_NAMES = ['churchDoorShut', 'houseDoorOpen', 'houseDoorClose', 'houseDoorShut', 'drawerOpen', 'chestOpen', 'pickup', 'keyInsert', 'gateOpen'];
export const STEP_SURFACES = ['cobble', 'wood', 'dirt', 'gravel', 'stone', 'crypt', 'gravelDark'];

export function createSfx(engine, synth, rnd = Math.random) {
  const vary = (a) => 1 + (rnd() * 2 - 1) * a;
  const S = {
    // --- interaccions ---
    churchDoorShut(d, t, v, r) { synth.noise(d, 0.5, t, 'lowpass', 220, 70, 0.55 * v, 0.004, 0.8, 0.5); synth.tone(d, 62 * r, t, 0.6, 0.45 * v, 'sine', 38, 0.5); synth.noise(d, 0.22, t + 0.02, 'bandpass', 700, 300, 0.12 * v, 0.003, 1.2, 0.4); },
    houseDoorOpen(d, t, v, r) { synth.noise(d, 1.3, t, 'bandpass', 520 * r, 250 * r, 0.16 * v, 0.1, 5, 0.12); synth.tone(d, 150 * r, t, 1.2, 0.05 * v, 'sawtooth', 110 * r, 0.1); },
    houseDoorClose(d, t, v, r) { synth.noise(d, 0.9, t, 'bandpass', 300 * r, 480 * r, 0.12 * v, 0.1, 5, 0.1); },
    houseDoorShut(d, t, v, r) { synth.noise(d, 0.3, t, 'lowpass', 300, 90, 0.4 * v, 0.003, 0.8, 0.15); synth.tone(d, 85 * r, t, 0.3, 0.3 * v, 'sine', 50, 0.15); },
    drawerOpen(d, t, v, r) { synth.noise(d, 0.55, t, 'bandpass', 700 * r, 420 * r, 0.2 * v, 0.05, 2.5, 0.08); synth.noise(d, 0.12, t + 0.5, 'lowpass', 400, 150, 0.22 * v, 0.003, 0.8, 0.08); synth.tone(d, 1900 * r, t + 0.12, 0.08, 0.02 * v, 'square'); },
    chestOpen(d, t, v, r) { synth.noise(d, 1.2, t, 'bandpass', 380 * r, 760 * r, 0.17 * v, 0.2, 6, 0.1); synth.tone(d, 210 * r, t, 1.1, 0.04 * v, 'sawtooth', 330 * r, 0.1); synth.noise(d, 0.25, t + 1.15, 'lowpass', 350, 100, 0.3 * v, 0.003, 0.8, 0.1); },
    pickup(d, t, v, r) { synth.noise(d, 0.25, t, 'highpass', 2500, 1800, 0.1 * v, 0.01, 0.9, 0.1); synth.tone(d, 1760 * r, t + 0.04, 0.5, 0.07 * v, 'sine', null, 0.2); synth.tone(d, 2349 * r, t + 0.11, 0.4, 0.045 * v, 'sine', null, 0.2); synth.noise(d, 0.35, t + 0.1, 'bandpass', 900, 600, 0.06 * v, 0.05, 1, 0.05); },
    keyInsert(d, t, v, r) { synth.tone(d, 2100 * r, t, 0.07, 0.08 * v, 'square', 1500); synth.noise(d, 0.12, t, 'bandpass', 3000, 2000, 0.1 * v, 0.002, 2, 0.1); synth.tone(d, 1200 * r, t + 0.3, 0.09, 0.09 * v, 'square', 800); synth.noise(d, 0.1, t + 0.3, 'bandpass', 2500, 1500, 0.1 * v, 0.002, 2, 0.1); synth.tone(d, 140 * r, t + 0.5, 0.25, 0.1 * v, 'sine', 90, 0.2); },
    gateOpen(d, t, v, r) { synth.tone(d, 520 * r, t, 0.35, 0.1 * v, 'triangle', 300, 0.35); synth.noise(d, 0.3, t, 'bandpass', 3200, 1500, 0.18 * v, 0.003, 3, 0.35);
      synth.tone(d, 420 * r, t + 0.5, 2.2, 0.06 * v, 'sawtooth', 300 * r, 0.3); synth.noise(d, 2.2, t + 0.5, 'bandpass', 900 * r, 550 * r, 0.14 * v, 0.2, 8, 0.3); },
    // --- Fase P/P4: armari del pis de dalt (reserva sintetitzada dels cops i el cop fort de portes) ---
    knock(d, t, v, r) { [0, 0.3, 0.58].forEach((o) => { synth.noise(d, 0.1, t + o, 'lowpass', 520, 200, 0.5 * v, 0.002, 1, 0.1); synth.tone(d, 95 * r, t + o, 0.14, 0.4 * v, 'sine', 60, 0.1); }); },
    slam(d, t, v, r) { synth.noise(d, 0.35, t, 'lowpass', 900, 150, 1.0 * v, 0.001, 1, 0.06); synth.tone(d, 95 * r, t, 0.6, 1.0 * v, 'sine', 32, 0.05); synth.tone(d, 150 * r, t, 0.18, 0.5 * v, 'triangle', 60, 0.03); },   // cop fort de portes (puum!)
    // --- passos: cada superfície té el seu caràcter ---
    // Fase G.2: més suau i esmorteït (abans: atac de 2 ms, banda a 1800 Hz i cop greu a 170 Hz = «esclops»). Ara: atac de 12 ms, banda més greu i ampla de Q baixa,
    // un tros de «terra» discret i uns ~65 % menys de nivell. Només l'empedrat; la resta de superfícies queden com estaven.
    stepCobble(d, t, v, r) { synth.noise(d, 0.11, t, 'bandpass', 950 * r, 520, 0.11 * v, 0.012, 0.7, 0.07); synth.tone(d, 120 * r, t, 0.1, 0.07 * v, 'sine', 80, 0.05); },
    stepWood(d, t, v, r) { synth.noise(d, 0.14, t, 'bandpass', 420 * r, 260, 0.3 * v, 0.003, 1.4, 0.08); synth.tone(d, 105 * r, t, 0.2, 0.28 * v, 'triangle', 70, 0.08); if (rnd() < 0.12) synth.tone(d, 300 * r, t + 0.05, 0.3, 0.025 * v, 'sawtooth', 200 * r, 0.1); },
    stepDirt(d, t, v, r) { synth.noise(d, 0.16, t, 'lowpass', 700 * r, 300, 0.26 * v, 0.02, 0.7, 0.02); synth.tone(d, 80 * r, t, 0.12, 0.1 * v, 'sine', 55, 0.02); },
    stepGravel(d, t, v, r) { for (let k = 0; k < 4; k++) synth.noise(d, 0.06, t + k * 0.035 * rnd() + k * 0.02, 'bandpass', (2600 + rnd() * 1800) * r, 2200, 0.1 * v, 0.003, 1.6, 0.03); synth.noise(d, 0.12, t, 'lowpass', 500, 250, 0.12 * v, 0.01, 0.7, 0.03); },
    // Fase G.4: la mateixa grava (4 gra de soroll + cos greu) però més FOSCA: grans a 1100–1900 Hz en lloc de 2600–4400, cos més greu, una mica menys de nivell i
    // més cua de sala. És el so de l'interior de l'església, la cripta i el mausoleu. `stepGravel` (plaça, camí d'entrada i carrerons) no s'ha tocat.
    stepGravelDark(d, t, v, r) { for (let k = 0; k < 4; k++) synth.noise(d, 0.07, t + k * 0.035 * rnd() + k * 0.02, 'bandpass', (1100 + rnd() * 800) * r, 900, 0.085 * v, 0.004, 1.2, 0.22); synth.noise(d, 0.13, t, 'lowpass', 360, 190, 0.12 * v, 0.012, 0.7, 0.25); },
    stepStone(d, t, v, r) { synth.noise(d, 0.1, t, 'bandpass', 1300 * r, 700, 0.3 * v, 0.002, 1, 0.35); synth.tone(d, 140 * r, t, 0.16, 0.22 * v, 'sine', 90, 0.35); },
    stepCrypt(d, t, v, r) { synth.noise(d, 0.12, t, 'bandpass', 900 * r, 500, 0.24 * v, 0.003, 1, 0.55); synth.tone(d, 95 * r, t, 0.2, 0.22 * v, 'sine', 62, 0.55); },
  };
  const api = {
    names: [...SFX_NAMES, ...STEP_SURFACES.map((s) => `step${s[0].toUpperCase()}${s.slice(1)}`)],
    has: (n) => typeof S[n] === 'function',
    // Reprodueix un so. Sense context (abans del primer gest) no fa res.
    play(name, { vol = 1 } = {}) {
      const ctx = engine.ctx; const dest = engine.buses.sfx; if (!ctx || !dest || !S[name]) return false;
      try { S[name](dest, ctx.currentTime + 0.005, vol * vary(0.15), vary(0.08)); return true; } catch (e) { return false; }
    },
    step(surface, vol = 1) { return api.play(`step${surface[0].toUpperCase()}${surface.slice(1)}`, { vol }); },
  };
  return api;
}
