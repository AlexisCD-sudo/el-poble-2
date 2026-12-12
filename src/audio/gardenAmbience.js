// =====================================================================
// THE FORGOTTEN VILLAGE — GRONXADOR I AMBIENT DEL JARDÍ (Fase T). Lògica pura (l'atzar s'injecta; sense Three.js ni DOM).
// =====================================================================
// · createSwing: màquina d'estats del gronxador. Passa llargues estones QUIET (angle 0 exacte) i, a intervals irregulars, rep un cop: oscil·la
//   amb amplitud decreixent fins que s'atura. A cada canvi de sentit (i en arrencar) emet un «grinyol» sincronitzat amb el moviment; els últims
//   balanceigs, massa petits, no grinyolen. Mai no es mou de manera contínua.
// · createGardenAmbience: temporitzador del so ambient molt discret del jardí (ràfegues de vent suaus, una branca, un soroll llunyà). Molt espaiat:
//   el silenci és el protagonista. Només corre quan el jugador és al jardí.
// El so en si és a cryptSounds.js (creak, wind, branch, distant, rung).
// =====================================================================
import { SWING } from '../world/gardenData.js';

export function createSwing({ rnd = Math.random, def = SWING } = {}) {
  const between = (a, b) => a + rnd() * (b - a);
  let wait = between(def.waitMin * 0.4, def.waitMax * 0.7);   // el primer cop arriba aviat, però no de seguida
  let moving = false; let t = 0; let amp0 = 0; let sign = 1; let k = 0; let nextRev = 0; let dur = 0; let angle = 0;
  const events = [];
  const ampAt = (tt) => amp0 * Math.exp(-tt / def.damping);
  return {
    get angle() { return angle; },
    get moving() { return moving; },
    get wait() { return wait; },
    // dt en segons de joc. Retorna la llista d'esdeveniments { type: 'creak', amp (0..1), dir } d'aquest fotograma (el mateix array; es reutilitza).
    update(dt) {
      events.length = 0;
      if (!(dt > 0)) return events;
      if (!moving) {
        angle = 0; wait -= dt;
        if (wait <= 0) {
          moving = true; t = 0; amp0 = def.maxAngle * (0.5 + 0.5 * rnd()); sign = rnd() < 0.5 ? 1 : -1; k = 0; nextRev = 0;
          dur = -def.damping * Math.log(0.012 / amp0);                               // fins que l'amplitud cau per sota de ≈ 0,7°
        }
        else return events;
      }
      t += dt;
      while (t >= nextRev && nextRev <= dur) {                                       // arrencada (0) i cada extrem de l'oscil·lació (canvi de sentit: P/4, 3P/4…)
        const a = ampAt(nextRev) / def.maxAngle;
        if (a > 0.2) events.push({ type: 'creak', amp: Math.min(1, a), dir: sign * (k % 2 ? -1 : 1) });
        nextRev = k === 0 ? def.period / 4 : nextRev + def.period / 2; k += 1;
      }
      if (t >= dur) { moving = false; angle = 0; wait = between(def.waitMin, def.waitMax); return events; }
      angle = sign * ampAt(t) * Math.sin((2 * Math.PI * t) / def.period);
      return events;
    },
  };
}

export const GARDEN_AMBIENCE = {
  first: [5, 11],                                   // s des que s'entra al jardí fins al primer so
  wind: { gap: [14, 32], vol: 0.55 },               // ràfega suau
  branch: { gap: [38, 90], vol: 0.5 },              // una branca que gemega
  distant: { gap: [70, 160], vol: 0.4 },            // soroll llunyà (ressò d'alguna cosa que cau)
};

export function createGardenAmbience({ rnd = Math.random, cfg = GARDEN_AMBIENCE } = {}) {
  const between = (a, b) => a + rnd() * (b - a);
  const kinds = ['wind', 'branch', 'distant'];
  const timers = {}; let wasIn = false; let cool = 0;
  const arm = (k, first) => { timers[k] = first ? between(cfg.first[0], cfg.first[1]) + (k === 'wind' ? 0 : between(6, 25)) : between(cfg[k].gap[0], cfg[k].gap[1]); };
  kinds.forEach((k) => arm(k, true));
  const events = [];
  return {
    get timers() { return { ...timers }; },
    // Retorna [{ type:'wind'|'branch'|'distant', vol }]. Fora del jardí es congela; en tornar-hi es rearma.
    update(dt, inGarden) {
      events.length = 0;
      if (!inGarden) { wasIn = false; return events; }
      if (!wasIn) { wasIn = true; kinds.forEach((k) => arm(k, true)); }
      if (!(dt > 0)) return events;
      cool -= dt;
      for (const k of kinds) {
        timers[k] -= dt;
        if (timers[k] > 0) continue;
        if (cool > 0) { timers[k] = cool + between(3, 8); continue; }          // mai dos sons junts: com a mínim 7–11 s entre qualsevol parell
        events.push({ type: k, vol: cfg[k].vol }); arm(k, false); cool = between(7, 11);
      }
      return events;
    },
  };
}
