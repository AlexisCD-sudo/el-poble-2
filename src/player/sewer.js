// =====================================================================
// THE FORGOTTEN VILLAGE — LES CLAVEGUERES (Fase R, lògica pura, sense Three.js ni DOM)
// =====================================================================
// Què fa aquest mòdul:
//   1. COL·LISIONS. Modifica la llista de col·lidors SENSE tocar layout.js ni belfry.js:
//        · treu el mur del replà (BEL-LAND-*): el replà passa a ser el començament de la rampa que baixa;
//        · parteix el mur nord del campanar i set cercles de l'anell en còpies de nivell 0 i 1 (a sota, nivell −1, hi ha la sortida);
//        · afegeix parets, sarcòfags, altars i pilars del nivell −1, un tac a la porta est de la torre i un tac a la porta gran.
//   2. SUPERFÍCIE (terra). Abans que la del campanar: dóna l'alçada de la rampa que baixa i, ja a baix, el terra del peu de l'escala.
//   3. PUZLE. Tres rodes dentades (una per sala) que s'encaixen als tres forats de la porta gran EN UN ORDRE (SOLUTION). Un ordre erroni
//      NO castiga: les rodes tornen a les mans (com les campanes). En completar l'ordre, la porta gran s'obre a una sala buida.
//   4. DOCUMENTS. Carta i quadern (SEWER_DOCS): es llegeixen amb el mateix lector que la resta (gameplay.reader).
//   5. DESAR. snapshot()/restore() i validate(): camp opcional `sewer` dins de state (partides anteriors = res fet).
// =====================================================================
import { makeCollider } from './collisions.js';
import { DOOR_INTERACTION } from './interactions.js';
import { BELFRY } from '../world/belfryData.js';
import {
  SEWER, BELL_GATE, SEWER_SCARES, SEWER_AREAS, SEWER_WALLS, SEWER_PROPS, SEWER_SLABS, SEWER_DOCS, SEWER_TEXT, GEARS, BIG_DOOR, SOLUTION,
  downHeights, ringGapIndices, DOOR_PLUG_DOWN, walkableAt,
} from '../world/sewerData.js';
import { GARDEN_ZONE, CHAMBER } from '../world/gardenData.js';   // Fase T / U
import { validateGardenState } from './gardenPuzzle.js';

const norm360 = (a) => ((a % 360) + 360) % 360;
const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const rect = (id, r, level) => { const c = makeCollider(id, { type: 'rect', xMin: r.xMin, xMax: r.xMax, zMin: r.zMin, zMax: r.zMax }); if (level !== undefined) c.level = level; return c; };
const circle = (id, cx, cz, radius, level) => { const c = makeCollider(id, { type: 'circle', cx, cz, radius }); if (level !== undefined) c.level = level; return c; };

// Tota la zona soterrada d'aquesta fase (àrees caminables + interior de la torre): per a la validació de partides.
export function inSewerZone(x, z) {
  const T = BELFRY.tower.interior;
  return walkableAt(x, z) || (x > T.xMin && x < T.xMax && z > T.zMin && z < T.zMax);
}
export const SEWER_GEAR_IDS = GEARS.map((g) => g.id);
export const SEWER_SOCKET_IDS = BIG_DOOR.sockets.map((s) => s.id);

// Validació pura de `state.sewer`. Retorna una llista d'errors (buida = vàlid).
export function validateSewerState(s) {
  const errs = []; const bad = (m) => errs.push(m);
  if (s === null || typeof s !== 'object' || Array.isArray(s)) return ['clavegueres invàlides'];
  const { collected, placed, open, bells, scares, finale, garden } = s;
  if (!Array.isArray(collected) || !collected.every((g) => SEWER_GEAR_IDS.includes(g)) || new Set(collected).size !== collected.length) bad('rodes recollides invàlides');
  if (!Array.isArray(placed) || !placed.every((p) => SEWER_SOCKET_IDS.includes(p)) || new Set(placed).size !== placed.length) bad('forats omplerts invàlids');
  if (typeof open !== 'boolean') bad('porta gran invàlida');
  if (bells !== undefined && (!Array.isArray(bells) || !bells.every((b) => BELL_GATE.bells.includes(b)) || new Set(bells).size !== bells.length)) bad('campanes tocades invàlides');
  if (scares !== undefined && (!Array.isArray(scares) || !scares.every((q) => SEWER_SCARES.some((d) => d.id === q)) || new Set(scares).size !== scares.length)) bad('ensurts invàlids');
  if (finale !== undefined && typeof finale !== 'boolean') bad('final de les clavegueres invàlid');   // Fase T: camp opcional (partides anteriors = seqüència sense veure)
  if (garden !== undefined) for (const m of validateGardenState(garden, finale)) bad(m);   // Fase U: progrés del puzle del jardí (camp opcional)
  if (errs.length) return errs;
  if (finale === true && !open) bad('seqüència final feta amb la porta gran tancada');
  if (placed.length > collected.length) bad('més rodes encaixades que recollides');
  if (!placed.every((p, i) => p === SOLUTION[i])) bad('forats omplerts en un ordre impossible (l\'ordre erroni retorna les rodes)');
  if (open && placed.length !== SOLUTION.length) bad('porta gran oberta sense les tres rodes');
  if (!open && placed.length === SOLUTION.length) bad('tres rodes ben col·locades però la porta és tancada');
  return errs;
}

export function createSewer(colliders, { B = BELFRY, S = SEWER, docs = SEWER_DOCS } = {}) {
  // ------------------------------------------------------------------ 1. col·lisions
  for (let i = colliders.length - 1; i >= 0; i--) if (colliders[i].id.startsWith('BEL-LAND-')) colliders.splice(i, 1);
  const clone = (id, shape, levels) => levels.map((lv) => { const c = makeCollider(`${id}-L${lv}`, shape); c.level = lv; return c; });
  const swap = (id, levels) => {
    const i = colliders.findIndex((c) => c.id === id);
    if (i < 0) throw new Error(`Clavegueres: no trobo el collider '${id}'`);
    const o = colliders[i]; const shape = o.isRect ? { type: 'rect', xMin: o.xMin, xMax: o.xMax, zMin: o.zMin, zMax: o.zMax } : { type: 'circle', cx: o.cx, cz: o.cz, radius: o.radius };
    colliders.splice(i, 1, ...clone(id, shape, levels));
  };
  swap('BEL-TN', [0, 1]);
  for (const i of ringGapIndices()) swap(`BEL-RING-${i}`, [0, 1]);
  const made = [];
  for (const w of SEWER_WALLS) made.push(rect(w.id, w, -1));
  for (const p of SEWER_PROPS) made.push(p.kind === 'circle' ? circle(p.id, p.cx, p.cz, p.radius, -1) : rect(p.id, p, -1));
  made.push(rect(DOOR_PLUG_DOWN.id, DOOR_PLUG_DOWN, -1));
  const plug = rect('SEW-DOORPLUG', BIG_DOOR.plug, -1); made.push(plug);
  const gatePlug = rect('SEW-BELLGATE', BELL_GATE, -1); made.push(gatePlug);   // R2: la reixa de les tres campanes
  colliders.push(...made);

  // ------------------------------------------------------------------ 2. superfície
  const St = B.stair; const I = B.tower.interior; const eps = 1e-6;
  const inI = (x, z) => x >= I.xMin - eps && x <= I.xMax + eps && z >= I.zMin - eps && z <= I.zMax + eps;
  const surface = {
    def: S,
    heightAt(x, z, level, prevY) {
      if (!inI(x, z)) return null;
      const dx = x - St.cx; const dz = z - St.cz; const r = Math.hypot(dx, dz);
      if (r < St.rIn - eps) return null;
      const ref = prevY === undefined ? 0 : prevY;
      if (r <= St.rOut + eps) {
        const phi = (Math.atan2(dz, dx) * 180) / Math.PI;
        let best = null;
        for (const h of downHeights(norm360(phi), B, S)) if (best === null || Math.abs(h - ref) < Math.abs(best - ref)) best = h;
        if (best !== null && Math.abs(best - ref) <= S.down.walkTol) return best;
        return ref < -4.3 ? S.floorY : null;          // peu de l'escala: terra pla (sota les voltes de l'escala)
      }
      return ref < -1.5 ? S.floorY : null;              // racons de la torre (i sortida) quan ja ets sota terra
    },
  };

  // ------------------------------------------------------------------ 3. puzle
  const collected = []; let placed = []; const door = { state: 'closed', t: 0 };
  const events = []; const msg = { text: '', ttl: 0 };
  const say = (text, ttl = 6) => { msg.text = text; msg.ttl = ttl; };
  let placedGears = [];                                  // id de la roda usada a cada forat omplert (mateix ordre que `placed`)
  const nextGear = () => collected.filter((g) => !placedGears.includes(g)).sort()[0] || null;
  const seenScares = new Set(); let scareNow = null;      // R3: ensurts ja disparats i l'ensurt en curs
  let finaleSeen = false; let busyFn = () => false; let extra = null;     // Fase U: `extra` = puzle del jardí (snapshot/restore dins `sewer.garden`)
      // Fase T: la seqüència de la sala final ja s'ha vist (es desa) i si hi ha una animació en curs que impedeix desar
  const rung = []; const gate = { state: 'closed', t: 0 };       // R2: campanes del campanar que han sonat i reixa de la sala D
  const gateOpen = () => rung.length >= BELL_GATE.bells.length;
  const syncGate = () => { gatePlug.enabled = gate.state !== 'open'; };
  const syncDoor = () => { plug.enabled = door.state === 'closed'; };
  const api = {
    def: S, surface, colliders: made, slabs: SEWER_SLABS, docs,
    get doorState() { return door.state; },
    doorProgress: () => (door.state === 'open' ? 1 : door.state === 'closed' ? 0 : smooth(clamp01(door.t / BIG_DOOR.openSeconds))),
    get solved() { return door.state !== 'closed'; },
    hasGear: (id) => collected.includes(id),
    gearsHeld: () => collected.length - placedGears.length,
    socketFilled: (id) => placed.includes(id),
    socketGear: (id) => { const k = placed.indexOf(id); return k < 0 ? null : placedGears[k]; },
    get collected() { return collected.slice(); },
    get placed() { return placed.slice(); },
    get message() { return msg.ttl > 0 ? msg.text : ''; },
    pickGear(id) {
      const g = GEARS.find((q) => q.id === id); if (!g || collected.includes(id)) return false;
      collected.push(id); events.push({ type: 'pickup', id });
      say(`${SEWER_TEXT.gear(g)} (${collected.length} de ${GEARS.length})`);
      return true;
    },
    // E davant d'un forat. Retorna l'esdeveniment (o null si no es pot fer res).
    useSocket(socketId) {
      if (door.state !== 'closed') return null;
      if (!SEWER_SOCKET_IDS.includes(socketId)) return null;
      if (placed.includes(socketId)) { say(SEWER_TEXT.filled, 4); return { type: 'filled' }; }
      const gear = nextGear();
      if (!gear) { say(SEWER_TEXT.noGear, 5); return { type: 'noGear' }; }
      if (socketId !== SOLUTION[placed.length]) {            // ordre erroni: les rodes tornen a les mans, sense càstig
        const had = placed.length; placed = []; placedGears = [];
        say(had ? SEWER_TEXT.wrong : SEWER_TEXT.notYet, 7); const e = { type: 'wrong', released: had }; events.push(e); return e;
      }
      placed.push(socketId); placedGears.push(gear);
      if (placed.length === SOLUTION.length) { door.state = 'opening'; door.t = 0; syncDoor(); say(SEWER_TEXT.solved, 8); const e = { type: 'solved' }; events.push(e); return e; }
      say(SEWER_TEXT.put, 4); const e = { type: 'insert', socket: socketId, gear }; events.push(e); return e;
    },
    get rungBells() { return rung.slice(); },
    get gateState() { return gate.state; },
    gateProgress: () => (gate.state === 'open' ? 1 : gate.state === 'closed' ? 0 : smooth(clamp01(gate.t / BELL_GATE.openSeconds))),
    // El campanar avisa que ha sonat una campana (qualsevol ordre; cal que hagin sonat les tres).
    noteBell(id) {
      if (!BELL_GATE.bells.includes(id) || rung.includes(id)) return false;
      rung.push(id);
      if (gateOpen() && gate.state === 'closed') { gate.state = 'opening'; gate.t = 0; say(SEWER_TEXT.gateOpens, 7); events.push({ type: 'gate' }); }
      return true;
    },
    get finaleSeen() { return finaleSeen; },
    setFinaleSeen(v) { finaleSeen = !!v; },
    setBusy(fn) { busyFn = fn; },
    setExtra(ext) { extra = ext; },
    drainEvents() { const e = events.slice(); events.length = 0; return e; },
    // R3: ensurt en curs (o null): { id, type, p 0..1, x, y, z, dx, dz } per dibuixar-lo (ratpenat, ombra)
    scare() {
      if (!scareNow) return null; const d = scareNow.def; const p = clamp01(scareNow.t / d.dur); const [a, b] = d.path;
      return { id: d.id, type: d.type, p, x: a[0] + (b[0] - a[0]) * p, y: a[2] + (b[2] - a[2]) * p, z: a[1] + (b[1] - a[1]) * p, dx: b[0] - a[0], dz: b[1] - a[1] };
    },
    get seenScares() { return [...seenScares]; },
    update(dt, px, pz, feetY) {
      if (scareNow) { scareNow.t += dt; if (scareNow.t >= scareNow.def.dur) scareNow = null; }
      else if (typeof px === 'number' && feetY < S.floorY + 0.6 && feetY > S.floorY - 0.6) {
        for (const d of SEWER_SCARES) if (!seenScares.has(d.id) && px > d.zone.xMin && px < d.zone.xMax && pz > d.zone.zMin && pz < d.zone.zMax) { seenScares.add(d.id); scareNow = { def: d, t: 0 }; events.push({ type: d.sound, scare: d.id }); break; }
      }
      if (msg.ttl > 0) msg.ttl -= dt;
      if (gate.state === 'opening') { gate.t += dt; if (gate.t >= BELL_GATE.openSeconds) { gate.state = 'open'; gate.t = BELL_GATE.openSeconds; syncGate(); } }
      if (door.state === 'opening') { door.t += dt; if (door.t >= BIG_DOOR.openSeconds) { door.state = 'open'; door.t = BIG_DOOR.openSeconds; syncDoor(); events.push({ type: 'open' }); } }
    },
    // ---------------------------------------------------------------- interacció
    targets(reader) {
      const out = [];
      const spatial = (maxDistance, coneDeg) => ({ maxDistance, nearFree: 1.1, coneCos: Math.cos((coneDeg / 2) * Math.PI / 180), level: -1, baseY: S.floorY, maxDy: 0.6 });
      for (const g of GEARS) {
        out.push({ id: `SEW-${g.id}`, x: g.x, z: g.z, range: 1.5, facing: 0.5, priority: 0.3, nearFree: 1.1, spatial: spatial(1.5, DOOR_INTERACTION.coneDeg),
          enabled: () => !collected.includes(g.id), prompt: () => 'E - recollir la roda dentada', use() { api.pickGear(g.id); return { action: 'gear', id: g.id }; } });
      }
      const sc = Math.cos((BIG_DOOR.stand.coneDeg / 2) * Math.PI / 180);
      for (const sk of BIG_DOOR.sockets) {
        out.push({ id: `SEW-SOCK-${sk.id}`, x: BIG_DOOR.x + 0.1, z: sk.z, range: BIG_DOOR.stand.range, facing: sc, priority: 0.3,
          spatial: { maxDistance: BIG_DOOR.stand.range, coneCos: sc, level: -1, baseY: S.floorY, maxDy: 0.6 },
          enabled: () => door.state === 'closed', prompt: () => (placed.includes(sk.id) ? 'El forat ja té la seva roda' : `E - encaixar una roda dentada (${sk.name})`),
          use() { api.useSocket(sk.id); return { action: 'socket', id: sk.id }; } });
      }
      const gc = Math.cos((BELL_GATE.stand.coneDeg / 2) * Math.PI / 180);
      out.push({ id: 'SEW-BELLGATE-T', x: BELL_GATE.stand.x, z: BELL_GATE.zMax, range: BELL_GATE.stand.range, facing: gc, priority: 0.2,
        spatial: { maxDistance: BELL_GATE.stand.range, coneCos: gc, level: -1, baseY: S.floorY, maxDy: 0.6 },
        enabled: () => gate.state === 'closed', prompt: () => 'E - examinar la reixa', use() { say(SEWER_TEXT.gateShut, 7); return { action: 'gate' }; } });
      for (const d of docs) {
        out.push({ id: `READ-${d.id}`, x: d.interact.x, z: d.interact.z, range: d.interact.range, facing: d.interact.facing, priority: 0.3, nearFree: 1.1,
          spatial: spatial(d.interact.range, DOOR_INTERACTION.coneDeg),
          prompt: () => (reader.current() && reader.current().id === d.id ? 'E - tancar la lectura' : d.prompt), use() { reader.open(d.id); return { read: d.id }; } });
      }
      return out;
    },
    // Connecta els objectius a gameplay: treu els objectius de lectura genèrics (nivell 0) dels papers soterrats i hi posa els propis (nivell −1).
    attach(gameplay) {
      const ids = new Set(docs.map((d) => `READ-${d.id}`)); const list = gameplay.targets;
      for (let i = list.length - 1; i >= 0; i--) if (ids.has(list[i].id)) list.splice(i, 1);
      list.push(...api.targets(gameplay.reader));
    },
    // ---------------------------------------------------------------- desar / carregar
    isSettled: () => door.state !== 'opening' && gate.state !== 'opening' && !busyFn(),
    snapshot: () => ({ collected: collected.slice(), placed: placed.slice(), open: door.state !== 'closed', bells: rung.slice(), scares: [...seenScares], ...(finaleSeen ? { finale: true } : {}), ...(extra && extra.dirty ? { garden: extra.snapshot() } : {}) }),
    restore(s) {
      const snap = s || { collected: [], placed: [], open: false };
      collected.length = 0; collected.push(...snap.collected);
      placed = snap.open ? SOLUTION.slice() : snap.placed.slice();
      placedGears = collected.slice(0, placed.length).sort();
      door.state = snap.open ? 'open' : 'closed'; door.t = snap.open ? BIG_DOOR.openSeconds : 0;
      seenScares.clear(); for (const q of snap.scares || []) seenScares.add(q); scareNow = null;
      rung.length = 0; rung.push(...(snap.bells || [])); gate.state = gateOpen() ? 'open' : 'closed'; gate.t = gate.state === 'open' ? BELL_GATE.openSeconds : 0; syncGate();
      finaleSeen = snap.finale === true && snap.open === true;
      if (extra) extra.restore(finaleSeen && snap.garden ? snap.garden : null);
      msg.text = ''; msg.ttl = 0; events.length = 0; syncDoor();
    },
    // Envolta `gameplay` perquè desar/carregar incloguin les clavegueres sense tocar puzzle.js.
    saveView(gameplay) {
      return {
        isSettled: () => gameplay.isSettled() && api.isSettled(),
        snapshot: () => ({ ...gameplay.snapshot(), sewer: api.snapshot() }),
        restore: (st) => { gameplay.restore(st); api.restore(st.sewer || null); },
      };
    },
    saveDefs: { validate: validateSewerState, zone: inSewerZone, vault: SEWER_AREAS.find((a) => a.id === 'S-BUIDA'), doorX: BIG_DOOR.x, garden: GARDEN_ZONE, chamber: CHAMBER.interior, path: { xMin: -26, xMax: -10, zMin: -80, zMax: -17.3 } },
  };
  syncDoor(); syncGate();
  return api;
}
