// =====================================================================
// THE FORGOTTEN VILLAGE — EL PUZLE DEL JARDÍ: «EL PANY DEL JARDINER» (Fase U). Lògica pura (sense Three.js ni DOM).
// =====================================================================
// Cadena (tot amb E, de dalt a baix):
//   1. PAPER a la caixa podrida: «La galleda va al pou, i la clau torna on l'aigua no arriba. El pany és sota l'ull del rasclet.»
//   2. GALLEDA de fusta al costat del pou → es recull.
//   3. POU: lligar la galleda a la corda (el bastiment té la corda tallada) → baixar-la: s'enfonsa a la foscor, un plof, i torna a pujar amb una CLAU de ferro.
//   4. PEDRA SOLTA del mur nord, just on assenyala el rasclet: amb la clau, el pany cedeix i un tros de mur BAIXA cap a terra (so de la porta secreta).
//   5. CAMBRA DEL JARDINER (zona nova, darrere el mur): una taula amb el seu DIARI.
// Estat que es desa (camp opcional `garden` dins `state.sewer`; res = partida sense progrés): { bucket: 'ground'|'carried'|'tied', fished, key, door }.
// Les animacions (galleda, porta) són transitòries: en carregar una partida el que ja era fet es veu fet. Bloquegen el desat mentre duren (`busy`).
// =====================================================================
import { DOOR_INTERACTION } from './interactions.js';
import { createChamberPuzzle, validateChamberState } from './chamberPuzzle.js';   // Fase V: segon puzle (dins la cambra)
import { CHAMBER, PUZZLE, PUZZLE_TEXT, WELL, EASTER_EGG } from '../world/gardenData.js';

export const BUCKET_STATES = ['ground', 'carried', 'tied'];
export const defaultState = () => ({ bucket: 'ground', fished: false, key: false, door: false });

// Validació d'una partida desada. `finale` = el senyalador de la seqüència final (al jardí només s'hi arriba després).
export function validateGardenState(g, finale) {
  const errs = []; const bad = (m) => errs.push(m);
  if (g === null || typeof g !== 'object' || Array.isArray(g)) return ['jardí invàlid'];
  if (!BUCKET_STATES.includes(g.bucket)) bad('galleda invàlida');
  for (const k of ['fished', 'key', 'door']) if (typeof g[k] !== 'boolean') bad(`${k} invàlid`);
  if (errs.length) return errs;
  if (finale !== true) bad('progrés al jardí sense haver acabat la seqüència final');
  if (g.fished && g.bucket !== 'tied') bad('galleda pescada però no lligada a la corda');
  if (g.key && !g.fished) bad('clau agafada sense haver pescat');
  if (g.door && !g.key) bad('porta del jardiner oberta sense la clau');
  if (g.cham !== undefined) for (const m of validateChamberState(g.cham, g.door)) bad(m);   // Fase V: camp opcional de la cambra
  return errs;
}

// deps: { sfx (audio.sfx: play(name,{vol})), sounds (cryptSounds: play(name,vol)), colliders (array del joc: s'hi busca 'GAR-DOOR'), timing }
export function createGardenPuzzle({ sfx = null, sounds = null, colliders = [], timing = PUZZLE.timing, coneDeg = DOOR_INTERACTION.coneDeg } = {}) {
  let st = defaultState(); let well = null; let doorT = 0; let doorAnim = false; const msg = { text: '', ttl: 0 };
  const say = (t, ttl = 5) => { msg.text = t; msg.ttl = ttl; };
  const snd = (n, v = 1) => { try { if (sounds) sounds.play(n, v); } catch (e) { /* sense so */ } };
  const pick = (n) => { try { if (sfx) sfx.play(n, { vol: 0.9 }); } catch (e) { /* sense so */ } };
  const plug = () => colliders.find((c) => c.id === 'GAR-DOOR');
  const syncPlug = () => { const p = plug(); if (p) p.enabled = !st.door; };
  const coneCos = Math.cos((coneDeg / 2) * Math.PI / 180);
  const sp = (maxDistance) => ({ maxDistance, nearFree: 1.1, coneCos, level: 0, baseY: 0, maxDy: DOOR_INTERACTION.maxDy });
  const T = timing; const wellTotal = T.down + T.hold + T.up;

  // alçada de la galleda (m) segons el temps d'animació; null = no es veu penjant (a terra o a les mans)
  const bucketY = () => {
    if (st.bucket !== 'tied') return null;
    if (!well) return PUZZLE.bucketRestY;
    const t = well.t; const rest = PUZZLE.bucketRestY; const low = PUZZLE.bucketLowY; const e = (k) => k * k * (3 - 2 * k);
    if (t < T.down) return rest + (low - rest) * e(t / T.down);
    if (t < T.down + T.hold) return low;
    return low + (rest - low) * e(Math.min(1, (t - T.down - T.hold) / T.up));
  };

  const cham = createChamberPuzzle({ say, snd, pick, access: () => st.door && !doorAnim, colliders, coneDeg });
  const targets = [];
  const add = (t) => targets.push({ priority: 0.25, ...t });
  // 1. paper de la caixa
  add({ id: 'GAR-NOTE', x: PUZZLE.note.x, z: PUZZLE.note.z, range: 1.9, facing: 0.35, spatial: sp(1.9), prompt: () => 'E - llegir el paper', use() { say(PUZZLE_TEXT.note, 9); return null; } });
  // 2. galleda
  add({ id: 'GAR-BUCKET', x: PUZZLE.bucket.x, z: PUZZLE.bucket.z, range: 1.8, facing: 0.35, spatial: sp(1.8), enabled: () => st.bucket === 'ground', prompt: () => 'E - recollir la galleda',
    use() { st.bucket = 'carried'; pick('pickup'); say(PUZZLE_TEXT.bucket); return { action: 'bucket' }; } });
  // 3. pou (el seu text i acció depenen de l'estat)
  const wellEnabled = () => !well && !doorAnim;
  add({ id: 'GAR-WELL', x: WELL.x, z: WELL.z, range: 2.7, facing: 0.35, priority: 0.1, spatial: sp(2.7), enabled: wellEnabled,
    prompt: () => (st.bucket === 'carried' ? 'E - lligar la galleda a la corda' : st.bucket === 'tied' ? (st.fished ? (st.key ? 'E - baixar la galleda un altre cop' : 'E - agafar la clau') : 'E - baixar la galleda') : 'E - examinar el pou'),
    use() {
      if (st.bucket === 'ground') { say(PUZZLE_TEXT.wellEmpty, 6); return null; }
      if (st.bucket === 'carried') { st.bucket = 'tied'; snd('rope', 0.9); say(PUZZLE_TEXT.tie); return { action: 'tie' }; }
      if (st.fished && !st.key) { st.key = true; pick('pickup'); say(PUZZLE_TEXT.key, 7); return { action: 'key' }; }
      well = { t: 0, rope1: false, drip: false, rope2: false }; say(st.key ? PUZZLE_TEXT.lowerAgain : PUZZLE_TEXT.lower, 4); snd('ropeSlide', 1); return { action: 'lower' };
    } });
  // 4. pedra solta (mur nord): examina, o obre amb la clau
  add({ id: 'GAR-STONE', x: PUZZLE.stone.x, z: PUZZLE.stone.z, range: 1.8, facing: 0.35, spatial: sp(1.8), enabled: () => !st.door && !doorAnim,
    prompt: () => (st.key ? 'E - provar la clau al pany' : 'E - examinar la pedra solta'),
    use() {
      if (!st.key) { say(PUZZLE_TEXT.stone, 7); return null; }
      st.door = true; doorAnim = true; doorT = 0; snd('stone', 1); say(PUZZLE_TEXT.open, 7); return { action: 'door' };
    } });
  // 5. diari de la cambra
  add({ id: 'GAR-DIARY', x: CHAMBER.diary.x, z: CHAMBER.diary.z, range: 1.8, facing: 0.35, spatial: sp(1.8), enabled: () => st.door && !doorAnim && cham.opened && !cham.uiOpen, prompt: () => 'E - llegir el diari', use() { say(PUZZLE_TEXT.diary, 20); return null; } });
  targets.push(...cham.targets);
  // Fase Y: easter egg del bosc (l'ou d'estruç, lluny del camí); no té estat ni es desa
  add({ id: EASTER_EGG.id, x: EASTER_EGG.x, z: EASTER_EGG.z, range: EASTER_EGG.range, facing: 0.35, spatial: sp(EASTER_EGG.range), prompt: () => EASTER_EGG.prompt, use() { say(EASTER_EGG.text, 8); return null; } });

  const api = {
    targets, cham,
    get state() { return { ...st }; },
    get busy() { return !!well || doorAnim || cham.busy; },
    get message() { return msg.ttl > 0 ? msg.text : ''; },
    get dirty() { return st.bucket !== 'ground' || st.fished || st.key || st.door || cham.dirty; },
    // dades per dibuixar: la galleda a terra, la galleda penjant (alçada), la clau a dins, el tros de mur (0 = tancat … 1 = enfonsat)
    view() { return { bucketOnGround: st.bucket === 'ground', bucketY: bucketY(), keyInBucket: st.fished && !st.key && st.bucket === 'tied' && !well, door: st.door ? (doorAnim ? Math.min(1, doorT / CHAMBER.door.openSeconds) : 1) : 0, cham: cham.view() }; },
    update(dt) {
      if (!(dt > 0)) return; if (msg.ttl > 0) msg.ttl -= dt; cham.update(dt);
      if (well) {
        well.t += dt;
        if (!well.rope2 && well.t >= T.down + T.hold) { well.rope2 = true; snd('ropeSlide', 1); }
        if (!well.drip && well.t >= T.down) { well.drip = true; snd('splash', 1); }
        if (well.t >= wellTotal) { well = null; if (!st.fished) { st.fished = true; say(PUZZLE_TEXT.fished, 7); } }
      }
      if (doorAnim) { doorT += dt; if (doorT >= CHAMBER.door.openSeconds) { doorAnim = false; doorT = CHAMBER.door.openSeconds; syncPlug(); } }
    },
    snapshot: () => ({ ...st, ...(cham.dirty ? { cham: cham.snapshot() } : {}) }),
    // null = sense progrés. Després de carregar es veu tot fet (sense animacions).
    restore(g) {
      st = g ? { bucket: g.bucket, fished: !!g.fished, key: !!g.key, door: !!g.door } : defaultState(); well = null; doorAnim = false; doorT = st.door ? CHAMBER.door.openSeconds : 0; msg.ttl = 0; cham.restore(g && g.cham ? g.cham : null); syncPlug();
    },
    syncPlug,
    reset() { api.restore(null); },
  };
  return api;
}
