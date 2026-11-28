// =====================================================================
// THE FORGOTTEN VILLAGE — MOTOR D'ÀUDIO COMPARTIT (Fase G): un sol AudioContext per a tot el joc, sense fitxers ni dependències
// =====================================================================
// Graf:   efectes ─┐
//         ambient ─┼─► master ─► compressor ─► sortida        (+ un «retard amb realimentació» barat que fa de reverberació de sala)
//         música ──┘
// · L'AudioContext es crea NOMÉS dins d'un gest de l'usuari (`unlock()`: clic de començar, tecla...). Abans, tot són no-ops (política dels navegadors).
// · Tres volums independents (efectes, ambient, música) en 6 graus (0-5), desats a part de la partida (clau pròpia a localStorage).
// · Sense AudioContext (Node, navegador antic) tot continua sent segur: les funcions no fan res.
// =====================================================================
export const CHANNELS = ['sfx', 'ambient', 'music'];
export const MAX_STEP = 5;
export const DEFAULT_STEPS = { sfx: 4, ambient: 4, music: 3 };
export const STORAGE_KEY = 'fv-audio-v1';
// Calibratge: guany base de cada canal a graus màxim. L'ambient i la música queden per sota dels efectes: la música mai no domina.
const BASE_GAIN = { sfx: 0.9, ambient: 0.6, music: 0.32 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Grau (0-5) → guany lineal. Corba suau (més resolució als volums baixos); el grau 0 és silenci real.
export function stepToGain(step) { const s = clamp(Math.round(step), 0, MAX_STEP); return s === 0 ? 0 : Math.pow(s / MAX_STEP, 1.7); }

export function loadSettings(storage) {
  const out = { ...DEFAULT_STEPS };
  try {
    const raw = storage && storage.getItem(STORAGE_KEY); if (!raw) return out;
    const o = JSON.parse(raw);
    for (const c of CHANNELS) if (o && Number.isInteger(o[c]) && o[c] >= 0 && o[c] <= MAX_STEP) out[c] = o[c];
  } catch (e) { /* desat absent o malmès: valors per defecte */ }
  return out;
}
export function saveSettings(storage, steps) { try { if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(steps)); return true; } catch (e) { return false; } }

export function createAudioEngine({ storage = null, AudioCtor = null } = {}) {
  const steps = loadSettings(storage);
  let ctx = null; let failed = false; let suspendedByGame = false;
  const buses = {}; const readyCbs = []; let noiseBuf = null; let roomWet = null; let roomLevel = 0;
  const api = {
    steps: () => ({ ...steps }),
    getStep: (c) => steps[c],
    get ctx() { return ctx; },
    get ready() { return !!ctx; },
    get available() { return !failed; },
    buses,
    now: () => (ctx ? ctx.currentTime : 0),
    // Crea el context (només des d'un gest de l'usuari). Retorna el context o null.
    unlock() {
      if (!ctx && !failed) {
        const AC = AudioCtor || (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext));
        if (!AC) { failed = true; return null; }
        try {
          ctx = new AC();
          const master = ctx.createGain(); master.gain.value = 1;
          const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.25;
          master.connect(comp); comp.connect(ctx.destination);
          for (const c of CHANNELS) { const g = ctx.createGain(); g.gain.value = BASE_GAIN[c] * stepToGain(steps[c]); g.connect(master); buses[c] = g; }
          // Reverberació de sala barata: dos retards amb realimentació filtrada. Cada font hi envia el seu «send»; `setRoom` regula el retorn.
          const send = ctx.createGain(); send.gain.value = 1; buses.reverb = send;
          roomWet = ctx.createGain(); roomWet.gain.value = 0; roomWet.connect(master);
          for (const [t, fb] of [[0.083, 0.5], [0.137, 0.45]]) {
            const d = ctx.createDelay(1); d.delayTime.value = t; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700;
            const f = ctx.createGain(); f.gain.value = fb; send.connect(d); d.connect(lp); lp.connect(f); f.connect(d); lp.connect(roomWet);
          }
          master.gain.value = suspendedByGame ? 0 : 1; buses.master = master;
        } catch (e) { failed = true; ctx = null; return null; }
        for (const f of readyCbs.splice(0)) { try { f(ctx); } catch (e) { /* no crític */ } }
      }
      try { if (ctx && ctx.state === 'suspended' && !suspendedByGame) ctx.resume(); } catch (e) { /* no crític */ }
      return ctx;
    },
    onReady(f) { if (ctx) f(ctx); else readyCbs.push(f); },
    // Pausa: el context se suspèn (cap font no sona ni consumeix CPU); en tornar, es reprèn.
    suspend() { suspendedByGame = true; try { if (ctx && ctx.state === 'running') ctx.suspend(); } catch (e) { /* no crític */ } },
    resume() { suspendedByGame = false; try { if (ctx && ctx.state === 'suspended') ctx.resume(); } catch (e) { /* no crític */ } },
    get suspended() { return suspendedByGame; },
    setStep(c, s) {
      if (!CHANNELS.includes(c)) return false; steps[c] = clamp(Math.round(s), 0, MAX_STEP); saveSettings(storage, steps);
      if (buses[c]) buses[c].gain.setTargetAtTime(BASE_GAIN[c] * stepToGain(steps[c]), ctx.currentTime, 0.05);
      return true;
    },
    // Quantitat de reverberació de la sala (0 = exterior sec, ~0,7 = cripta). Canvi progressiu.
    setRoom(level) { roomLevel = clamp(level, 0, 1); if (roomWet && ctx) roomWet.gain.setTargetAtTime(roomLevel * 0.55, ctx.currentTime, 0.8); },
    get room() { return roomLevel; },
    // Soroll blanc compartit (2 s, generat una sola vegada). Cada font en crea una font de buffer pròpia (barata) amb un desplaçament aleatori.
    noiseBuffer() {
      if (!ctx) return null;
      if (!noiseBuf) { const n = Math.floor(ctx.sampleRate * 2); noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate); const d = noiseBuf.getChannelData(0); let s = 12345; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; } }
      return noiseBuf;
    },
  };
  return api;
}
