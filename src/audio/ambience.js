// =====================================================================
// THE FORGOTTEN VILLAGE — AMBIENTS (Fase G): capes contínues per zona i sons ocasionals amb molt de silenci
// =====================================================================
// Capes contínues (només 5 nodes de so, tots sobre UNA sola font de soroll en bucle + 2 oscil·ladors): vent agut, vent greu, retomb sord i un
// bordó greu. Cada zona fixa el guany de cada capa i el «tancament» (filtre passabaixos de tot l'ambient: dins d'una casa el vent s'esmorteeix).
// El canvi de zona és una fosa (constant de temps TAU): sense talls en travessar una porta.
// Sons ocasionals (cruixits, gotes, sons llunyans, ressonàncies): cada zona té els seus, amb intervals llargs i aleatoris (`gap`), mai més d'un alhora.
export const TAU = 1.6;   // segons de la fosa entre ambients
export const AMBIENCE = {
  //             windHi, windLow, rumble, drone, muffle (Hz)
  outdoor:     { windHi: 0.11, windLow: 0.12, rumble: 0.00, drone: 0.00, muffle: 9000 },   // Fase G.1: nivell de CALMA (abans 0,32 / 0,30, sempre igual); les ràfegues (OUTDOOR_WIND) hi pugen a sobre
  house:       { windHi: 0.05, windLow: 0.10, rumble: 0.04, drone: 0.02, muffle: 700 },
  church:      { windHi: 0.05, windLow: 0.12, rumble: 0.07, drone: 0.05, muffle: 1800 },
  cemetery:    { windHi: 0.30, windLow: 0.24, rumble: 0.00, drone: 0.01, muffle: 9000 },
  underground: { windHi: 0.00, windLow: 0.04, rumble: 0.14, drone: 0.10, muffle: 1200 },
  belfry:      { windHi: 0.42, windLow: 0.26, rumble: 0.02, drone: 0.02, muffle: 3500 },
};
// Sons ocasionals: [nom, pes]; gap = [mín, màx] segons entre dos sons de la zona (silencis llargs com a part de l'atmosfera).
export const EVENTS = {
  outdoor:     { gap: [14, 34], list: [['creakWood', 3], ['distantKnock', 2], ['rustle', 2]] },   // Fase G.1: les ràfegues de l'exterior les fa OUTDOOR_WIND (no s'hi sumen les de la llista)
  house:       { gap: [9, 24], list: [['creakWood', 5], ['settle', 2], ['muffledWind', 2]] },
  church:      { gap: [10, 26], list: [['stoneTick', 4], ['creakWood', 2], ['lowSwell', 2]] },
  cemetery:    { gap: [12, 30], list: [['rustle', 4], ['gust', 3], ['distantKnock', 1]] },
  underground: { gap: [3.5, 10], list: [['drip', 7], ['lowSwell', 2], ['stoneTick', 1]] },
  belfry:      { gap: [6, 15], list: [['beamCreak', 5], ['gust', 3], ['stoneTick', 1]] },
};
// Fase G.1 — vent de l'EXTERIOR: llarga calma (el nivell base de dalt) i, de tant en tant, una ràfega suau i irregular. Cada ràfega té una pujada, una
// durada i una alçada aleatòries; de vegades en ve una de petita poc després (com el vent de debò). Només s'aplica a la zona `outdoor`: la resta de
// zones (casa, església, cementiri, cripta, campanar) conserven exactament la seva modulació d'abans.
export const OUTDOOR_WIND = {
  firstGap: [7, 16],        // s fins a la primera ràfega en arribar a l'exterior
  gap: [28, 75],            // s de calma entre dues ràfegues (una ràfega cada ~1 minut, de mitjana)
  rise: [1.8, 3.6],         // s de pujada
  hold: [0.6, 2.2],         // s al màxim
  fall: [3, 6],             // s de baixada
  peak: [1.5, 2.3],         // multiplicador del nivell de calma al màxim
  echoChance: 0.2,          // probabilitat d'una segona ràfega petita poc després
  echoGap: [7, 12], echoPeak: [1.2, 1.6],
  lowShare: 0.5,            // la ràfega fa pujar el vent greu la meitat que l'agut
};
export const MIN_SPACING = 2.5;   // s mínims entre dos sons ocasionals (a més del gap)

export function pickWeighted(list, r) { const tot = list.reduce((a, [, w]) => a + w, 0); let x = r * tot; for (const [n, w] of list) { x -= w; if (x < 0) return n; } return list[list.length - 1][0]; }

export function createAmbience(engine, synth, rnd = Math.random) {
  let nodes = null; let zone = null; let nextAt = 0; let clock = 0; let lastEventAt = -99; let gustT = 0; let lastEvent = null; let active = true;
  let windPhase = 'calm'; let gustCount = 0; let echoNext = false;   // vent exterior (Fase G.1)
  const between = (r) => r[0] + rnd() * (r[1] - r[0]);
  const gapOf = (z) => { const g = EVENTS[z].gap; return g[0] + rnd() * (g[1] - g[0]); };
  function build(ctx) {
    const dest = engine.buses.ambient; const src = ctx.createBufferSource(); src.buffer = engine.noiseBuffer(); src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 0.3; lp.connect(dest);        // tancament de la zona
    const mk = (type, f, q) => { const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; src.connect(fl); fl.connect(g); g.connect(lp); return { fl, g }; };
    const hi = mk('bandpass', 750, 0.7); const low = mk('lowpass', 240, 0.5); const rum = mk('lowpass', 85, 0.7);
    const dg = ctx.createGain(); dg.gain.value = 0; dg.connect(lp);
    const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 55; o1.connect(dg); const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 55.7; o2.connect(dg);
    const send = ctx.createGain(); send.gain.value = 0.35; lp.connect(send); send.connect(engine.buses.reverb);
    src.start(0, rnd() * 1.9); o1.start(); o2.start();
    nodes = { src, lp, hi, low, rum, dg, o1, o2 };
  }
  engine.onReady((ctx) => { try { build(ctx); if (zone) api.setZone(zone, true); } catch (e) { nodes = null; } });
  function applyZone(z) {
    if (!nodes) return; const A = AMBIENCE[z]; const t = engine.ctx.currentTime;
    nodes.hi.g.gain.setTargetAtTime(A.windHi, t, TAU); nodes.low.g.gain.setTargetAtTime(A.windLow, t, TAU);
    nodes.rum.g.gain.setTargetAtTime(A.rumble, t, TAU); nodes.dg.gain.setTargetAtTime(A.drone, t, TAU); nodes.lp.frequency.setTargetAtTime(A.muffle, t, TAU);
  }
  const E = {   // sons ocasionals (a l'ambient, amb una mica de reverberació segons el lloc)
    creakWood(d, t, v) { const f = 180 + rnd() * 220; synth.noise(d, 0.5 + rnd() * 0.8, t, 'bandpass', f, f * (0.55 + rnd() * 0.3), 0.07 * v, 0.1, 6, 0.2); synth.tone(d, f * 0.8, t, 0.5, 0.012 * v, 'sawtooth', f * 0.6, 0.2); },
    beamCreak(d, t, v) { const f = 110 + rnd() * 90; synth.noise(d, 1.2 + rnd(), t, 'bandpass', f, f * 1.5, 0.1 * v, 0.2, 7, 0.3); synth.tone(d, f * 1.5, t, 1.0, 0.02 * v, 'sawtooth', f, 0.3); },
    settle(d, t, v) { synth.noise(d, 0.35, t, 'lowpass', 300, 90, 0.1 * v, 0.01, 0.8, 0.1); synth.tone(d, 70, t, 0.3, 0.06 * v, 'sine', 48, 0.1); },
    stoneTick(d, t, v) { const f = 1100 + rnd() * 1400; synth.tone(d, f, t, 0.07, 0.03 * v, 'sine', f * 0.8, 0.6); synth.noise(d, 0.06, t, 'bandpass', f, f * 0.7, 0.04 * v, 0.002, 2, 0.6); },
    drip(d, t, v) { const f = 900 + rnd() * 900; synth.tone(d, f, t, 0.12, 0.05 * v, 'sine', f * 0.45, 0.9); if (rnd() < 0.3) synth.tone(d, f * 0.8, t + 0.28, 0.1, 0.02 * v, 'sine', f * 0.4, 0.9); },
    lowSwell(d, t, v) { synth.tone(d, 46 + rnd() * 12, t, 5, 0.06 * v, 'sine', null, 0.6); synth.noise(d, 5, t, 'lowpass', 120, 70, 0.08 * v, 1.5, 0.7, 0.5); },
    distantKnock(d, t, v) { for (let k = 0; k < 2; k++) { synth.noise(d, 0.18, t + k * 0.42, 'lowpass', 380, 160, 0.05 * v, 0.004, 0.9, 0.5); synth.tone(d, 120, t + k * 0.42, 0.2, 0.02 * v, 'sine', 80, 0.5); } },
    rustle(d, t, v) { synth.noise(d, 1.4 + rnd(), t, 'bandpass', 3000 + rnd() * 1500, 2200, 0.05 * v, 0.5, 0.8, 0.05); },
    gust(d, t, v) { synth.noise(d, 3.5 + rnd() * 2, t, 'bandpass', 500, 1300, 0.13 * v, 1.4, 1.2, 0.1); },
    muffledWind(d, t, v) { synth.noise(d, 3, t, 'lowpass', 400, 700, 0.06 * v, 1.2, 0.8, 0.05); },
  };
  const api = {
    get zone() { return zone; }, get lastEvent() { return lastEvent; }, get built() { return !!nodes; },
    get windPhase() { return windPhase; }, get gustCount() { return gustCount; },   // només per a les proves
    setActive(a) { active = !!a; },
    // Canvi de zona (fosa progressiva). `force` torna a aplicar-la (p. ex. quan el context es crea després).
    setZone(z, force = false) {
      if (!AMBIENCE[z]) return; const changed = z !== zone; const was = zone; zone = z;
      if (changed && (was === 'outdoor' || z === 'outdoor')) { windPhase = 'calm'; echoNext = false; gustT = z === 'outdoor' ? between(OUTDOOR_WIND.firstGap) : 3 + rnd() * 6; }   // en entrar/sortir de l'exterior, el vent comença de calma
      if (changed || force) { applyZone(z); if (changed) nextAt = clock + Math.min(gapOf(z), 5 + rnd() * 6); }   // al arribar a un lloc nou, el primer so no triga gaire
    },
    // dt = segons de joc (0 en pausa: res no avança).
    update(dt) {
      if (!(dt > 0) || !active || !zone) return;
      clock += dt;
      if (nodes) {   // ràfegues: el vent respira lentament
        gustT -= dt;
        if (gustT <= 0 && zone === 'outdoor') {   // calma ↔ ràfega suau (OUTDOOR_WIND)
          const W = OUTDOOR_WIND; const A = AMBIENCE.outdoor; const t = engine.ctx.currentTime;
          if (windPhase === 'calm') {
            const k = echoNext ? between(W.echoPeak) : between(W.peak); const rise = between(W.rise); windPhase = 'gust'; gustCount++;
            nodes.hi.g.gain.setTargetAtTime(A.windHi * k, t, rise / 3); nodes.low.g.gain.setTargetAtTime(A.windLow * (1 + (k - 1) * W.lowShare), t, rise / 2.5);
            nodes.hi.fl.frequency.setTargetAtTime(620 + rnd() * 520, t, rise / 2); gustT = rise + between(W.hold);
          } else {
            const fall = between(W.fall); windPhase = 'calm'; echoNext = !echoNext && rnd() < W.echoChance;
            nodes.hi.g.gain.setTargetAtTime(A.windHi, t, fall / 3); nodes.low.g.gain.setTargetAtTime(A.windLow, t, fall / 3); nodes.hi.fl.frequency.setTargetAtTime(520, t, fall / 2);
            gustT = fall + (echoNext ? between(W.echoGap) : between(W.gap));
          }
        } else if (gustT <= 0 && zone !== 'outdoor') {   // resta de zones: la modulació d'abans, sense canvis
          gustT = 3 + rnd() * 6; const A = AMBIENCE[zone]; const t = engine.ctx.currentTime; const k = 0.6 + rnd() * 0.8;
          nodes.hi.g.gain.setTargetAtTime(A.windHi * k, t, 1.2); nodes.hi.fl.frequency.setTargetAtTime(560 + rnd() * 500, t, 1.5);
        }
      }
      if (clock >= nextAt && clock - lastEventAt >= MIN_SPACING) {
        const name = pickWeighted(EVENTS[zone].list, rnd()); lastEvent = { name, zone, at: clock }; lastEventAt = clock; nextAt = clock + gapOf(zone);
        if (nodes && engine.ctx) { try { E[name](engine.buses.ambient, engine.ctx.currentTime + 0.01, 0.7 + rnd() * 0.6); } catch (e) { /* no crític */ } }
      }
    },
    eventNames: () => Object.keys(E),
  };
  return api;
}
