// =====================================================================
// THE FORGOTTEN VILLAGE — SONS DE LA CRIPTA (Fase D.3): síntesi WebAudio, sense fitxers ni dependències
// =====================================================================
// L'AudioContext es crea la primera vegada que se'n demana un so (a partir de la tecla E: gest de l'usuari).
// Sense AudioContext (Node, navegador antic) tot són no-ops: el joc continua igual.
// Fase G: si es passa un motor compartit (`engine`), el context i el canal d'efectes són els seus (un sol AudioContext per a tot el joc, amb
// volum propi i pausa). Sense motor es comporta exactament com abans. Cap so no s'ha canviat.
export function createCryptSounds(engine = null, { override = null } = {}) {   // Fase P: `override(nom)` → true = ja ha sonat un fitxer en lloc de la síntesi
  let ctx = null; let master = null; let failed = false; let VOL = 1;   // Fase T: volum relatiu del so que sona (play(nom, vol))
  function ensure() {
    if (engine) {
      if (!engine.ready) { if (!engine.unlock()) return null; }
      ctx = engine.ctx; master = engine.buses.sfx; return ctx;
    }
    if (ctx || failed) return ctx;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) { failed = true; return null; }
    try { ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination); } catch (e) { failed = true; ctx = null; }
    return ctx;
  }
  function noise(seconds) {
    const n = Math.floor(ctx.sampleRate * seconds); const buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0);
    let s = 1; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
    const src = ctx.createBufferSource(); src.buffer = buf; return src;
  }
  function env(gain, t0, attack, hold, release, peak) {
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    gain.gain.setValueAtTime(peak, t0 + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + hold + release);
  }
  function tone(freq, t0, dur, peak, type = 'sine', slideTo = null) {
    const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    env(g, t0, 0.01, dur * 0.3, dur * 0.7, peak * VOL); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function filtered(seconds, t0, type, f0, f1, peak, attack = 0.05) {
    const src = noise(seconds); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
    f.type = type; f.frequency.setValueAtTime(f0, t0); f.frequency.linearRampToValueAtTime(f1, t0 + seconds);
    env(g, t0, attack, seconds * 0.5, seconds * 0.5 - attack, peak * VOL); src.connect(f); f.connect(g); g.connect(master); src.start(t0); src.stop(t0 + seconds);
  }
  // Campana: parcials no harmònics (to amb brillantor de bronze); cada parcial decau més ràpid com més aguda.
  function bell(f, dur, peak, t) {
    [[1, 1, 1], [2, 0.5, 0.7], [2.76, 0.36, 0.5], [5.4, 0.2, 0.3], [8.93, 0.1, 0.22]].forEach(([m, a, d]) => tone(f * m, t, dur * d, peak * a, 'sine'));
    filtered(0.06, t, 'highpass', 2500, 2500, peak * 0.5, 0.002);
  }
  const SOUNDS = {
    disc(t) { filtered(0.18, t, 'lowpass', 900, 200, 0.5, 0.005); tone(110, t, 0.22, 0.35, 'triangle', 70); },       // clac de pedra
    solved(t) { tone(55, t, 1.6, 0.5, 'sine', 41); tone(82, t + 0.05, 1.2, 0.25, 'sine', 55); filtered(1.2, t, 'lowpass', 400, 120, 0.3); },
    mechanism(t) { filtered(2.2, t, 'lowpass', 220, 90, 0.7, 0.3); tone(38, t, 2.2, 0.5, 'sine', 30); },              // retrunyiment greu
    lid(t) { filtered(2.6, t, 'bandpass', 500, 260, 0.45, 0.2); tone(48, t, 2.6, 0.25, 'sine', 40); },                // arrossegament de pedra
    key(t) { tone(1760, t, 0.5, 0.18, 'sine'); tone(2637, t + 0.02, 0.35, 0.1, 'sine'); filtered(0.08, t, 'highpass', 3000, 3000, 0.2, 0.002); },
    // --- Fase E: mausoleu ---
    slab(t) { filtered(0.26, t, 'lowpass', 750, 150, 0.55, 0.01); tone(88, t, 0.28, 0.3, 'triangle', 58); },        // llosa de pedra que llisca
    door(t) { filtered(3.2, t, 'bandpass', 430, 170, 0.45, 0.4); tone(72, t, 3.2, 0.12, 'sawtooth', 52); },           // roure vell que grinyola
    glow(t) { [330, 392, 440, 523, 587, 659, 784].forEach((f, i) => tone(f, t + i * 0.45, 1.0, 0.11, 'sine')); },     // un to per llosa que s'il·lumina (0,45 s cadascun)
    stone(t) { filtered(5, t, 'lowpass', 270, 70, 0.85, 0.5); tone(34, t, 5, 0.5, 'sine', 27); filtered(1.4, t + 0.1, 'bandpass', 600, 220, 0.3, 0.05); },   // llosa enorme que s'enfonsa
    note(t) { filtered(0.25, t, 'bandpass', 3000, 1800, 0.2, 0.02); },                                               // paper
    // --- Fase F: campanar ---
    towerDoor(t) { filtered(2.4, t, 'bandpass', 380, 150, 0.4, 0.3); tone(64, t, 2.4, 0.12, 'sawtooth', 48); tone(1500, t + 0.05, 0.3, 0.06, 'sine'); },   // roure vell i un pany de bronze
    rope(t) { filtered(0.35, t, 'bandpass', 500, 320, 0.25, 0.03); },                                                // corda que s'estira
    bellSmall(t) { bell(880, 3.4, 0.2, t); },                                                                          // petita: aguda i clara
    bellLarge(t) { bell(196, 7, 0.42, t); tone(98, t, 6, 0.2, 'sine'); },                                              // gran: greu i llarga
    bellMedium(t) { bell(392, 5, 0.3, t); },                                                                           // mitjana: to mitjà
    // --- Fase R3: ensurts de les clavegueres ---
    bat(t) { for (let i = 0; i < 7; i++) { filtered(0.12, t + i * 0.11, 'bandpass', 2600 + i * 120, 1800, 0.16, 0.01); } tone(3400, t, 0.3, 0.07, 'sine', 5200); tone(4200, t + 0.35, 0.25, 0.05, 'sine', 2800); filtered(1.1, t, 'bandpass', 900, 500, 0.12, 0.2); },   // aleteig i xisclets
    sting(t) { tone(55, t, 3.4, 0.45, 'sine', 62); tone(58, t, 3.4, 0.3, 'sawtooth', 66); tone(466, t + 0.6, 2.6, 0.09, 'triangle', 622); tone(494, t + 0.6, 2.6, 0.09, 'triangle', 659); filtered(3.2, t, 'lowpass', 160, 700, 0.35, 1.6); },   // pujada de música greu i desafinada
    // --- Fase S: gotera de les clavegueres (una sola gota amb un eco suau; el to varia una mica cada vegada) ---
    drip(t) { const f = 820 + Math.random() * 520; tone(f, t, 0.1, 0.13, 'sine', f * 0.5); tone(f * 1.5, t + 0.005, 0.05, 0.04, 'sine', f * 0.8); filtered(0.05, t, 'bandpass', 3200, 1800, 0.035, 0.002); tone(f * 0.96, t + 0.24, 0.09, 0.05, 'sine', f * 0.48); tone(f * 0.92, t + 0.47, 0.08, 0.022, 'sine', f * 0.46); },
    // --- Fase T: jardí del pou i escala (tots discrets) ---
    creak(t) { const f = 330 + Math.random() * 90; tone(f, t, 0.6, 0.05, 'sawtooth', f * 0.62); tone(f * 1.5, t + 0.04, 0.5, 0.025, 'square', f * 0.9); filtered(0.55, t, 'bandpass', 1500, 700, 0.05, 0.08); },   // ferro vell que grinyola (el volum el dóna la distància)
    wind(t) { filtered(3.6, t, 'bandpass', 380, 240, 0.11, 1.4); filtered(3.2, t + 0.3, 'lowpass', 260, 140, 0.09, 1.2); },                                          // ràfega suau i greu
    branch(t) { tone(150, t, 0.9, 0.05, 'sawtooth', 96); filtered(0.7, t, 'bandpass', 900, 420, 0.05, 0.12); filtered(0.07, t + 0.55, 'bandpass', 2400, 1500, 0.04, 0.004); },   // una branca seca que gemega i fa un clic
    distant(t) { filtered(1.3, t, 'lowpass', 180, 70, 0.16, 0.2); tone(62, t + 0.05, 1.1, 0.06, 'sine', 48); },                                                     // un cop sord molt llunyà
    // Fase X: graó d'escala = dos copets secs i petits (mà i peu) de fusta, amb soroll filtrat curt i un cos greu molt breu; cap to net.
    rung(t) {
      const r = () => 0.85 + Math.random() * 0.3; const a = r();
      filtered(0.045, t, 'bandpass', 1500 * a, 900, 0.16, 0.002); tone(135 * a, t, 0.07, 0.11, 'sine', 95);
      const t2 = t + 0.1 + Math.random() * 0.06; const b = r();
      filtered(0.04, t2, 'bandpass', 1900 * b, 1100, 0.1, 0.002); tone(165 * b, t2, 0.06, 0.07, 'sine', 110);
    },
    // Fase X: la galleda baixa per la corda (fregament suau de cànem i fusta, sense tons) i toca l'aigua (xip-xap: cop mat, bombolles i gotes).
    ropeSlide(t) { filtered(0.9, t, 'bandpass', 700, 420, 0.07, 0.15); filtered(0.8, t + 0.15, 'highpass', 2600, 1800, 0.025, 0.2); filtered(0.07, t + 0.35, 'bandpass', 260, 200, 0.06, 0.004); },
    splash(t) {
      filtered(0.3, t, 'lowpass', 1800, 300, 0.3, 0.004); filtered(0.5, t + 0.02, 'bandpass', 1100, 500, 0.12, 0.02);
      tone(120, t, 0.14, 0.14, 'sine', 70);
      for (let i = 0; i < 5; i++) { const f = 350 + Math.random() * 500; tone(f, t + 0.06 + i * (0.05 + Math.random() * 0.05), 0.07, 0.04, 'sine', f * 1.6); }
      filtered(0.12, t + 0.45, 'bandpass', 1400, 900, 0.03, 0.01);
    },
    // --- Fase U: sons de reserva de la seqüència final (si els .mp3 de public/audio no hi són) ---
    intrigue(t) { tone(55, t, 3.0, 0.09, 'sine', 48); filtered(3.0, t, 'lowpass', 220, 90, 0.1, 1.2); tone(311, t + 0.8, 2.0, 0.018, 'triangle', 294); },
    intrigue2(t) { tone(46, t, 3.0, 0.1, 'sine', 40); filtered(3.0, t, 'bandpass', 160, 70, 0.08, 1.0); tone(233, t + 1.2, 1.6, 0.015, 'triangle', 220); },
    boom(t) { tone(48, t, 1.8, 0.35, 'sine', 30); filtered(1.4, t, 'lowpass', 260, 60, 0.4, 0.01); filtered(0.25, t, 'bandpass', 1800, 600, 0.12, 0.002); },
    wrong(t) { tone(247, t, 1.1, 0.12, 'triangle', 233); filtered(0.5, t, 'lowpass', 600, 150, 0.2, 0.02); },        // so apagat: fora de to
    resonance(t) {                                                                                                     // ressonància profunda que travessa el poble
      bell(196, 9, 0.35, t); bell(392, 8, 0.2, t + 0.05); bell(880, 7, 0.12, t + 0.1);
      tone(49, t, 9, 0.45, 'sine', 44); tone(73.5, t + 0.2, 8.5, 0.25, 'sine', 66); tone(98, t + 0.4, 8, 0.2, 'sine');
      filtered(9, t, 'lowpass', 220, 70, 0.4, 1.5);
    },
  };
  return {
    play(name, vol = 1) {
      if (!(vol > 0.02) || !SOUNDS[name]) return; const c = ensure(); if (!c) return;
      try { if (override && override(name)) return; } catch (e) { /* cau a la síntesi */ }
      try { if (c.state === 'suspended') c.resume(); VOL = Math.min(1, vol); SOUNDS[name](c.currentTime + 0.01); } catch (e) { /* sense so: no és crític */ } VOL = 1;
    },
    available: () => !failed,
    names: () => Object.keys(SOUNDS),     // Fase G: llista dels sons existents (per a les proves i el mapa de so → esdeveniment)
  };
}
