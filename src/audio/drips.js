// =====================================================================
// THE FORGOTTEN VILLAGE — GOTERA DE LES CLAVEGUERES (Fase S)
// =====================================================================
// De tant en tant (cada 11–26 s) cau una gota d'aigua mentre el jugador és a les clavegueres. Només és el temporitzador: el so és `drip` de cryptSounds.js.
// Fora de les clavegueres el temporitzador es congela (i en tornar-hi la primera gota triga 4–9 s). Lògica pura, provable a Node (l'atzar s'injecta).
export const DRIP_TIMING = { firstMin: 4, firstMax: 9, gapMin: 11, gapMax: 26 };
export const SEWER_DRIP_Y = -4.2;   // els peus per sota d'aquesta alçada = clavegueres (el terra de la cripta és a −3,2; el de les clavegueres, a −5)

export function createDrips({ rnd = Math.random, timing = DRIP_TIMING } = {}) {
  const between = (a, b) => a + rnd() * (b - a);
  let timer = between(timing.firstMin, timing.firstMax); let wasIn = false;
  return {
    get timer() { return timer; },
    // dt = segons de joc; `inSewer` = el jugador és a les clavegueres. Retorna true quan ha de sonar una gota.
    update(dt, inSewer) {
      if (!inSewer) { wasIn = false; return false; }
      if (!wasIn) { wasIn = true; timer = between(timing.firstMin, timing.firstMax); }
      if (!(dt > 0)) return false;
      timer -= dt; if (timer > 0) return false;
      timer = between(timing.gapMin, timing.gapMax); return true;
    },
  };
}
