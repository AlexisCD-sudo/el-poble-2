// Fase V: xiuxiueig llunyà de tant en tant a les clavegueres (lògica pura: decideix QUAN; el fitxer es reprodueix des de main.js).
// update(dt, active) → null | { vol, dur }. Només compta el temps mentre `active`; entre una vegada i la següent passen minGap..maxGap s.
export const WHISPER = { file: 'whispers-loop.mp3', first: [14, 28], gap: [38, 85], vol: [0.28, 0.5], dur: [6, 11] };
export function createWhispers({ rnd = Math.random, cfg = WHISPER } = {}) {
  const between = ([a, b]) => a + (b - a) * rnd();
  let wait = between(cfg.first);
  return {
    update(dt, active) {
      if (!active) return null;
      wait -= dt; if (wait > 0) return null;
      wait = between(cfg.gap); return { vol: between(cfg.vol), dur: between(cfg.dur) };
    },
    get wait() { return wait; },
    reset() { wait = between(cfg.first); },
  };
}
