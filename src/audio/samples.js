// =====================================================================
// THE FORGOTTEN VILLAGE — SONS EN FITXER (Fase P): carrega i reprodueix els .mp3 de public/audio amb el motor d'àudio compartit
// =====================================================================
// · Els fitxers es carreguen UNA vegada, quan el motor ja té AudioContext (després del primer clic). Mentrestant, o si un fitxer falla,
//   `play()` retorna false i el director d'àudio fa servir el so sintetitzat de sempre (cap so no desapareix).
// · `play(id)`: efecte d'un sol cop pel canal d'efectes. `loop(id)` / `stop(id)`: música en bucle pel canal de música, amb fade.
//   Si es demana un bucle abans que el fitxer estigui descodificat, comença sol quan estigui llest.
// · Volum: SAMPLE_GAIN (multiplicador per so). Els canals tenen el seu propi control a «So» del menú de pausa.
export const SAMPLE_FILES = {
  portada: 'portada.mp3',              // música de la pantalla inicial
  criptaInterior: 'interior-cripta.mp3', // música de fons a la cripta (bucle)
  porta: 'porta.mp3',                  // obrir una porta de casa o de l'església
  portaCementiri: 'porta-cementiri.mp3', // reixa del cementiri
  portaMausoleu: 'porta-mausoleu.mp3', // porta secreta del mausoleu, després del puzle
  armari1: 'armari-1.mp3',             // primers cops a l'armari del pis de dalt de la casa gran
  armari2: 'armari-2.mp3',             // cops que continuen si no l'obres
  calaix: 'calaix.mp3',                // obrir/tancar calaix
  cofre: 'cofre.mp3',                  // obrir/tancar arca
  clau: 'clau.mp3',                    // recollir una clau
};
// Multiplicador de volum de cada so (1 = tal com ve al fitxer). La música passa pel canal «music» (base 0,32), per això va més amunt.
export const SAMPLE_GAIN = { portada: 3, criptaInterior: 3, porta: 1, portaCementiri: 1, portaMausoleu: 1, armari1: 1, armari2: 1, calaix: 1, cofre: 1, clau: 1 };
export const SAMPLE_BUS = { portada: 'music', criptaInterior: 'music' };

function defaultBase() { try { return (import.meta.env && import.meta.env.BASE_URL) || '/'; } catch (e) { return '/'; } }

export function createSamples(engine, { baseUrl = null, fetchFn = null, files = SAMPLE_FILES } = {}) {
  const base = baseUrl === null ? defaultBase() : baseUrl;
  const buffers = new Map(); const wanted = new Map(); const active = new Map(); let started = false; let loaded = 0; let failed = 0;
  const decode = (ab) => new Promise((res, rej) => { try { const p = engine.ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } });
  const gainOf = (id) => (SAMPLE_GAIN[id] === undefined ? 1 : SAMPLE_GAIN[id]);
  function startWanted(id) {
    const ctx = engine.ctx; const buf = buffers.get(id); const bus = engine.buses[SAMPLE_BUS[id] || 'music'];
    if (!ctx || !buf || !bus || !wanted.has(id) || active.has(id)) return false;
    const fade = wanted.get(id); const t = ctx.currentTime;
    try {
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gainOf(id), t + fade); src.connect(g); g.connect(bus); src.start(t);
      active.set(id, { src, g }); return true;
    } catch (e) { return false; }
  }
  function load() {
    if (started || !engine.ctx) return; started = true;
    const f = fetchFn || (typeof fetch === 'function' ? fetch.bind(globalThis) : null); if (!f) return;
    for (const [id, file] of Object.entries(files)) {
      Promise.resolve().then(() => f(`${base}audio/${file}`)).then((r) => (r && r.ok ? r.arrayBuffer() : Promise.reject(new Error('http')))).then(decode)
        .then((buf) => { buffers.set(id, buf); loaded++; startWanted(id); }).catch(() => { failed++; });
    }
  }
  engine.onReady(() => load());
  return {
    ids: Object.keys(files), has: (id) => buffers.has(id), duration: (id) => (buffers.has(id) ? buffers.get(id).duration || 0 : 0),   get loaded() { return loaded; }, get failed() { return failed; },
    load,
    // Efecte d'un sol cop. false = encara no carregat (el director fa servir el so sintetitzat).
    play(id, { vol = 1, bus = 'sfx', dur = 0 } = {}) {   // dur > 0 (Fase V): talla el so amb un fade-out de 0,4 s als `dur` segons
      const ctx = engine.ctx; const buf = buffers.get(id); const dest = engine.buses[SAMPLE_BUS[id] || bus]; if (!ctx || !buf || !dest) return false;
      try {
        const src = ctx.createBufferSource(); src.buffer = buf; const g = ctx.createGain(); g.gain.value = vol * gainOf(id);
        src.connect(g); g.connect(dest); const t0 = ctx.currentTime + 0.005; src.start(t0);
        if (dur > 0 && dur < buf.duration) { const f = Math.min(0.4, dur / 2); g.gain.setValueAtTime(vol * gainOf(id), t0 + dur - f); g.gain.linearRampToValueAtTime(0.0001, t0 + dur); src.stop(t0 + dur + 0.02); }
        return true;
      } catch (e) { return false; }
    },
    loop(id, { fade = 2 } = {}) { if (!(id in files)) return false; wanted.set(id, fade); startWanted(id); return true; },
    stop(id, fade = 2) {
      wanted.delete(id); const a = active.get(id); if (!a) return false; active.delete(id);
      try { const ctx = engine.ctx; const t = ctx.currentTime; a.g.gain.cancelScheduledValues(t); a.g.gain.setValueAtTime(Math.max(0.0001, a.g.gain.value), t); a.g.gain.linearRampToValueAtTime(0.0001, t + fade); a.src.stop(t + fade + 0.1); } catch (e) { /* no crític */ }
      return true;
    },
    looping: (id) => wanted.has(id),
  };
}
