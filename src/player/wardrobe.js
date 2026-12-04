// =====================================================================
// THE FORGOTTEN VILLAGE — L'ARMARI DEL SUSTO (Fase P): armari gran del pis de dalt de la casa gran (casa C, mobles C-U-WARD)
// =====================================================================
// SEQÜÈNCIA (Fase P4; sense bruixa ni ensurt):
//  1) Cops: mentre el jugador és dins la casa C (qualsevol planta) piquen a l'armari sense parar (armari1 un cop i després armari2 en bucle). Callen en obrir-lo.
//  2) E davant l'armari (pis de dalt): les dues portes giren lentament (1,4 s) sobre les frontisses.  → 'opening'
//  3) Interior negre amb una espelma SOLA encesa a terra de l'armari, llum molt fluixa (~5 s).        → 'candle'
//  4) L'espelma s'apaga; un moment de foscor total (1,2 s).                                           → 'dark'
//  5) Les portes es tanquen de cop (0,15 s) amb un cop fort («puum!»); queda tancat.                  → 'slam' → 'done'
// Només un cop per sessió. L'estat NO es desa; en carregar una partida es cancel·la i no es repeteix en aquesta sessió.
// Cap pas depèn d'un recurs: si falta un so, cau a la síntesi o calla; el temporitzador avança igualment. La part visual és `ui` ({ setCandle(k) }),
// que a main.js és village.wardrobe; les portes les mou main.js amb `progress`.
// Lògica pura i provable: la capa visual (`ui`), els sons (`samples`, `sfx`) i l'atzar (`rnd`) s'injecten.
import { DOOR_INTERACTION } from './interactions.js';

// Davant de l'armari (cara nord, z = 14,0; el moble ocupa x 4,4–5,32, z 14,0–14,6: layout.js, C-U-WARD).
export const WARDROBE = { id: 'C-U-WARD', x: 4.86, z: 13.9, range: 1.7, facing: 0.35, level: 1, baseY: 2.75 };
export const HOUSE_C_INTERIOR = { xMin: 2.4, xMax: 6.6, zMin: 9.4, zMax: 14.6 };
export const KNOCK_LEN = { armari1: 1.56, armari2: 2.232 };   // durada dels fitxers (s)
export const TIMING = { openSeconds: 1.4, candleSeconds: 5, darkSeconds: 1.2, slamSeconds: 0.15, firstKnockDelay: 0.6, gapMin: 0.5, gapMax: 1.4, downstairsVol: 0.55 };

const safe = (f) => { try { return f(); } catch (e) { return undefined; } };   // un recurs que falla mai no ha de bloquejar la seqüència

export function createWardrobe({ def = WARDROBE, interior = HOUSE_C_INTERIOR, samples = null, sfx = null, ui = null, rnd = Math.random, timing = TIMING } = {}) {
  const view = ui || { setCandle() {} };
  let state = 'idle'; let t = 0; let clock = 0; let knocked = false; let timer = timing.firstKnockDelay;   // idle | opening | candle | dark | slam | done
  const coneCos = Math.cos((DOOR_INTERACTION.coneDeg / 2) * Math.PI / 180);
  const playKnock = (id, vol) => { if (safe(() => samples && samples.play(id, { vol }))) return true; return !!safe(() => sfx && sfx.play('knock')); };   // reserva sintetitzada si el fitxer no és carregat
  const slamSound = () => { const a = safe(() => sfx && sfx.play('slam')); const b = safe(() => samples && samples.play('armari1', { vol: 1 })); return !!(a || b); };   // «puum!»: cop sintetitzat greu + el so de l'armari
  const flicker = () => 0.9 + 0.1 * Math.sin(clock * 23) * Math.sin(clock * 7.3) + 0.05 * Math.sin(clock * 41);
  const enter = (st) => { state = st; t = 0; };
  const api = {
    get state() { return state; },
    get knocked() { return knocked; },
    // 0 (tancat) → 1 (obert): obertura progressiva i tancament sobtat. Ho llegeix main.js per girar les portes (village.wardrobe.setOpen).
    get progress() { return state === 'opening' ? Math.min(1, t / timing.openSeconds) : (state === 'candle' || state === 'dark') ? 1 : state === 'slam' ? Math.max(0, 1 - t / timing.slamSeconds) : 0; },
    target: {
      id: `WARDROBE-${def.id}`, x: def.x, z: def.z, range: def.range, facing: def.facing, priority: 0.3,
      spatial: { maxDistance: def.range, coneCos, level: def.level, baseY: def.baseY, maxDy: DOOR_INTERACTION.maxDy },
      enabled: () => state === 'idle',
      prompt: () => 'E - obrir l\'armari',
      use() { api.open(); return { action: 'wardrobe' }; },
    },
    open() { if (state !== 'idle') return false; enter('opening'); return true; },
    // Cancel·la un susto en curs (carregar partida): tot s'amaga, l'armari queda tancat i no es repeteix en aquesta sessió.
    abort() { if (state !== 'idle' && state !== 'done') { safe(() => view.setCandle(0)); enter('done'); } },
    // dt = segons de joc. p = { x, z, level }.
    update(dt, p) {
      if (!(dt > 0)) return;
      clock += dt;
      if (state === 'idle') {
        const inside = p.x >= interior.xMin && p.x <= interior.xMax && p.z >= interior.zMin && p.z <= interior.zMax && (p.level === 0 || p.level === def.level);
        if (!inside) return;   // fora de la casa no piquen (el temporitzador es congela)
        timer -= dt;
        if (timer <= 0) { const id = knocked ? 'armari2' : 'armari1'; playKnock(id, p.level === def.level ? 1 : timing.downstairsVol); knocked = true; timer = KNOCK_LEN[id] + timing.gapMin + rnd() * (timing.gapMax - timing.gapMin); }
        return;
      }
      if (state === 'done') return;
      t += dt;
      if (state === 'opening') { if (t >= timing.openSeconds) { enter('candle'); safe(() => view.setCandle(flicker())); } }
      else if (state === 'candle') { if (t >= timing.candleSeconds) { enter('dark'); safe(() => view.setCandle(0)); } else safe(() => view.setCandle(Math.min(1, t / 0.4) * flicker())); }   // s'encén amb un petit fade-in
      else if (state === 'dark') { if (t >= timing.darkSeconds) { enter('slam'); slamSound(); } }   // el cop fort sona en el moment que les portes es tanquen
      else if (state === 'slam') { if (t >= timing.slamSeconds) enter('done'); }
    },
  };
  return api;
}
