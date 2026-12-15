// =====================================================================
// THE FORGOTTEN VILLAGE — SEGON PUZLE DE LA CABANA DEL JARDINER + PORTA SECRETA AL CAMÍ DEL BOSC (Fase V). Lògica pura (sense Three.js ni DOM).
// =====================================================================
// A dins la cambra hi ha una TAULA al mig amb dos forats (un de pentàgon, un de rodó) i dos taulers de paret:
//   · PARET EST — «el pentàgon lliscant» (inspirat en enchambered, puzle del pentàgon): cinc botons de bronze units per carrils (dos carrils tancats per plaques de ferro)
//     i QUATRE DISCS NUMERATS que s'hi poden fer lliscar d'un botó al botó buit veí. Una INSCRIPCIÓ a la mateixa paret mostra on han de quedar el disc 1, el 2 i el 3 (el 4 és lliure).
//     Dóna la PEÇA DE BRONZE, que surt en un nínxol sota el tauler.
//   · PARET NORD — «les xifres» («Quin és el número que falta?»: 16 06 68 88 ?? 98 → del revés, 91 90 89 88 87 86 → 87). Dóna el DISC DE FERRO, en un nínxol sota el tauler.
// Les peces s'agafen del nínxol (E) i van a la taula (E). Amb les dues posades, una tapa s'enlaira (diari) i, passada la tapa, s'obre sola la PORTA SECRETA del mur nord
// → camí del bosc → foguera (final provisional del joc).
// Estat desat (dins `garden.cham`): { a, b } — 0 = sense resoldre, 3 = resolt (peça al nínxol), 1 = peça a les mans, 2 = peça posada a la taula. La porta es deriva (a = b = 2).
// Les interfícies les obre `chamberUI.js` quan `takeUIRequest()` retorna 'pent', 'num' o 'end'.
// =====================================================================
import { CHAM2, CHAM2_TEXT, CHAMBER, FOREST_PATH } from '../world/gardenData.js';
import { DOOR_INTERACTION } from './interactions.js';

const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

// ---- pentàgon lliscant: pur. pos[i] = botó (1..5) on és el disc i+1. ----
export function createSlide(G = CHAM2.graph) {
  const open = new Set(G.edges.map(([a, b]) => key(a, b))); for (const [a, b] of G.blocked) open.delete(key(a, b));
  const nodes = Object.keys(G.nodes).map(Number); let pos = G.start.slice(); let done = false; let moves = 0;
  const goalOk = (p) => G.goal.every((n, i) => n === 0 || p[i] === n);
  const api = {
    nodes, graph: G, get pos() { return pos.slice(); }, get solved() { return done; }, get moves() { return moves; },
    isBlocked: (a, b) => G.blocked.some(([x, y]) => key(x, y) === key(a, b)), isOpen: (a, b) => open.has(key(a, b)),
    discAt: (n) => pos.indexOf(n) + 1,           // 0 = buit
    // botons buits veïns pels quals el disc i (1..4) pot lliscar
    targets(i) { if (done || !(i >= 1 && i <= pos.length)) return []; const n = pos[i - 1]; return nodes.filter((m) => open.has(key(n, m)) && !pos.includes(m)); },
    // 'ok' | 'solved' | 'bad'
    move(i, n) { if (done || !api.targets(i).includes(n)) return 'bad'; pos[i - 1] = n; moves += 1; if (goalOk(pos)) { done = true; return 'solved'; } return 'ok'; },
    reset() { if (!done) { pos = G.start.slice(); moves = 0; } },
    setSolved() { pos = G.goal.map((n, i) => n || G.start[i]); // el disc lliure es queda en un botó buit
      for (let i = 0; i < pos.length; i++) if (!G.goal[i]) { const free = nodes.find((m) => !pos.includes(m)); if (free) pos[i] = free; } done = true; },
    clear() { pos = G.start.slice(); done = false; moves = 0; },
    // BFS: moviments mínims fins a la solució (per a les proves)
    solve() {
      const k = (p) => p.join(''); const seen = new Map([[k(pos), null]]); const q = [pos.slice()];
      while (q.length) { const p = q.shift(); if (goalOk(p)) { const path = []; let c = k(p); while (seen.get(c)) { path.unshift(seen.get(c).m); c = seen.get(c).from; } return path; }
        for (let i = 0; i < p.length; i++) for (const m of nodes) if (open.has(key(p[i], m)) && !p.includes(m)) { const t = p.slice(); t[i] = m; if (!seen.has(k(t))) { seen.set(k(t), { from: k(p), m: [i + 1, m] }); q.push(t); } } }
      return null;
    },
  };
  return api;
}

// ---- «quin número falta?»: pur ----
export function createNumbers(N = CHAM2.numbers) {
  let buf = '';
  return {
    get buffer() { return buf; }, get seq() { return N.seq.slice(); },
    type(d) { if (/^[0-9]$/.test(d) && buf.length < 2) { buf += d; return true; } return false; },
    back() { buf = buf.slice(0, -1); }, clear() { buf = ''; },
    submit() { if (buf.length < 2) return 'short'; const ok = buf === N.answer; buf = ''; return ok ? 'win' : 'bad'; },
  };
}

export const defaultCham = () => ({ a: 0, b: 0 });
export function validateChamberState(c, doorOpen) {
  if (c === null || typeof c !== 'object' || Array.isArray(c)) return ['cambra invàlida'];
  const errs = []; for (const k of ['a', 'b']) if (![0, 1, 2, 3].includes(c[k])) errs.push(`peça ${k} invàlida`);
  if (!errs.length && (c.a || c.b) && doorOpen !== true) errs.push('progrés dins la cambra sense haver obert la porta');
  return errs;
}

// deps: { say(text, ttl), snd(name, vol), pick(name), access() → true si la porta del jardiner és oberta, colliders (array del joc: 'GAR-DOOR2') }
export function createChamberPuzzle({ say, snd, pick, access, colliders = [], coneDeg = DOOR_INTERACTION.coneDeg } = {}) {
  let st = defaultCham(); let ui = { sel: 0, hover: 0 }; let uiOpen = false; let anim = null; let d2 = 0; let d2told = false; let uiReq = null; const slide = createSlide(); const nums = createNumbers();
  const coneCos = Math.cos((coneDeg / 2) * Math.PI / 180);
  const sp = (maxDistance) => ({ maxDistance, nearFree: 1.1, coneCos, level: 0, baseY: 0, maxDy: DOOR_INTERACTION.maxDy });
  const opened = () => st.a === 2 && st.b === 2 && !anim;
  const plug2 = () => colliders.find((c) => c.id === 'GAR-DOOR2'); const syncPlug2 = () => { const p = plug2(); if (p) p.enabled = d2 < 1; };
  const targets = []; const add = (t) => targets.push({ priority: 0.25, facing: 0.35, enabled: () => access() && !anim, ...t });
  const P = CHAM2.pent; const Nn = CHAM2.nums; const T = CHAM2.table; const NI = CHAM2.niche;
  add({ id: 'CH2-PENT', x: P.point.x, z: P.point.z, range: P.range, spatial: sp(P.range), prompt: () => CHAM2_TEXT.hintPent,
    use() { if (st.a > 0) { say(CHAM2_TEXT.pentSolved, 5); return null; } say(CHAM2_TEXT.pentLook, 7); uiReq = 'pent'; return { action: 'ui' }; } });
  add({ id: 'CH2-NUMS', x: Nn.point.x, z: Nn.point.z, range: Nn.range, spatial: sp(Nn.range), prompt: () => CHAM2_TEXT.hintNums,
    use() { if (st.b > 0) { say(CHAM2_TEXT.numsSolved, 5); return null; } uiReq = 'num'; return { action: 'ui' }; } });
  // nínxols: la peça es veu a dins un cop resolt el tauler, i s'agafa amb E
  add({ id: 'CH2-NICHE-A', x: P.point.x, z: NI.a.z, range: P.range, spatial: sp(P.range), priority: 0.5, enabled: () => access() && !anim && st.a === 3, prompt: () => CHAM2_TEXT.hintNiche,
    use() { st.a = 1; pick('pickup'); say(CHAM2_TEXT.nicheA, 7); return { action: 'niche' }; } });
  add({ id: 'CH2-NICHE-B', x: Nn.point.x, z: Nn.point.z, range: Nn.range, spatial: sp(Nn.range), priority: 0.5, enabled: () => access() && !anim && st.b === 3, prompt: () => CHAM2_TEXT.hintNiche,
    use() { st.b = 1; pick('pickup'); say(CHAM2_TEXT.nicheB, 7); return { action: 'niche' }; } });
  add({ id: 'CH2-TABLE', x: T.x, z: T.z, range: T.range, spatial: sp(T.range), enabled: () => access() && !anim && !opened(),
    prompt: () => (st.a === 1 || st.b === 1 ? CHAM2_TEXT.hintPlace : CHAM2_TEXT.hintTable),
    use() {
      if (st.a !== 1 && st.b !== 1) { say(CHAM2_TEXT.tableLook, 7); return null; }
      let m = '';
      if (st.a === 1) { st.a = 2; m += CHAM2_TEXT.placeA + ' '; } if (st.b === 1) { st.b = 2; m += CHAM2_TEXT.placeB + ' '; }
      snd('disc', 1); pick('pickup');
      if (st.a === 2 && st.b === 2) { anim = { t: 0 }; m += CHAM2_TEXT.opened; snd('mechanism', 1); }
      say(m.trim(), 8); return { action: 'place' };
    } });
  // la foguera del final (només si la porta secreta és oberta del tot)
  add({ id: 'PATH-FIRE', x: FOREST_PATH.fire.x, z: FOREST_PATH.fire.z, range: 3.2, spatial: sp(3.2), enabled: () => d2 >= 1, prompt: () => CHAM2_TEXT.hintFire, use() { uiReq = 'end'; return { action: 'end' }; } });

  for (const t of targets) { const en = t.enabled; t.enabled = () => !uiOpen && en(); }
  const api = {
    targets, slide, nums,
    get state() { return { ...st }; }, get opened() { return opened(); }, get busy() { return !!anim || (d2 > 0 && d2 < 1); },
    get dirty() { return st.a > 0 || st.b > 0; },
    takeUIRequest() { const r = uiReq; uiReq = null; return r; },
    // el pentàgon lliscant (cridat per la UI): mou el disc i (1..4) al botó n
    moveDisc(i, n) {
      const r = slide.move(i, n);
      if (r === 'solved') { st.a = 3; snd('solved', 1); say(CHAM2_TEXT.pentWin, 8); snd('mechanism', 0.7); }
      else if (r === 'bad') { snd('wrong', 0.5); say(CHAM2_TEXT.pentBad, 2.5); } else snd('disc', 0.7);
      return r;
    },
    submitNumber() {
      const r = nums.submit();
      if (r === 'win') { st.b = 3; snd('solved', 1); snd('mechanism', 0.7); say(CHAM2_TEXT.numsWin, 8); } else if (r === 'bad') { snd('wrong', 0.6); say(CHAM2_TEXT.numsBad, 3); }
      return r;
    },
    setUIOpen(v) { uiOpen = !!v; },   // Fase W: amb una interfície oberta cap diana mostra el seu «E - …» (no se sobreposa a res)
    get uiOpen() { return uiOpen; },
    setUI(sel, hover) { ui = { sel: sel || 0, hover: hover || 0 }; },   // Fase W: selecció i node apuntat (el tauler 3D els il·lumina)
    view() { return { sel: ui.sel, hover: ui.hover, legal: ui.sel && st.a === 0 ? slide.targets(ui.sel) : [], a: st.a, b: st.b, tableOpen: st.a === 2 && st.b === 2 ? (anim ? Math.min(1, anim.t / CHAM2.openSeconds) : 1) : 0, door2: d2, pos: slide.pos }; },
    update(dt) {
      if (anim) { anim.t += dt; if (anim.t >= CHAM2.openSeconds) anim = null; }
      if (st.a === 2 && st.b === 2 && !anim && d2 < 1) {   // acabada la tapa: s'obre sola la porta secreta
        if (!d2told) { d2told = true; snd('stone', 1); say(CHAM2_TEXT.door2, 9); }
        d2 = Math.min(1, d2 + dt / CHAMBER.door2.openSeconds); if (d2 >= 1) syncPlug2();
      }
    },
    snapshot: () => ({ ...st }),
    restore(c) { uiOpen = false; ui = { sel: 0, hover: 0 }; st = c ? { a: c.a, b: c.b } : defaultCham(); anim = null; uiReq = null; slide.clear(); if (st.a > 0) slide.setSolved(); nums.clear(); d2 = st.a === 2 && st.b === 2 ? 1 : 0; d2told = d2 === 1; syncPlug2(); },
  };
  return api;
}
