// =====================================================================
// THE FORGOTTEN VILLAGE — LA SEQÜÈNCIA FINAL DE LES CLAVEGUERES I LA PUJADA AL POU (Fase T). Lògica pura (sense Three.js ni DOM).
// =====================================================================
// Fases: 'idle' (res fet) → 'seq' (seqüència de la sala buida, el jugador no controla res) → 'ready' (escala visible, control lliure) →
//        'climb' (pujada guionitzada per l'escala i el pou, sense control) → 'done' (el jugador és al jardí, control lliure).
// El mòdul NO mou res per ell mateix: a cada fotograma `update(dt, ctx)` retorna què cal fer (`out`):
//   lock       → true: main.js ha de FORÇAR la pose `pose` (x, z, eyeY, feetY, yaw, pitch, level) i anul·lar el moviment i el ratolí d'aquest fotograma
//   mask       → opacitat de la màscara negra (0 = res, 1 = negre absolut)
//   flashlight → la llanterna ha d'estar encesa?
//   lightScale → factor (0…1) de la llum puntual del món soterrat
//   show       → { chair, monk, ladder } què es dibuixa a la sala final
//   shaft      → true mentre el jugador és dins el pas del pou del jardí (el jardí s'ha de dibuixar encara que sigui «sota terra»)
//   events     → llista d'esdeveniments d'aquest fotograma ({type:'segment'|'rung'|'ready'|'done'})
// Determinista i temporitzat amb el temps de JOC (en pausa no avança). Res depèn del que faci el jugador un cop començat: no es pot interrompre,
// saltar ni quedar-hi encallat (l'última fase sempre allibera el control). Provable a Node.
// =====================================================================
import { FINALE, FINALE_TIMING, MANHOLE, inGarden } from '../world/gardenData.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t) => { const k = clamp01(t); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const EYE = 1.7;

// Una cronologia és una llista de segments { name, d }; retorna { i, t, d } per a un temps total.
function locate(segs, time) {
  let acc = 0;
  for (let i = 0; i < segs.length; i++) { if (time < acc + segs[i].d) return { i, t: time - acc, seg: segs[i] }; acc += segs[i].d; }
  return null;
}

export function createFinale({ timing = FINALE_TIMING, data = FINALE, well = MANHOLE } = {}) {
  const T = timing;
  let phase = 'idle'; let clock = 0; let segs = null; let lastSeg = -1; let from = null; let climbed = 0; let rungsGiven = 0; let eyeNow = 0; let revealed = false;
  const events = [];
  const out = {
    lock: false, fill: 0, pose: { x: 0, z: 0, eyeY: 0, feetY: 0, yaw: 0, pitch: 0, level: -1 }, mask: 0, flashlight: true, lightScale: 1,
    show: { chair: false, monk: false, ladder: false, lid: false }, shaft: false, events,
  };
  const setShow = (chair, monk, ladder) => { out.show.chair = chair; out.show.monk = monk; out.show.ladder = ladder; out.show.lid = phase === 'done'; };   // Fase Y: la tapa de claveguera queda oberta un cop feta la pujada
  const setPose = (x, z, eyeY, yaw, pitch, level = -1) => { const p = out.pose; p.x = x; p.z = z; p.eyeY = eyeY; p.feetY = eyeY - EYE; p.yaw = yaw; p.pitch = pitch; p.level = level; };
  const reset = () => { out.fill = 0; out.lock = false; out.mask = 0; out.flashlight = true; out.lightScale = 1; out.shaft = false; events.length = 0; };

  function buildSeq(x, z) {
    const dist = Math.hypot(data.mark.x - x, data.mark.z - z);
    const walk = Math.max(T.walkMin, dist / T.walkSpeed);
    return [
      { name: 'walk', d: walk }, { name: 'settle', d: T.settle }, { name: 'black1', d: T.black1 }, { name: 'chair', d: T.chair },
      { name: 'black2', d: T.black2 }, { name: 'monk', d: T.monk }, { name: 'black3', d: T.black3 }, { name: 'restore', d: T.restore },
    ];
  }
  function buildClimb() {
    return [
      { name: 'approach', d: T.approach }, { name: 'climbRoom', d: T.climbRoom }, { name: 'fadeOut', d: T.fadeOut }, { name: 'blackHold', d: T.blackHold },
      { name: 'fadeIn', d: T.fadeIn }, { name: 'climbWell', d: T.climbWell }, { name: 'outFade', d: T.outFade }, { name: 'outHold', d: T.outHold }, { name: 'outIn', d: T.outIn },
    ];
  }
  const buildDescend = () => [{ name: 'dFade', d: T.descendFade || 0.9 }, { name: 'dHold', d: T.descendHold || 0.6 }, { name: 'dIn', d: T.descendIn || 0.9 }];
  // Fase Z: baixar per la tapa (cinemàtica curta: fosc, apareix al peu de l'escala de la sala final, es clareja). Torna a la fase 'ready' (es pot tornar a pujar).
  function frameDescend(time) {
    const loc = locate(segs, time); if (!loc) return true;
    const { seg, t } = loc; const k = seg.d > 0 ? t / seg.d : 1; const C = data.climbStart;
    if (loc.i !== lastSeg) { lastSeg = loc.i; events.push({ type: 'segment', name: seg.name }); }
    out.lock = true; out.flashlight = true; out.lightScale = 1; out.fill = 0; out.shaft = false; setShow(false, false, true); out.show.lid = seg.name === 'dFade';
    if (seg.name === 'dFade') {
      const eye = from.eye - 0.5 * smooth(k); setPose(from.x, from.z, eye, from.yaw, lerp(from.pitch, 0.5, smooth(k)), 0); out.mask = smooth(k);
      const want = Math.floor(k * 4); while (rungsGiven < want) { rungsGiven++; events.push({ type: 'rung' }); }
    } else if (seg.name === 'dHold') { setPose(C.x, C.z, data.floorY + EYE, C.yaw, 0.1, -1); out.mask = 1; }
    else { setPose(C.x, C.z, data.floorY + EYE, C.yaw, 0.05, -1); out.mask = 1 - smooth(k); }
    return time >= total(segs);
  }
  const total = (s) => s.reduce((a, q) => a + q.d, 0);

  // Dóna els «clics» de l'escala: un cada `rungEvery` metres pujats.
  function rungs(eye) {
    if (eyeNow !== 0) climbed += Math.abs(eye - eyeNow);
    eyeNow = eye;
    while (climbed >= (rungsGiven + 1) * T.rungEvery) { rungsGiven += 1; events.push({ type: 'rung' }); }
  }

  function frameSeq(time) {
    const loc = locate(segs, time) || { i: segs.length - 1, t: segs[segs.length - 1].d, seg: segs[segs.length - 1] };
    const { seg, t } = loc; const k = seg.d > 0 ? t / seg.d : 1; const f = T.flick;
    if (loc.i !== lastSeg) { lastSeg = loc.i; events.push({ type: 'segment', name: seg.name }); }
    out.lock = true; out.shaft = false; out.flashlight = true; out.lightScale = 1; out.mask = 0; out.fill = 0;
    // Pose: caminar fins a la marca (ease), girar cap a l'oest, i quedar-se aturat del tot.
    let x = data.mark.x; let z = data.mark.z; let yaw = data.yaw; let pitch = data.pitch;
    if (seg.name === 'walk') {
      const e = smooth(k); x = lerp(from.x, data.mark.x, e); z = lerp(from.z, data.mark.z, e);
      const kt = smooth(t / Math.max(T.turn, 1e-6)); yaw = from.yaw + angDiff(from.yaw, data.yaw) * kt; pitch = lerp(from.pitch, data.pitch, kt);
    }
    setPose(x, z, data.floorY + EYE, yaw, pitch, -1);
    const dim = T.dim;
    const full = t >= f; const rev = t >= Math.max(f, T.boomLead || 0);       // la màscara ja és 100 % negra: només llavors es canvia què hi ha a la sala (mai no es veu aparèixer ni desaparèixer res)
    switch (seg.name) {
      case 'walk': case 'settle': setShow(false, false, false); break;
      case 'black1': setShow(full, false, false); out.mask = clamp01(t / f); out.flashlight = false; out.lightScale = 0; break;
      case 'chair': setShow(true, false, false); out.mask = lerp(1, dim, smooth(t / 0.5)); out.lightScale = T.lamp * smooth(t / 0.5); out.fill = smooth(t / 0.5); break;
      case 'black2': setShow(true, full, false); out.fill = 1 - clamp01(t / f); out.mask = lerp(dim, 1, clamp01(t / f)); out.flashlight = t < f * 0.5; out.lightScale = 0; break;
      case 'monk': setShow(true, true, false); out.mask = lerp(1, dim, smooth(t / 0.5)); out.lightScale = T.lamp * smooth(t / 0.5); out.fill = smooth(t / 0.5); break;
      case 'black3': setShow(!rev, !rev, rev); out.fill = 1 - clamp01(t / f); if (rev && !revealed) { revealed = true; events.push({ type: 'reveal' }); } out.mask = lerp(dim, 1, clamp01(t / f)); out.flashlight = t < f * 0.5; out.lightScale = 0; break;
      default: setShow(false, false, true); out.mask = 1 - smooth(k); out.lightScale = smooth(k);   // restore
    }
    // Les llums i la llanterna no es veuen mentre la màscara és (quasi) negra: la foscor és absoluta.
    return time >= total(segs);
  }

  function frameClimb(time) {
    const loc = locate(segs, time) || { i: segs.length - 1, t: segs[segs.length - 1].d, seg: segs[segs.length - 1] };
    const { seg, t } = loc; const k = seg.d > 0 ? t / seg.d : 1;
    if (loc.i !== lastSeg) { lastSeg = loc.i; events.push({ type: 'segment', name: seg.name }); }
    out.lock = true; out.flashlight = true; out.lightScale = 1; out.mask = 0; out.fill = 0; out.shaft = false; setShow(false, false, true);
    out.show.lid = seg.name === 'blackHold' || seg.name === 'fadeIn' || seg.name === 'climbWell' || seg.name === 'outFade' || seg.name === 'outHold' || seg.name === 'outIn';   // s'obre mentre la pantalla és negra
    const C = data.climbStart; const W = well;
    const wellX = W.x; const wellZ = W.z + W.rInner - 0.5;       // dins el pas de la tapa de claveguera (Fase Y), a mig metre de l'escala (paret sud)
    switch (seg.name) {
      case 'approach': {
        const e = smooth(k); const yaw = from.yaw + angDiff(from.yaw, C.yaw) * e;
        setPose(lerp(from.x, C.x, e), lerp(from.z, C.z, e), data.floorY + EYE, yaw, lerp(from.pitch, 0.35, e), -1); eyeNow = 0; break;
      }
      case 'climbRoom': { const eye = lerp(T.roomEyeStart, T.roomEyeEnd, k); setPose(C.x, C.z, eye, C.yaw, 0.35 + 0.25 * k, -1); rungs(eye); break; }
      case 'fadeOut': { const eye = lerp(T.roomEyeEnd, T.roomEyeEnd + 0.12, k); setPose(C.x, C.z, eye, C.yaw, 0.6, -1); out.mask = smooth(k); rungs(eye); break; }
      case 'blackHold': setPose(wellX, wellZ, T.wellEyeStart, Math.PI, 0.3, 0); out.mask = 1; out.shaft = true; eyeNow = 0; break;
      case 'fadeIn': setPose(wellX, wellZ, T.wellEyeStart, Math.PI, 0.3, 0); out.mask = 1 - smooth(k); out.shaft = true; eyeNow = T.wellEyeStart; break;
      case 'climbWell': { const eye = lerp(T.wellEyeStart, T.wellEyeEnd, k); setPose(wellX, wellZ, eye, Math.PI, 0.3 + 0.2 * k, 0); out.shaft = true; rungs(eye); break; }
      case 'outFade': { const eye = lerp(T.wellEyeEnd, T.wellEyeEnd + 0.15, k); setPose(wellX, wellZ, eye, Math.PI, 0.5, 0); out.mask = smooth(k); out.shaft = true; rungs(eye); break; }
      case 'outHold': setPose(W.exit.x, W.exit.z, EYE, W.exit.yaw, W.exit.pitch, 0); out.mask = 1; break;
      default: setPose(W.exit.x, W.exit.z, EYE, W.exit.yaw, W.exit.pitch, 0); out.mask = 1 - smooth(k);   // outIn
    }
    return time >= total(segs);
  }

  const api = {
    out,
    get phase() { return phase; },
    get busy() { return phase === 'seq' || phase === 'climb' || phase === 'descend'; },
    get persisted() { return phase === 'ready' || phase === 'climb' || phase === 'descend' || phase === 'done'; },   // què es desa: la seqüència ja s'ha vist
    get ladderUsable() { return phase === 'ready'; },
    // Carregar una partida: el senyalador desat + on és el jugador (a la sala o al jardí). Anul·la qualsevol seqüència en curs.
    restore(done, pose) {
      phase = done ? (pose && inGarden(pose.x, pose.z, 0.5) ? 'done' : 'ready') : 'idle';
      segs = null; clock = 0; lastSeg = -1; climbed = 0; rungsGiven = 0; eyeNow = 0; revealed = false; reset(); setShow(false, false, phase !== 'idle');
    },
    // E a l'escala. Només té efecte amb la seqüència acabada i el jugador a la sala.
    startClimb(x, z, yaw, pitch) {
      if (phase !== 'ready') return false;
      phase = 'climb'; clock = 0; lastSeg = -1; climbed = 0; rungsGiven = 0; eyeNow = 0; from = { x, z, yaw, pitch }; segs = buildClimb(); return true;
    },
    // E a la tapa oberta (Fase Z): només amb el jugador al jardí (fase 'done').
    startDescend(x, z, yaw, pitch, eye = EYE) {
      if (phase !== 'done') return false;
      phase = 'descend'; clock = 0; lastSeg = -1; rungsGiven = 0; from = { x, z, yaw, pitch, eye }; segs = buildDescend(); return true;
    },
    // Si l'excepció de dibuix o qualsevol altre error trenca el fotograma: allibera el control i deixa l'escala a lloc (mai no queda encallat).
    abort() {
      if (phase === 'seq') { phase = 'ready'; } else if (phase === 'climb') { phase = 'done'; } else if (phase === 'descend') { phase = 'ready'; }
      segs = null; reset(); setShow(false, false, phase !== 'idle');
    },
    // ctx: { dt, x, z, feetY, doorOpen }
    update(dt, ctx) {
      events.length = 0;
      const step = dt > 0.1 ? 0.1 : dt > 0 ? dt : 0;
      if (phase === 'idle') {
        reset(); setShow(false, false, false);
        if (ctx.doorOpen && ctx.feetY < data.floorY + 1 && ctx.x < data.trigger.x && ctx.x > data.room.xMin && ctx.z > data.room.zMin && ctx.z < data.room.zMax) {
          phase = 'seq'; clock = 0; lastSeg = -1; revealed = false; from = { x: ctx.x, z: ctx.z, yaw: ctx.yaw || 0, pitch: ctx.pitch || 0 }; segs = buildSeq(ctx.x, ctx.z);
        } else return out;
      }
      if (phase === 'seq') {
        clock += step;
        if (frameSeq(clock)) { phase = 'ready'; segs = null; reset(); setShow(false, false, true); events.push({ type: 'ready' }); }
        return out;
      }
      if (phase === 'climb') {
        clock += step;
        if (frameClimb(clock)) { phase = 'done'; segs = null; reset(); setShow(false, false, true); events.push({ type: 'done' }); }
        return out;
      }
      if (phase === 'descend') {
        clock += step;
        if (frameDescend(clock)) { phase = 'ready'; segs = null; reset(); setShow(false, false, true); events.push({ type: 'ready' }); }
        return out;
      }
      reset(); setShow(false, false, true);    // 'ready' / 'done': sense control forçat
      return out;
    },
    total: { seq: (x = data.mark.x + 3, z = data.mark.z) => total(buildSeq(x, z)), climb: () => total(buildClimb()) },
    // Diu en quin instant (s) comença cada segment (per a les proves)
    timeline() { return buildSeq(data.mark.x + 3, data.mark.z).map((q) => q.name); },
  };
  return api;
}
