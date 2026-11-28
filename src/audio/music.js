// =====================================================================
// THE FORGOTTEN VILLAGE — MÚSICA (Fase G): només en moments especials, molt subtil i mai per sobre dels ambients
// =====================================================================
// No hi ha música permanent. Una «cue» és un acord llarg i fosc (tres o quatre sinus lleugerament desafinats, filtrats) que entra molt a poc a poc i
// se'n va igual. Només n'hi pot haver una alhora; entre dues cues hi ha un temps de silenci (COOLDOWN) perquè no es converteixi en banda sonora.
// `puzzle` és una cue que dura mentre dura el puzle (es para amb `stop()`); les altres duren HOLD segons i s'esvaeixen.
export const CUES = {
  puzzle:    { freqs: [110, 164.8, 261.6], attack: 5, hold: Infinity, release: 6, peak: 0.05 },          // la menor, oberta
  discovery: { freqs: [73.4, 110, 174.6, 261.6], attack: 3.5, hold: 9, release: 8, peak: 0.06 },          // re menor
  bells:     { freqs: [82.4, 123.5, 196, 246.9], attack: 4, hold: 10, release: 9, peak: 0.055 },          // mi, sol, si
};
export const COOLDOWN = 40;   // s mínims entre l'inici de dues cues (la `puzzle` no hi compta si ve de la mateixa sessió de puzle)

export function createMusic(engine) {
  let cur = null; let clock = 0; let lastStart = -999;
  const fade = (c, rel) => { if (!c || c.ending) return; c.ending = true; const ctx = engine.ctx; const t = ctx.currentTime; try { c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(Math.max(0.0001, c.g.gain.value), t); c.g.gain.exponentialRampToValueAtTime(0.0001, t + rel); c.oscs.forEach((o) => o.stop(t + rel + 0.1)); } catch (e) { /* no crític */ } c.endAt = clock + rel + 0.2; };
  const api = {
    get current() { return cur && !cur.ending ? cur.name : null; },
    get playing() { return !!cur; },
    play(name) {
      const C = CUES[name]; const ctx = engine.ctx; if (!C || !ctx || !engine.buses.music) return false;
      if (engine.getStep('music') === 0) return false;
      if (cur && !cur.ending) { if (cur.name === name) return false; if (clock - lastStart < COOLDOWN && name !== 'puzzle') return false; fade(cur, 2.5); }
      else if (clock - lastStart < COOLDOWN && name !== 'puzzle') return false;
      const t = ctx.currentTime; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(C.peak, t + C.attack);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.4; g.connect(lp); lp.connect(engine.buses.music);
      const send = ctx.createGain(); send.gain.value = 0.5; lp.connect(send); send.connect(engine.buses.reverb);
      const oscs = C.freqs.map((f, i) => { const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f * (1 + (i - 1.5) * 0.0018); o.connect(g); o.start(t); return o; });
      cur = { name, g, oscs, ending: false, endAt: Infinity, holdUntil: C.hold === Infinity ? Infinity : clock + C.attack + C.hold, release: C.release };
      lastStart = clock; return true;
    },
    stop(rel = 5) { if (cur && !cur.ending) fade(cur, rel); },
    // dt = segons de joc. Acaba les cues que ja han complert el seu temps.
    update(dt) {
      if (!(dt > 0)) return; clock += dt; if (!cur) return;   // el rellotge avança sempre: així el silenci entre cues compta
      if (!cur.ending && clock >= cur.holdUntil) fade(cur, cur.release);
      if (cur.ending && clock >= cur.endAt) cur = null;
    },
  };
  return api;
}
