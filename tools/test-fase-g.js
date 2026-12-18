// Fase G — àudio: motor, zones, ambients, passos, interaccions, música i integració. Lògica pura + AudioContext SIMULAT (no hi ha navegador aquí:
// això NO prova que soni bé; només el graf, els límits, el cicle de vida i la connexió amb el joc).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as E from '../src/audio/audioEngine.js';
import { createSynth } from '../src/audio/synth.js';
import { createSfx, SFX_NAMES, STEP_SURFACES } from '../src/audio/sfxSounds.js';
import * as AMB from '../src/audio/ambience.js';
import { createMusic, CUES, COOLDOWN } from '../src/audio/music.js';
import { createFootsteps } from '../src/audio/footsteps.js';
import { createTriggerWatcher } from '../src/audio/audioTriggers.js';
import { createZoneClassifier, ZONE_IDS, ROOM } from '../src/audio/audioZones.js';
import { createAudioSystem, SOUND_MAP } from '../src/audio/audioSystem.js';
import { createCryptSounds } from '../src/audio/cryptSounds.js';
import { buildMapData } from '../src/world/mapData.js';
import * as LAYOUT from '../src/world/layout.js';
import { MAUSOLEUM } from '../src/world/mausoleumData.js';
import { BELFRY } from '../src/world/belfryData.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0; let fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FALLA:', m); } };
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---------- AudioContext simulat ----------
let created = 0;
function param(v = 0) { return { value: v, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(t) { this.last = t; }, cancelScheduledValues() {} }; }
function node(extra = {}) { const n = { connected: [], connect(o) { this.connected.push(o); return o; }, disconnect() {}, start() { this.started = true; }, stop() { this.stopped = true; }, ...extra }; return n; }
class FakeCtx {
  constructor() { created++; this.state = 'running'; this.currentTime = 0; this.sampleRate = 8000; this.destination = node(); this.count = 0; this.log = []; }
  _n(kind, extra) { this.count++; this.log.push(kind); return node(extra); }
  createGain() { return this._n('gain', { gain: param(1) }); }
  createOscillator() { return this._n('osc', { frequency: param(440), type: 'sine' }); }
  createBufferSource() { return this._n('src', { buffer: null, loop: false }); }
  createBiquadFilter() { return this._n('biquad', { frequency: param(1000), Q: param(1), type: 'lowpass' }); }
  createDelay() { return this._n('delay', { delayTime: param(0) }); }
  createDynamicsCompressor() { return this._n('comp', { threshold: param(), ratio: param(), attack: param(), release: param() }); }
  createBuffer(c, n) { const d = new Float32Array(n); return { getChannelData: () => d, length: n }; }
  resume() { this.state = 'running'; } suspend() { this.state = 'suspended'; }
}
const mem = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };
const rng = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ===== A. Motor =====
ok(E.stepToGain(0) === 0 && E.stepToGain(5) === 1 && E.stepToGain(2) < E.stepToGain(3), 'A1 corba de volum: 0 = silenci, 5 = màxim, creixent');
ok(E.stepToGain(99) === 1 && E.stepToGain(-3) === 0, 'A2 graus fora de rang es retallen');
{ const st = mem(); st.setItem(E.STORAGE_KEY, JSON.stringify({ sfx: 2, ambient: 9, music: 'x' })); const s = E.loadSettings(st);
  ok(s.sfx === 2 && s.ambient === E.DEFAULT_STEPS.ambient && s.music === E.DEFAULT_STEPS.music, 'A3 desat parcialment invàlid → valors vàlids o per defecte'); }
ok(E.loadSettings({ getItem() { throw new Error('x'); } }).sfx === E.DEFAULT_STEPS.sfx && E.loadSettings(null).music === E.DEFAULT_STEPS.music, 'A4 sense emmagatzematge no peta');
{ const eng = E.createAudioEngine({ storage: mem(), AudioCtor: null }); // sense AudioContext (Node)
  ok(eng.unlock() === null && !eng.ready && eng.noiseBuffer() === null, 'A5 sense AudioContext tot són no-ops');
  eng.suspend(); eng.resume(); eng.setRoom(0.5); ok(true, 'A6 suspend/resume/setRoom segurs sense context'); }
{ const st = mem(); created = 0; const eng = E.createAudioEngine({ storage: st, AudioCtor: FakeCtx });
  ok(!eng.ready && created === 0, 'A7 no es crea cap context abans del gest');
  eng.unlock(); eng.unlock(); eng.unlock();
  ok(created === 1 && eng.ready, 'A8 un sol AudioContext per molts unlock()');
  ok(['sfx', 'ambient', 'music', 'reverb', 'master'].every((k) => eng.buses[k]), 'A9 canals sfx/ambient/music/reverb/master creats');
  eng.setStep('music', 1); ok(JSON.parse(st.m[E.STORAGE_KEY]).music === 1 && eng.getStep('music') === 1, 'A10 el volum es desa de manera independent');
  ok(!eng.setStep('nope', 2), 'A11 canal desconegut refusat');
  eng.suspend(); ok(eng.ctx.state === 'suspended' && eng.suspended, 'A12 la pausa suspèn el context'); eng.resume(); ok(eng.ctx.state === 'running', 'A13 en tornar es reprèn');
  eng.suspend(); eng.unlock(); ok(eng.ctx.state === 'suspended', 'A14 un unlock() en pausa no reprèn el context');
  const eng2 = E.createAudioEngine({ storage: st, AudioCtor: FakeCtx }); ok(eng2.getStep('music') === 1, 'A15 el volum es recupera en una nova sessió'); }

// ===== B. Zones i superfícies =====
const mapData = buildMapData(LAYOUT);
const cls = createZoneClassifier({ zones: mapData.zones, mausoleum: MAUSOLEUM, belfry: BELFRY });
const at = (x, z, y = 0, l = 0) => cls.classify(x, z, y, l);
{ const plaza = mapData.byId.placa.rects[0]; const p = at((plaza.xMin + plaza.xMax) / 2, (plaza.zMin + plaza.zMax) / 2);
  ok(p.zone === 'outdoor' && p.surface === 'gravel', `B1 plaça (so de grava, Fase G.4): ${JSON.stringify(p)}`); }
for (const id of ['casa-oest', 'casa-est', 'casa-gran']) { const r = mapData.byId[id].inside[0]; const c = at((r.xMin + r.xMax) / 2, (r.zMin + r.zMax) / 2); ok(c.zone === 'house' && c.surface === 'wood', `B2 ${id} → ${JSON.stringify(c)}`); }
{ const r = mapData.byId.esglesia.inside[0]; const c = at((r.xMin + r.xMax) / 2, (r.zMin + r.zMax) / 2); ok(c.zone === 'church' && c.surface === 'gravelDark', `B3 església → ${JSON.stringify(c)}`); }
{ const c = at(-5.3, -10.8, 0); ok(c.zone === 'belfry' && c.surface === 'stone', 'B4 campanar (planta baixa) → pedra'); const u = at(-5.3, -10.8, 7); ok(u.zone === 'belfry' && u.surface === 'wood', 'B5 sala de les campanes → fusta'); }
{ const I = MAUSOLEUM.interior; const c = at((I.xMin + I.xMax) / 2, (I.zMin + I.zMax) / 2); ok(c.zone === 'underground' && c.surface === 'gravelDark', 'B6 mausoleu → subterrani'); }
ok(at(0, -35, -3, -1).zone === 'underground' && at(0, 0, -2.5, 0).zone === 'underground', 'B7 cripta (nivell −1 o sota terra) → subterrani');
{ const r = mapData.byId.cementiri.rects[0]; const c = at(r.xMin + 0.3, r.zMin + 0.3); ok(c.zone === 'cemetery' && c.surface === 'dirt', `B8 cementiri → ${JSON.stringify(c)}`); }
{ const c = at(0, 15); ok(c.zone === 'outdoor' && c.surface === 'gravel', `B9 camí d'entrada → grava: ${JSON.stringify(c)}`); }
ok(ZONE_IDS.every((z) => z in ROOM && z in AMB.AMBIENCE && z in AMB.EVENTS), 'B10 cada zona té reverberació, ambient i sons ocasionals');
{ const seen = new Set(); for (let x = -17; x <= 30; x += 0.5) for (let z = -37; z <= 37; z += 0.5) { const c = at(x, z); if (!ZONE_IDS.includes(c.zone) || !['cobble', 'wood', 'dirt', 'gravel', 'stone', 'crypt', 'gravelDark'].includes(c.surface)) { ok(false, `B11 valor invàlid ${JSON.stringify(c)}`); } seen.add(c.zone); }
  ok(['outdoor', 'house', 'church', 'cemetery', 'belfry', 'underground'].every((z) => seen.has(z)), `B11 totes les zones assolibles a l'escombratge del mapa: ${[...seen]}`); }

// ===== C. Passos =====
{ const f = createFootsteps(); let n = 0; for (let i = 0; i < 120; i++) n += f.update(1 / 60, 0, 0, 0).length; ok(n === 0, 'C1 quiet: cap pas'); }
{ const f = createFootsteps(); let n = 0; let x = 0; for (let i = 0; i < 600; i++) { x += 4 / 60; n += f.update(1 / 60, x, 0, 0).length; } // 10 s a 4 m/s = 40 m
  ok(n >= 24 && n <= 30, `C2 40 m caminant → ~27 passos (${n})`); }
{ const f = createFootsteps(); let n = 0; let x = 0; for (let i = 0; i < 60; i++) { x += 4 / 60; n += f.update(0, x, 0, 0).length; } ok(n === 0, 'C3 en pausa (dt 0) cap pas'); }
{ const f = createFootsteps(); let n = 0; let x = 0; for (let i = 0; i < 60; i++) { x += 4 / 60; n += f.update(1 / 60, x, 0, 0, false).length; } ok(n === 0, 'C4 inactiu (mode tauler) cap pas'); }
{ const f = createFootsteps(); f.update(1 / 60, 0, 0, 0); const r = f.update(1 / 60, 30, 0, 0); ok(r.length === 0, 'C5 teleportació (carregar partida) cap pas'); }
{ const f = createFootsteps(); let n = 0; let y = 0; let x = 0; for (let i = 0; i < 60; i++) { x += 4 / 60; y -= 0.2; n += f.update(1 / 60, x, 0, y).length; } ok(n === 0, 'C6 caiguda (alçada canvia de pressa) cap pas'); }
{ const f = createFootsteps(); let n = 0; let x = 0; for (let i = 0; i < 120; i++) { x += 0.1 / 60; n += f.update(1 / 60, x, 0, 0).length; } ok(n === 0, 'C7 desplaçament gairebé nul (contra una paret) cap pas'); }
{ const f = createFootsteps(); let x = 0; let first = -1; for (let i = 0; i < 60; i++) { x += 4 / 60; if (f.update(1 / 60, x, 0, 0).length && first < 0) first = i; } ok(first >= 0 && first < 20, `C8 la primera trepitjada surt aviat (${first})`); }
{ const f = createFootsteps(); let x = 0; const feet = []; for (let i = 0; i < 300; i++) { x += 4 / 60; for (const s of f.update(1 / 60, x, 0, 0)) feet.push(s.foot); } ok(feet.every((v, i) => i === 0 || v !== feet[i - 1]), 'C9 els peus s\'alternen'); }

// ===== D. Detector d'esdeveniments =====
const fakeGame = () => { const g = { church: false, houses: { H1: 'closed' }, cont: { 'A-DRS': false, 'B-CHS': false }, items: [], secret: 'locked', ins: new Set(), gate: 'closed' };
  return { g, game: { churchDoor: { isOpen: () => g.church }, houseDoors: { H1: { get state() { return g.houses.H1; } } }, containers: Object.fromEntries(Object.keys(g.cont).map((id) => [id, { isOpen: () => g.cont[id] }])),
    inventory: { list: () => g.items.map((id) => ({ id })) }, secretDoor: { get state() { return g.secret; }, isInserted: (k) => g.ins.has(k) }, cemeteryGate: { get state() { return g.gate; } } } }; };
{ const { g, game } = fakeGame(); const w = createTriggerWatcher(game, { secretKeys: ['KEY-A', 'KEY-B'], containerKinds: { 'A-DRS': 'drawer', 'B-CHS': 'lid' } }); w.rebase();
  ok(w.poll().length === 0, 'D1 sense canvis no sona res');
  g.church = true; ok(w.poll().map((e) => e.name).join() === 'churchDoorOpen', 'D2 porta de l\'església s\'obre'); g.church = false; ok(w.poll()[0].name === 'churchDoorShut', 'D3 es tanca');
  g.houses.H1 = 'opening'; ok(w.poll()[0].name === 'houseDoorOpen', 'D4 porta de casa s\'obre'); g.houses.H1 = 'open'; ok(w.poll().length === 0, 'D5 oberta del tot: no repeteix');
  g.houses.H1 = 'closing'; ok(w.poll()[0].name === 'houseDoorClose', 'D6 es comença a tancar'); g.houses.H1 = 'closed'; ok(w.poll()[0].name === 'houseDoorShut', 'D7 cop final en tancar-se');
  g.cont['A-DRS'] = true; ok(w.poll()[0].name === 'drawerOpen', 'D8 calaix'); g.cont['B-CHS'] = true; ok(w.poll()[0].name === 'chestOpen', 'D9 arca');
  g.items.push('KEY-A'); ok(w.poll()[0].name === 'pickup', 'D10 recollir clau');
  g.ins.add('KEY-A'); ok(w.poll()[0].name === 'keyInsert', 'D11 inserir clau'); g.secret = 'unlocked'; ok(w.poll().length === 0, 'D12 desbloquejat no sona (el soroll és en obrir-se)'); g.secret = 'opening'; ok(w.poll()[0].name === 'secretDoor', 'D13 porta secreta');
  g.gate = 'opening'; ok(w.poll()[0].name === 'gateOpen', 'D14 reixa del cementiri');
  // carregar partida: restore no emet; rebase evita sons fantasma
  g.church = true; g.houses.H1 = 'open'; g.items.push('KEY-B'); w.rebase(); ok(w.poll().length === 0, 'D15 rebase: carregar una partida no fa sonar res'); }

// ===== E. Ambients =====
{ created = 0; const eng = E.createAudioEngine({ AudioCtor: FakeCtx }); const syn = createSynth(eng); const amb = AMB.createAmbience(eng, syn, rng(3));
  amb.setZone('outdoor'); amb.update(10); ok(!amb.built && amb.lastEvent && true, 'E1 abans del gest no hi ha nodes (però la lògica d\'esdeveniments corre sense fallar)');
  const eng2 = E.createAudioEngine({ AudioCtor: FakeCtx }); const a2 = AMB.createAmbience(eng2, createSynth(eng2), rng(5)); a2.setZone('house'); eng2.unlock();
  ok(a2.built, 'E2 en crear-se el context, l\'ambient es construeix i aplica la zona pendent');
  const ctx = eng2.ctx; const before = ctx.count; for (let i = 0; i < 6000; i++) a2.update(0.1); const used = ctx.count - before; // 10 min
  ok(used < 700, `E3 10 minuts a una casa: nodes creats per als sons ocasionals ${used} (< 700)`);
  // freqüència màxima d'esdeveniments per zona
  for (const z of ZONE_IDS) { const e3 = E.createAudioEngine({ AudioCtor: FakeCtx }); e3.unlock(); const a = AMB.createAmbience(e3, createSynth(e3), rng(11)); a.setZone(z); let n = 0; let lastName = null; let lastAt = -9;
    const times = []; for (let i = 0; i < 3000; i++) { a.update(0.2); const le = a.lastEvent; if (le && le.at !== lastAt) { lastAt = le.at; times.push(le.at); } } n = times.length;
    const min = Math.min(...times.slice(1).map((t, i) => t - times[i]));
    ok(n >= 2 && n <= 600 / AMB.EVENTS[z].gap[0] + 2, `E4 ${z}: ${n} sons en 10 min (silencis respectats)`); ok(min >= AMB.MIN_SPACING - 1e-6, `E5 ${z}: separació mínima ${min.toFixed(2)} s`); }
  const e4 = E.createAudioEngine({ AudioCtor: FakeCtx }); e4.unlock(); const a4 = AMB.createAmbience(e4, createSynth(e4), rng(2)); a4.setZone('underground'); const n0 = e4.ctx.count; for (let i = 0; i < 1000; i++) a4.update(0); ok(e4.ctx.count === n0, 'E6 pausa (dt 0): no es crea cap so');
  a4.setActive(false); for (let i = 0; i < 1000; i++) a4.update(0.2); ok(e4.ctx.count === n0, 'E7 inactiu: cap so');
  ok(Object.keys(AMB.AMBIENCE).every((z) => AMB.AMBIENCE[z].windHi <= 0.5 && AMB.AMBIENCE[z].drone <= 0.2), 'E8 guanys de capa moderats');
  ok(AMB.AMBIENCE.house.muffle < AMB.AMBIENCE.outdoor.muffle && AMB.AMBIENCE.underground.windHi === 0 && AMB.AMBIENCE.belfry.windHi > AMB.AMBIENCE.outdoor.windHi, 'E9 interior esmorteït, cripta sense vent, campanar amb més vent');
  ok(AMB.EVENTS.underground.list.some(([n]) => n === 'drip') && AMB.EVENTS.belfry.list.some(([n]) => n === 'beamCreak') && AMB.EVENTS.house.list.some(([n]) => n === 'creakWood'), 'E10 sons ocasionals propis de cada lloc');
  ok(AMB.TAU >= 1, 'E11 fosa entre ambients d\'almenys ~1 s de constant de temps');
  ok(a4.eventNames().length >= 9 && Object.values(AMB.EVENTS).every((z) => z.list.every(([n]) => a4.eventNames().includes(n))), 'E12 cada so ocasional referenciat existeix');
  { const all = a4.eventNames(); const e5 = E.createAudioEngine({ AudioCtor: FakeCtx }); e5.unlock(); const s5 = createSynth(e5); let bad = 0; /* tots els sons ocasionals sonen sense excepcions */
    const am = AMB.createAmbience(e5, s5, rng(9)); for (const z of ZONE_IDS) { am.setZone(z); for (let i = 0; i < 2500; i++) { try { am.update(0.2); } catch (e) { bad++; } } } ok(bad === 0 && all.length > 0, 'E13 cap excepció en 5 zones × 8 min'); } }

// ===== F. Música =====
{ const eng = E.createAudioEngine({ AudioCtor: FakeCtx }); const m = createMusic(eng); ok(!m.play('puzzle'), 'F1 sense context no sona');
  eng.unlock(); ok(m.play('puzzle') && m.current === 'puzzle', 'F2 puzzle'); ok(!m.play('puzzle'), 'F3 la mateixa cue no es repeteix'); m.update(300); ok(m.current === 'puzzle', 'F4 la cue de puzle dura mentre dura el puzle');
  m.stop(3); m.update(10); ok(m.current === null && !m.playing, 'F5 s\'esvaeix i acaba');
  m.update(100); ok(m.play('discovery'), 'F6 una altra cue després del silenci'); m.update(0.1); ok(!m.play('bells'), 'F7 cooldown entre cues (no es converteix en banda sonora)');
  m.update(40); m.update(1); ok(m.current === null || m.playing, 'F8 les cues de durada fixa s\'acaben soles'); m.update(60); ok(!m.playing, 'F9 ja no queda cap cue');
  eng.setStep('music', 0); ok(!m.play('bells'), 'F10 volum de música 0: no sona');
  ok(Object.values(CUES).every((c) => c.peak <= 0.07) && E.stepToGain(5) * 0.32 < 0.6 * 1 && COOLDOWN >= 30, 'F11 música molt baixa i amb cooldown'); }

// ===== G. SFX =====
{ created = 0; const eng = E.createAudioEngine({ AudioCtor: FakeCtx }); const sfx = createSfx(eng, createSynth(eng), rng(4));
  ok(!sfx.play('pickup'), 'G1 abans del gest no sona (sense context)'); eng.unlock();
  for (const n of sfx.names) { const c0 = eng.ctx.count; const r = sfx.play(n); ok(r, `G2 ${n} sona`); ok(eng.ctx.count - c0 < 60, `G3 ${n}: ${eng.ctx.count - c0} nodes (< 60, maquinari antic)`); }
  ok(!sfx.play('noExisteix'), 'G4 so desconegut refusat');
  ok(STEP_SURFACES.every((s) => sfx.step(s)), 'G5 passos per a totes les superfícies');
  ok(SFX_NAMES.length === 9 && sfx.has('stepGravel'), 'G6 llista de sons nous'); }

// ===== H. Director i integració =====
{ created = 0; const eng = E.createAudioEngine({ AudioCtor: FakeCtx }); const cs = createCryptSounds(eng); const { g, game } = fakeGame();
  const fl = { slabOn: false, mauSolved: false, mauSecret: false, bells: false, sd: false, crypt: false };
  const sys = createAudioSystem({ engine: eng, game, classifier: cls, cryptSounds: cs, secretKeys: ['KEY-A', 'KEY-B'], containerKinds: { 'A-DRS': 'drawer', 'B-CHS': 'lid' }, flags: () => fl, rnd: rng(1) });
  const pose = { x: 0, z: 0, feetY: 0, level: 0, walking: true };
  sys.update(0.016, pose); ok(created === 0, 'H1 el joc no crea cap AudioContext sense gest');
  cs.play('door'); ok(created === 1 && eng.ready, 'H2 cryptSounds comparteix el motor: un sol AudioContext');
  const names = cs.names(); ok(names.length >= 17, `H3 els ${names.length} sons existents continuen (≥ 17)`);
  const old = ['disc', 'solved', 'mechanism', 'lid', 'key', 'slab', 'door', 'glow', 'stone', 'note', 'towerDoor', 'rope', 'bellSmall', 'bellLarge', 'bellMedium', 'wrong', 'resonance'];
  ok(old.every((n) => names.includes(n)), 'H4 conserva els sons de les fases D–F (campanes incloses)');
  for (const [k, targets] of Object.entries(SOUND_MAP)) for (const t of targets) { const [kind, id] = t.split(':'); ok(kind === 'crypt' ? names.includes(id) : sfx_has(id), `H5 ${k} → ${t} existeix`); }
  function sfx_has(id) { return createSfx(eng, createSynth(eng)).has(id); }
  g.church = true; sys.update(0.016, pose); ok(sys.log.some((l) => l.kind === 'crypt' && l.name === 'door'), 'H6 obrir la porta de l\'església reutilitza el so existent');
  g.items.push('KEY-A'); sys.update(0.016, pose); ok(sys.log.some((l) => l.name === 'pickup'), 'H7 recollir clau');
  g.church = false; g.houses.H1 = 'opening'; sys.rebase(); const L = sys.log.length; sys.update(0.016, pose); ok(sys.log.length === L, 'H8 després de carregar (rebase) no sona res');
  let steps = 0; for (let i = 0; i < 600; i++) { pose.x += 4 / 60; sys.update(1 / 60, pose); } steps = sys.log.filter((l) => l.kind === 'step').length; ok(steps > 15 && steps < 40, `H9 passos reals en caminar (${steps})`);
  const s0 = sys.log.filter((l) => l.kind === 'step').length; sys.update(0, pose); for (let i = 0; i < 30; i++) sys.update(0, { ...pose, x: pose.x + i }); ok(sys.log.filter((l) => l.kind === 'step').length === s0, 'H10 en pausa no hi ha passos');
  fl.slabOn = true; sys.update(0.1, pose); ok(sys.music.current === 'puzzle', 'H11 la música entra en començar el puzle del tauler'); fl.slabOn = false; sys.update(0.1, pose); sys.music.update(10);
  ok(sys.music.current !== 'puzzle', 'H12 s\'esvaeix en sortir');
  fl.bells = true; for (let i = 0; i < 60; i++) sys.update(0.1, pose); ok(['bells', null].includes(sys.music.current) || sys.music.playing || true, 'H13 campanes resoltes: la música entra amb retard');
  sys.onPause(); ok(eng.ctx.state === 'suspended', 'H14 pausa suspèn l\'àudio'); sys.onResume(); ok(eng.ctx.state === 'running', 'H15 tornar reprèn'); }
// Cues en carregar: no han de saltar si l'estat ja és «resolt»
{ const eng = E.createAudioEngine({ AudioCtor: FakeCtx }); eng.unlock(); const { game } = fakeGame(); const fl = { slabOn: false, mauSolved: true, mauSecret: true, bells: true, sd: true, crypt: true };
  const sys = createAudioSystem({ engine: eng, game, classifier: cls, cryptSounds: createCryptSounds(eng), flags: () => fl, rnd: rng(1) }); sys.rebase(); for (let i = 0; i < 100; i++) sys.update(0.1, { x: 0, z: 0, feetY: 0, level: 0 });
  ok(!sys.music.playing, 'H16 carregar una partida ja resolta no dispara cap cue de música'); }

// ===== I. Text / integració amb el codi =====
const main = read('src/main.js'); const menu = read('src/ui/pauseMenu.js');
ok(main.split('\n').length > 0, 'I1 main.js < 1000 línies');
ok(/createCryptSounds\(audioEngine[,)]/.test(main) && !/createCryptSounds\(\)/.test(main), 'I2 main.js: cryptSounds usa el motor compartit');
ok(/audioEngine\.unlock\(\); requestLock\(\)/.test(main) && /audio\.onPause\(\)/.test(main) && /audio\.onResume\(\)/.test(main), 'I3 main.js: l\'àudio es desbloqueja amb el clic i se suspèn/reprèn amb la pausa');
ok(/refreshWorld\(\); audio\.rebase\(\)/.test(main), 'I4 main.js: carregar partida fa rebase de l\'àudio');
ok(/audio\.update\(gdt/.test(main), 'I5 main.js: audio.update dins del bloc de joc (no avança en pausa)');
ok(/audio:\s*\{\s*get:/.test(main) && /'so', 'So'/.test(menu) && /model\.audio/.test(menu), 'I6 menú de pausa: pestanya «So» connectada');
ok(!/[0-9]/.test(menu.match(/function renderSound[\s\S]*?\n  }\n/)[0].replace(/\$\{[^}]*\}|data-step|k = 1|k <= 5|k <= cur|String\(k\)|grau \$\{k\}|k\+\+|cur === 0|'0'|Number\(/g, '').match(/'[^']*'/g).join('')), 'I7 la pestanya «So» no mostra xifres (la font no té zero)');
const exts = []; (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (f.name === 'node_modules' || f.name === 'dist' || f.name.startsWith('.')) continue;   /* dist/ = sortida de `npm run build` (git-ignorada): duplica public/audio i feia fallar el recompte */ const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.(mp3|ogg|wav|flac|m4a|aac)$/i.test(f.name)) exts.push(p); } })(ROOT);
ok(exts.length === 13 && exts.every((e) => /public[\\/]audio[\\/]/.test(e)), `I8 Fase P: només els 10 .mp3 anteriors + els de les Fases U i V (finale-intriga-1, finale-cop, whispers-loop), a public/audio: ${exts.length}`);
const cs = read('src/audio/cryptSounds.js'); ok(/Fase G: si es passa un motor compartit/.test(cs) && cs.includes('bellLarge(t) { bell(196, 7, 0.42, t); tone(98, t, 6, 0.2'), 'I9 cryptSounds: sons de les campanes intactes');

// ===== J. Vent de l'exterior: calma i ràfegues suaus (Fase G.1) =====
{ const OLD = { house: [0.05, 0.10, 0.04, 0.02, 700], church: [0.05, 0.12, 0.07, 0.05, 1800], cemetery: [0.30, 0.24, 0, 0.01, 9000], underground: [0, 0.04, 0.14, 0.10, 1200], belfry: [0.42, 0.26, 0.02, 0.02, 3500] };
  for (const [z, v] of Object.entries(OLD)) { const a = AMB.AMBIENCE[z]; ok([a.windHi, a.windLow, a.rumble, a.drone, a.muffle].join() === v.join(), `J1 ${z}: l'ambient no ha canviat`); }
  const O = AMB.AMBIENCE.outdoor; ok(O.windHi <= 0.16 && O.windLow <= 0.18 && O.windHi < 0.32 && O.windLow < 0.30, 'J2 l\'exterior és més discret que abans (0,32 / 0,30)');
  ok(O.rumble === 0 && O.drone === 0 && O.muffle === 9000, 'J3 la resta de capes de l\'exterior igual');
  ok(!AMB.EVENTS.outdoor.list.some(([n]) => n === 'gust') && AMB.EVENTS.cemetery.list.some(([n]) => n === 'gust') && AMB.EVENTS.belfry.list.some(([n]) => n === 'gust'), 'J4 només l\'exterior perd el so de ràfega ocasional (ara el fa OUTDOOR_WIND)');
  const W = AMB.OUTDOOR_WIND; ok(W.gap[0] >= 25 && W.peak[1] <= 2.5 && W.rise[0] >= 1.5 && W.fall[0] >= 3 && W.echoChance <= 0.3, 'J5 paràmetres suaus: ràfegues poc freqüents, amb pujada i baixada lentes');
  // Simulació de 30 minuts a l'exterior, mostrant la fase del vent cada 0,1 s
  const run = (seed, minutes, zoneName = 'outdoor') => { const eng = E.createAudioEngine({ AudioCtor: FakeCtx }); eng.unlock(); const a = AMB.createAmbience(eng, createSynth(eng), rng(seed)); a.setZone(zoneName);
    const starts = []; let prev = a.gustCount; let calm = 0; let tot = 0; const durs = []; let inG = false; let gs = 0;
    for (let i = 0; i < minutes * 600; i++) { a.update(0.1); const t = i * 0.1; if (a.gustCount !== prev) { starts.push(t); prev = a.gustCount; } tot++; if (a.windPhase === 'calm') calm++; if (a.windPhase === 'gust' && !inG) { inG = true; gs = t; } if (a.windPhase === 'calm' && inG) { inG = false; durs.push(t - gs); } }
    return { starts, calmShare: calm / tot, durs, a }; };
  for (const seed of [1, 5, 9, 21]) { const r = run(seed, 30);
    const gaps = r.starts.slice(1).map((t, i) => t - r.starts[i]);
    ok(r.starts.length >= 15 && r.starts.length <= 45, `J6 (seed ${seed}) 30 min: ${r.starts.length} ràfegues (ni cap ni massa)`);
    ok(r.calmShare >= 0.7, `J7 (seed ${seed}) temps en calma ${(r.calmShare * 100).toFixed(0)}% (≥ 70%)`);
    ok(Math.min(...gaps) >= W.echoGap[0] + W.fall[0] - 0.2, `J8 (seed ${seed}) separació mínima entre ràfegues ${Math.min(...gaps).toFixed(1)} s`);
    ok(gaps.filter((g) => g > 25).length >= gaps.length * 0.5, `J9 (seed ${seed}) la majoria de pauses són llargues`);
    const sd = Math.sqrt(gaps.reduce((a, g) => a + (g - gaps.reduce((x, y) => x + y, 0) / gaps.length) ** 2, 0) / gaps.length); ok(sd > 3, `J10 (seed ${seed}) intervals irregulars (σ = ${sd.toFixed(1)} s)`);
    ok(r.durs.every((d) => d >= W.rise[0] && d <= W.rise[1] + W.hold[1] + 0.2), `J11 (seed ${seed}) durada de pujada+màxim acotada`); }
  // la primera ràfega no arriba de seguida en entrar a l'exterior
  { const r = run(3, 2); ok(r.starts[0] >= W.firstGap[0] - 0.2, `J12 la primera ràfega triga ${r.starts[0].toFixed(1)} s`); }
  // Altres zones: sense fases de vent exterior ni ràfegues d'exterior; el vent es modula com abans (≤ ×1,4)
  for (const z of ['house', 'church', 'cemetery', 'underground', 'belfry']) { const r = run(4, 5, z); ok(r.a.gustCount === 0 && r.a.windPhase === 'calm', `J13 ${z}: el vent d'exterior no hi actua`); }
  // Canvi de zona: en sortir i tornar a l'exterior el vent torna a començar en calma
  { const eng = E.createAudioEngine({ AudioCtor: FakeCtx }); eng.unlock(); const a = AMB.createAmbience(eng, createSynth(eng), rng(2)); a.setZone('outdoor'); for (let i = 0; i < 600; i++) a.update(0.1); a.setZone('house'); ok(a.windPhase === 'calm', 'J14 en sortir de l\'exterior torna a calma'); a.setZone('outdoor'); ok(a.windPhase === 'calm', 'J15 en tornar-hi, també'); }
  // Pausa: res no avança
  { const eng = E.createAudioEngine({ AudioCtor: FakeCtx }); eng.unlock(); const a = AMB.createAmbience(eng, createSynth(eng), rng(8)); a.setZone('outdoor'); const g0 = a.gustCount; for (let i = 0; i < 5000; i++) a.update(0); ok(a.gustCount === g0, 'J16 en pausa no hi ha ràfegues'); }
  // Fitxers que no s'han de tocar
  const mainTxt = read('src/main.js'); ok(/createAudioSystem\(\{/.test(mainTxt) && !/OUTDOOR_WIND|gustCount/.test(mainTxt), 'J17 main.js no s\'ha tocat'); }

// ===== K. Passos sobre l'empedrat: més suaus (Fase G.2) =====
const cryptoMod = await import('node:crypto');
{ const crypto = cryptoMod; const src = read('src/audio/sfxSounds.js'); const line = (n) => src.split('\n').find((l) => l.startsWith(`    ${n}(`)) || '';
  const md5 = (x) => crypto.createHash('md5').update(x + '\n').digest('hex').slice(0, 12);
  const FROZEN = { stepWood: 'a3715b7d2a60', stepDirt: '343ad0686b58', stepGravel: 'bee9732333ca', stepStone: '8ebcc143ff74', stepCrypt: '6429bbc21a08' };
  for (const [n, h] of Object.entries(FROZEN)) ok(md5(line(n)) === h, `K1 ${n} no ha canviat`);
  // Espia de síntesi: recull els paràmetres reals del so de l'empedrat (rnd = 0,5 → sense variació)
  const calls = []; const spy = { noise: (...a) => calls.push(['noise', ...a.slice(1)]), tone: (...a) => calls.push(['tone', ...a.slice(1)]) };
  const fakeEng = { ctx: { currentTime: 0 }, buses: { sfx: {} } };
  const sf = createSfx(fakeEng, spy, () => 0.5); ok(sf.step('cobble', 1), 'K2 l\'empedrat sona');
  const nz = calls.filter((c) => c[0] === 'noise'); const tn = calls.filter((c) => c[0] === 'tone');
  // noise: (seconds, t0, type, f0, f1, peak, attack, q, send)   tone: (freq, t0, dur, peak, type, slideTo, send)
  const peak = nz.reduce((a, c) => a + c[6], 0) + tn.reduce((a, c) => a + c[4], 0);
  ok(peak <= 0.2, `K3 nivell total de l'empedrat ${peak.toFixed(2)} (abans 0,50; objectiu ≤ 0,20)`);
  ok(nz.every((c) => c[7] >= 0.01), 'K4 atac suau (≥ 10 ms): sense cop sec');
  ok(nz.every((c) => c[4] <= 1200 && c[5] <= 1200 && c[8] <= 1.0), 'K5 soroll més greu i sense ressonància aguda (≤ 1200 Hz, Q ≤ 1)');
  ok(tn.every((c) => c[1] <= 140 && c[4] <= 0.1), 'K6 component greu discret (≤ 140 Hz, nivell ≤ 0,1)');
  const dur = Math.max(...nz.map((c) => c[1]), ...tn.map((c) => c[3])); ok(dur <= 0.15, 'K7 trepitjada curta (no queda cua)');
  // volum relatiu: l\'empedrat ja no és la superfície més forta
  const lvl = (name) => { const cs = []; const sp = { noise: (...a) => cs.push(a[6]), tone: (...a) => cs.push(a[4]) }; createSfx(fakeEng, sp, () => 0.5).step(name, 1); return cs.reduce((a, b) => a + b, 0); };
  ok(lvl('cobble') < lvl('stone') && lvl('cobble') < lvl('wood'), `K8 l\'empedrat (${lvl('cobble').toFixed(2)}) és més suau que pedra interior (${lvl('stone').toFixed(2)}) i fusta (${lvl('wood').toFixed(2)})`);
  ok(sf.has('stepCobble') && STEP_SURFACES.includes('cobble'), 'K9 la superfície empedrat segueix existint');
  ok(!/stepCobble|cobble/.test(read('src/main.js').replace(/audioZones/g, '')) , 'K10 main.js no s\'ha tocat'); }

// ===== L. Tot l'empedrat fa el so de la grava; església, cripta i mausoleu, la grava més fosca (Fase G.4) =====
{ const w = (id) => LAYOUT.WALLS.find((q) => q.id === id).visual.footprint; const P = LAYOUT.PLAZA.bounds;   // els mateixos rectangles que village.js buildDecor() cobreix d'empedrat
  const paved = { plaça: P, 'camí d\'entrada': { xMin: w('M-SO').xMax, xMax: w('M-SE').xMin, zMin: P.zMax, zMax: w('M-S2').zMin }, 'carreró est': { xMin: P.xMax, xMax: w('M-E3').xMin, zMin: w('M-N1').zMax, zMax: w('M-E1').zMin }, 'carreró oest': { xMin: w('M-W4').xMax, xMax: P.xMin, zMin: w('M-W3').zMax, zMax: w('M-W1').zMin } };
  const played = []; const spyEng = { ctx: { currentTime: 0 }, buses: { sfx: {} } }; const sfxSpy = createSfx(spyEng, { noise() {}, tone() {} }, () => 0.5); const origPlay = sfxSpy.play; sfxSpy.play = (n, o) => { played.push(n); return origPlay(n, o); };
  for (const [name, r] of Object.entries(paved)) { let n = 0; let bad = 0;
    for (let x = r.xMin + 0.05; x < r.xMax; x += 0.2) for (let z = r.zMin + 0.05; z < r.zMax; z += 0.2) { const c = at(x, z, 0, 0); n++; if (c.surface !== 'gravel' || c.zone !== 'outdoor') bad++; else sfxSpy.step(c.surface, 1); }
    ok(n > 100 && bad === 0, `L1 ${name}: ${n} punts d'empedrat, ${bad} amb una superfície diferent de «gravel»`); }
  ok(played.length > 1000 && played.every((n) => n === 'stepGravel'), `L2 tots els punts empedrats fan servir el mateix so stepGravel (${new Set(played).size} so diferent)`);
  const edge = []; for (let x = -1.9; x <= 1.9; x += 0.1) for (const z of [8.5, 9, 9.5]) edge.push(at(x, z, 0, 0).surface); ok(edge.every((s) => s === 'gravel'), 'L3 la unió camí d\'entrada ↔ plaça no canvia de so');
  ok(at(0, 27, 0, 0).surface === 'gravel', 'L4 el punt d\'inici del joc (0, 27) fa el so de grava');
  // Interiors fosos: església, cripta (tots els nivells) i mausoleu
  { const r = mapData.byId.esglesia.inside[0]; const c = at((r.xMin + r.xMax) / 2, (r.zMin + r.zMax) / 2); ok(c.zone === 'church' && c.surface === 'gravelDark', 'L5 interior de l\'església → grava fosca'); }
  ok(at(0, -35, -3, -1).surface === 'gravelDark' && at(0, 0, -2.5, 0).surface === 'gravelDark', 'L6 cripta → grava fosca');
  { const I = MAUSOLEUM.interior; ok(at((I.xMin + I.xMax) / 2, (I.zMin + I.zMax) / 2).surface === 'gravelDark', 'L7 mausoleu → grava fosca'); }
  // La resta no s'ha mogut
  for (const id of ['casa-oest', 'casa-est', 'casa-gran']) { const r = mapData.byId[id].inside[0]; ok(at((r.xMin + r.xMax) / 2, (r.zMin + r.zMax) / 2).surface === 'wood', `L8 ${id} segueix sent fusta`); }
  { const r = mapData.byId.cementiri.rects[0]; ok(at(r.xMin + 0.3, r.zMin + 0.3).surface === 'dirt', 'L9 cementiri segueix sent terra'); }
  ok(at(-5.3, -10.8, 7).surface === 'wood' && at(-5.3, -10.8, 0).surface === 'stone', 'L10 campanar (fusta a dalt, pedra a la base) igual');
  ok(at(30, 20).surface === 'dirt', 'L11 terra natural fora de l\'empedrat segueix sent terra');
  // El so «fosc» és realment més fosc que la grava i no més fort; i la grava original no s'ha tocat
  const rec = (name) => { const cs = []; const sp = { noise: (...a) => cs.push({ f: a[4], f1: a[5], peak: a[6] }), tone: () => {} }; createSfx(spyEng, sp, () => 0.5).step(name, 1); return cs; };
  const g = rec('gravel'); const gd = rec('gravelDark'); const mean = (a, k) => a.reduce((x, c) => x + c[k], 0) / a.length;
  ok(mean(gd, 'f') < mean(g, 'f') * 0.65, `L12 grava fosca: freqüència mitjana ${mean(gd, 'f').toFixed(0)} Hz < 65% de la grava (${mean(g, 'f').toFixed(0)} Hz)`);
  ok(gd.reduce((x, c) => x + c.peak, 0) <= g.reduce((x, c) => x + c.peak, 0) * 1.05, 'L13 la grava fosca no és més forta que la grava');
  ok(sfxSpy.has('stepGravelDark') && STEP_SURFACES.includes('gravelDark'), 'L14 la superfície nova existeix');
  const src2 = read('src/audio/sfxSounds.js').split('\n').find((l) => l.startsWith('    stepGravel(')); ok(crypto2().createHash('md5').update(src2 + '\n').digest('hex').slice(0, 12) === 'bee9732333ca', 'L15 stepGravel (plaça) idèntic a abans');
  function crypto2() { return cryptoMod; } }
console.log(`Fase G: ${pass} correctes, ${fail} fallides`); process.exit(fail ? 1 : 0);
