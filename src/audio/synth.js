// =====================================================================
// THE FORGOTTEN VILLAGE — PRIMITIVES DE SÍNTESI (Fase G): soroll filtrat, tons i envolupants, sobre el motor compartit
// =====================================================================
// Cada funció crea nodes d'un sol ús que s'aturen sols (cap font queda penjada). `dest` = node de destí (un canal del motor).
// `send` (opcional) = nivell d'enviament a la reverberació de sala.
export function createSynth(engine) {
  const env = (g, t0, attack, hold, release, peak) => {
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
    g.gain.setValueAtTime(Math.max(0.0002, peak), t0 + attack + hold); g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + hold + release);
  };
  const out = (ctx, node, dest, send) => { node.connect(dest); if (send > 0 && engine.buses.reverb) { const s = ctx.createGain(); s.gain.value = send; node.connect(s); s.connect(engine.buses.reverb); } };
  return {
    env,
    tone(dest, freq, t0, dur, peak, type = 'sine', slideTo = null, send = 0) {
      const ctx = engine.ctx; if (!ctx) return;
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      env(g, t0, Math.min(0.01, dur * 0.2), dur * 0.3, dur * 0.7, peak); o.connect(g); out(ctx, g, dest, send); o.start(t0); o.stop(t0 + dur + 0.05);
    },
    // Soroll filtrat (biquad) amb el filtre lliscant de f0 a f1.
    noise(dest, seconds, t0, type, f0, f1, peak, attack = 0.02, q = 0.8, send = 0) {
      const ctx = engine.ctx; const buf = engine.noiseBuffer(); if (!ctx || !buf) return;
      const src = ctx.createBufferSource(); src.buffer = buf; const f = ctx.createBiquadFilter(); const g = ctx.createGain();
      f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); f.frequency.linearRampToValueAtTime(f1, t0 + seconds);
      env(g, t0, Math.min(attack, seconds * 0.5), Math.max(0, seconds * 0.4 - attack), seconds * 0.6, peak);
      src.loop = true; src.connect(f); f.connect(g); out(ctx, g, dest, send); src.start(t0, Math.random() * 1.9); src.stop(t0 + seconds + 0.02);   // en bucle: el buffer dura 2 s i el so pot durar-ne més
    },
  };
}
