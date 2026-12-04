// =====================================================================
// THE FORGOTTEN VILLAGE — DIRECTOR D'ÀUDIO (Fase G): uneix motor, zones, ambients, passos, interaccions i música
// =====================================================================
// main.js només el crea i li dóna: el context de joc (`game`), accessors de l'estat del jugador i els sons que ja existien (cryptSounds).
// El director NO modifica cap mecànica: observa l'estat (audioTriggers) i reacciona. Tots els mètodes són segurs sense AudioContext.
import { createSynth } from './synth.js';
import { createSfx } from './sfxSounds.js';
import { createAmbience } from './ambience.js';
import { createMusic } from './music.js';
import { createFootsteps } from './footsteps.js';
import { createTriggerWatcher } from './audioTriggers.js';
import { ROOM } from './audioZones.js';

// Nom lògic (audioTriggers) → so. `crypt:` = so que JA existia a cryptSounds (es reutilitza, no es duplica); `sfx:` = so nou de sfxSounds.
export const SOUND_MAP = {
  churchDoorOpen: ['crypt:door'], churchDoorShut: ['sfx:churchDoorShut'],
  houseDoorOpen: ['sfx:houseDoorOpen'], houseDoorClose: ['sfx:houseDoorClose'], houseDoorShut: ['sfx:houseDoorShut'],
  drawerOpen: ['sfx:drawerOpen'], chestOpen: ['sfx:chestOpen'], pickup: ['sfx:pickup'], keyInsert: ['sfx:keyInsert'],
  secretDoor: ['crypt:mechanism'], gateOpen: ['sfx:gateOpen'],
};

// Fase P: nom lògic → fitxer .mp3 (src/audio/samples.js). Si el fitxer encara no és carregat, sona el de SOUND_MAP (síntesi) com abans.
export const SAMPLE_FOR = { churchDoorOpen: 'porta', houseDoorOpen: 'porta', drawerOpen: 'calaix', chestOpen: 'cofre', pickup: 'clau', gateOpen: 'portaCementiri' };

export function createAudioSystem({ engine, game, classifier, cryptSounds, samples = null, secretKeys = [], containerKinds = {}, flags = () => ({}), rnd = Math.random }) {
  const synth = createSynth(engine); const sfx = createSfx(engine, synth, rnd);
  const ambience = createAmbience(engine, synth, rnd); const music = createMusic(engine); const steps = createFootsteps();
  const watcher = createTriggerWatcher(game, { secretKeys, containerKinds }); watcher.rebase();
  let gameStarted = false; let cryptOn = false;
  let info = { zone: 'outdoor', surface: 'dirt' }; let prevFlags = null; let bellsTimer = -1; let log = [];
  const rec = (kind, name) => { log.push({ kind, name }); if (log.length > 64) log.shift(); };
  const playMapped = (name, vol) => {
    if (samples && SAMPLE_FOR[name] && samples.play(SAMPLE_FOR[name], { vol })) { rec('sample', SAMPLE_FOR[name]); return; }
    for (const target of SOUND_MAP[name] || []) {
      const [kind, id] = target.split(':'); rec(kind, id);
      if (kind === 'crypt') cryptSounds.play(id); else sfx.play(id, { vol });
    }
  };
  const readFlags = () => { const f = flags() || {}; return { slabOn: !!f.slabOn, mauSolved: !!f.mauSolved, mauSecret: !!f.mauSecret, bells: !!f.bells, sd: !!f.sd, crypt: !!f.crypt }; };
  if (samples && typeof document !== 'undefined') {   // Fase P: música de la portada; els navegadors exigeixen un gest, així que comença al primer clic o tecla
    const first = () => { document.removeEventListener('pointerdown', first, true); document.removeEventListener('keydown', first, true); if (!gameStarted) { engine.unlock(); samples.loop('portada', { fade: 1.5 }); } };
    document.addEventListener('pointerdown', first, true); document.addEventListener('keydown', first, true);
  }
  const api = {
    engine, sfx, ambience, music, steps, watcher,
    get zone() { return info.zone; }, get surface() { return info.surface; }, get log() { return log; },
    unlock() { return engine.unlock(); },            // dins d'un gest de l'usuari
    onPause() { engine.suspend(); steps.reset(); },
    onResume() { engine.resume(); steps.reset(); if (!gameStarted) { gameStarted = true; if (samples) samples.stop('portada', 1.5); } },   // Fase P: la música de la portada s'acaba quan comença el joc
    // Després de carregar una partida (restore no emet): memoritza l'estat sense fer sonar res ni disparar cues de música.
    rebase() { watcher.rebase(); prevFlags = readFlags(); steps.reset(); music.stop(2); bellsTimer = -1; if (samples) samples.stop('criptaInterior', 0.5); cryptOn = false; },
    // Cada fotograma. `dt` = segons de joc (0 en pausa). `p` = { x, z, feetY, level, walking (el jugador pot caminar: no mode tauler/nota) }.
    update(dt, p) {
      info = classifier.classify(p.x, p.z, p.feetY, p.level);
      engine.setRoom(ROOM[info.zone] || 0); music.update(dt);
      if (!samples || gameStarted) { ambience.setZone(info.zone); ambience.update(dt); }   // Fase Q: a la portada només sona la música (res del poble de fons)
      if (!(dt > 0)) return;
      if (samples) {   // Fase P: música de la cripta (bucle) mentre el jugador és sota terra (cripta, no el mausoleu)
        const inCrypt = p.level < 0 || p.feetY < -0.8;
        if (inCrypt && !cryptOn) { cryptOn = true; samples.loop('criptaInterior', { fade: 3 }); } else if (!inCrypt && cryptOn) { cryptOn = false; samples.stop('criptaInterior', 3); }
      }
      for (const ev of watcher.poll()) playMapped(ev.name, 1);
      for (const s of steps.update(dt, p.x, p.z, p.feetY, p.walking !== false)) { rec('step', info.surface); sfx.step(info.surface, s.vol * (info.zone === 'house' ? 0.9 : 1)); }
      // Música: només a moments concrets (flancs d'estat).
      const f = readFlags();
      if (!prevFlags) prevFlags = f;
      if (f.slabOn && !prevFlags.slabOn && !f.mauSolved) music.play('puzzle');
      if ((!f.slabOn && prevFlags.slabOn) || (f.mauSolved && !prevFlags.mauSolved)) music.stop(5);
      if ((f.mauSecret && !prevFlags.mauSecret) || (f.sd && !prevFlags.sd) || (f.crypt && !prevFlags.crypt)) music.play('discovery');
      if (f.bells && !prevFlags.bells) bellsTimer = 4;                       // les campanes ja ressonen soles: la música entra després
      if (bellsTimer > 0) { bellsTimer -= dt; if (bellsTimer <= 0) music.play('bells'); }
      prevFlags = f;
    },
  };
  return api;
}
