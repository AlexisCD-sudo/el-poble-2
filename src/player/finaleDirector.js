// =====================================================================
// THE FORGOTTEN VILLAGE — DIRECTOR DE LA FASE T (connecta la lògica pura amb el món; el mínim possible de main.js)
// =====================================================================
// Cada fotograma de joc (`update(dt)`, dins updatePlayer, després de la física i abans d'aplicar la rotació a la càmera):
//   1. avança la seqüència (finale.js) i, si té el control, FORÇA la pose del jugador (`force`) → no es pot caminar, girar ni saltar-se res;
//   2. màscara negra (DOM), llanterna, factor de la llum puntual del món soterrat, cadira/monjo/escala de la sala final;
//   3. visibilitat del jardí (només es dibuixa a la superfície o dins el pas del pou durant la pujada);
//   4. gronxador (angle + grinyol sincronitzat segons la distància), ambient del jardí i clics de l'escala.
// Si QUALSEVOL cosa llança una excepció, s'allibera el control (finale.abort) i la màscara es retira: el jugador mai no queda encallat.
// =====================================================================
import { DOOR_INTERACTION } from './interactions.js';
import { FINALE, FINALE_TEXT, FINALE_AUDIO, MANHOLE, SWING, inGarden } from '../world/gardenData.js';

export function ladderTarget(finale, getPose) {
  const sc = Math.cos((DOOR_INTERACTION.coneDeg / 2) * Math.PI / 180); const I = FINALE.interact;
  return {
    id: 'FIN-LADDER', x: I.x, z: I.z, range: I.range, facing: 0.35, priority: 0.3, nearFree: 1.7,
    spatial: { maxDistance: I.range, coneCos: sc, level: -1, baseY: FINALE.floorY, maxDy: 0.6 },
    enabled: () => finale.ladderUsable, prompt: () => FINALE_TEXT.climb,
    use() { const p = getPose(); finale.startClimb(p.x, p.z, p.yaw, p.pitch); return { action: 'ladder' }; },
  };
}

// Fase Z: la tapa oberta del jardí deixa tornar a baixar a les clavegueres (per explorar o recollir el que s'hagi oblidat); a baix l'escala torna a servir per pujar.
export function manholeTarget(finale, getPose) {
  const sc = Math.cos((DOOR_INTERACTION.coneDeg / 2) * Math.PI / 180);
  return {
    id: 'GAR-MANHOLE-DOWN', x: MANHOLE.x, z: MANHOLE.z, range: 2.3, facing: 0.35, priority: 0.3, nearFree: 1.6,
    spatial: { maxDistance: 2.3, coneCos: sc, level: 0, baseY: 0, maxDy: 0.6 },
    enabled: () => finale.phase === 'done', prompt: () => FINALE_TEXT.descend,
    use() { const p = getPose(); finale.startDescend(p.x, p.z, p.yaw, p.pitch); return { action: 'manhole' }; },
  };
}

// deps: { finale, garden, swing, ambience, flashlight, light, sounds, sewer, read(), force(pose), doc? }
export function createFinaleDirector(deps) {
  const { finale, garden, swing, ambience, flashlight, light, sounds, sewer, read, force } = deps;
  const doc = deps.doc !== undefined ? deps.doc : (typeof document !== 'undefined' ? document : null);
  const A = deps.audio || FINALE_AUDIO; const fsamples = deps.fsamples || null;       // Fase U: sons de la seqüència (mp3 si hi són; si no, síntesi de reserva)
  let mask = null; let maskVal = -1; let flashOn = true; let lastErr = null; let chain = []; let chainWait = 0;
  const ensureMask = () => {
    if (mask || !doc) return mask;
    mask = doc.createElement('div'); mask.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;background:#000;opacity:0;pointer-events:none;z-index:6;';
    doc.body.appendChild(mask); return mask;
  };
  const setMask = (v) => { v = Math.round(Math.max(0, Math.min(1, v)) * 250) / 250; if (v === maskVal) return; maskVal = v; const m = ensureMask(); if (m) m.style.opacity = String(v); };
  const setFlash = (on) => { if (on !== flashOn) { flashOn = on; flashlight.setEnabled(on); } };
  const play = (name, vol) => { try { sounds.play(name, vol); } catch (e) { /* sense so: no és crític */ } };

  function neutral() { setMask(0); setFlash(true); chain = []; }
  // Un so de la seqüència: el fitxer si ja és carregat; si no, la síntesi de reserva. Retorna la durada (s) per encadenar-ne un altre.
  function cue(id, o) {
    const vol = ((A.vol && A.vol[id]) || 1) * ((o && o.vol) || 1); const dur = (o && o.dur) || 0;
    try { if (fsamples && fsamples.play(id, { vol, dur })) return fsamples.duration(id) || A.chainFallbackSeconds; } catch (e) { /* cau a la síntesi */ }
    if (A.fallback[id]) play(A.fallback[id], vol); return A.chainFallbackSeconds;
  }
  function cues(dt, out) {
    for (const ev of out.events) {
      if (ev.type === 'segment' && ev.name === 'walk') { chain = A.chain.slice(); chainWait = 0; }                    // les dues d'intriga SEGUIDES, des de l'inici de la cinemàtica
      else if (ev.type === 'segment' && A.onBlackout.includes(ev.name)) cue(A.short, A.shortOpts);                                  // so curt a cada foscor
      else if (ev.type === 'segment' && ev.name === 'black3') cue(A.boom);                                              // el cop comença amb la darrera foscor; l'escala apareix boomLead s més tard
    }
    if (chain.length) { chainWait -= dt; if (chainWait <= 0) chainWait = cue(chain.shift()); }
  }

  function frame(dt) {
    const s = read();
    const out = finale.update(dt, { x: s.x, z: s.z, feetY: s.feetY, yaw: s.yaw, pitch: s.pitch, doorOpen: sewer.doorState === 'open' });
    if (out.lock) force(out.pose);
    setMask(out.mask); setFlash(out.flashlight);
    if (out.lightScale < 1 && light) light.intensity *= out.lightScale;
    if (garden) { garden.setFinale(out.show, out.fill); garden.setVisible(s.villageVisible || out.shaft); }
    cues(dt, out);
    for (const ev of out.events) {
      if (ev.type === 'rung') play('rung', 0.8);   // (també a la baixada)
      else if (ev.type === 'ready') sewer.setFinaleSeen(true);
    }
    // gronxador + ambient del jardí (només si el jugador és a la superfície del jardí; la distància regula el volum)
    const at = read(); const outdoors = at.feetY > -0.5 && inGarden(at.x, at.z, 0.2);
    for (const ev of swing.update(dt)) {
      const d = Math.hypot(at.x - SWING.x, at.z - SWING.z);
      if (at.feetY > -0.5 && d < SWING.hearRadius) play('creak', ev.amp * (1 - d / SWING.hearRadius) ** 2 * 0.9);
    }
    if (garden) garden.setSwing(swing.angle);
    for (const ev of ambience.update(dt, outdoors && !finale.busy)) play(ev.type, ev.vol);
  }

  return {
    mask: () => maskVal,
    get lastError() { return lastErr; },
    update(dt) {
      try { frame(dt); }
      catch (e) {
        lastErr = e; const was = finale.phase; finale.abort(); neutral();
        try { if (was === 'descend') force({ x: FINALE.climbStart.x, z: FINALE.climbStart.z, eyeY: FINALE.floorY + 1.7, feetY: FINALE.floorY, yaw: FINALE.climbStart.yaw, pitch: 0, level: -1 }); if (was === 'climb') force({ x: MANHOLE.exit.x, z: MANHOLE.exit.z, eyeY: 1.7, feetY: 0, yaw: MANHOLE.exit.yaw, pitch: MANHOLE.exit.pitch, level: 0 }); } catch (e2) { /* res més a fer */ }
        if (typeof console !== 'undefined') console.error('Fase T (seqüència final):', e);
      }
    },
    // Després de carregar una partida: res de màscara ni llanterna apagada; la fase es recalcula des del que s'ha desat.
    reset(pose) { finale.restore(sewer.finaleSeen, pose); neutral(); try { if (garden) garden.setFinale(finale.out.show, 0); } catch (e) { /* res */ } },
  };
}
