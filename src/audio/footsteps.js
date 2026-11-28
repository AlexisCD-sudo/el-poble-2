// =====================================================================
// THE FORGOTTEN VILLAGE — PASSOS (Fase G, lògica pura): quan sona una trepitjada
// =====================================================================
// Els passos es dedueixen del moviment REAL (posició final del fotograma, després de col·lisions), no de les tecles: contra una paret no sonen.
// Una trepitjada per cada `stride` metres recorreguts. No sonen: en pausa (dt = 0), quan el jugador està quiet o gairebé, quan hi ha una
// teleportació (carregar partida, canvi de pose: salt gran de posició), quan l'alçada canvia massa de pressa (caiguda) ni amb `active` fals
// (mode tauler, etc.). La primera trepitjada d'una arrencada surt aviat (mig pas), com en un pas real.
export const FOOTSTEP_DEFAULTS = { stride: 1.5, minSpeed: 0.6, maxSpeed: 9, teleport: 2.5, maxVerticalSpeed: 3.5, refSpeed: 4 };

export function createFootsteps(opts = {}) {
  const C = { ...FOOTSTEP_DEFAULTS, ...opts };
  let lx = NaN; let lz = NaN; let ly = NaN; let acc = 0; let moving = false; let foot = 0;
  const reset = () => { lx = NaN; lz = NaN; ly = NaN; acc = 0; moving = false; };
  return {
    reset,
    // Retorna una llista (normalment buida) de trepitjades: { foot: 0|1, vol: 0..1 }.
    update(dt, x, z, feetY, active = true) {
      if (!(dt > 0) || !active) { lx = x; lz = z; ly = feetY; moving = false; return []; }
      if (Number.isNaN(lx)) { lx = x; lz = z; ly = feetY; return []; }
      const d = Math.hypot(x - lx, z - lz); const v = Math.abs(feetY - ly) / dt; lx = x; lz = z; ly = feetY;
      if (d > C.teleport) { acc = 0; moving = false; return []; }
      const speed = d / dt;
      if (speed < C.minSpeed || speed > C.maxSpeed || v > C.maxVerticalSpeed) { moving = false; return []; }
      if (!moving) { moving = true; acc = C.stride * 0.5; }
      acc += d; const out = [];
      while (acc >= C.stride && out.length < 2) { acc -= C.stride; foot ^= 1; out.push({ foot, vol: Math.max(0.35, Math.min(1, speed / C.refSpeed)) }); }
      if (acc >= C.stride) acc = 0;
      return out;
    },
  };
}
