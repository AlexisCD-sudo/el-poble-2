// =====================================================================
// THE FORGOTTEN VILLAGE — LÒGICA DELS COL·LECCIONABLES (Fase Z3, pura: sense Three.js ni DOM)
// =====================================================================
// Objectius d'interacció (E) per agafar els objectes, estat «trobats» (desable) i missatge del HUD.
// Els dels armaris només es poden agafar amb l'armari obert (`isCabinetOpen(id)`); els de terra, des de prop.
import { DOOR_INTERACTION } from './interactions.js';

export function createCollectibles({ defs, cabinetPoint = () => null, isCabinetOpen = () => false, onFound = () => {} } = {}) {
  const found = new Set(); const order = []; const msg = { text: '', ttl: 0 };
  const coneCos = Math.cos((DOOR_INTERACTION.coneDeg / 2) * Math.PI / 180);
  const say = (t) => { msg.text = t; msg.ttl = 4; };
  const targets = defs.map((c) => {
    const inCab = !!c.cabinet; const p = inCab ? cabinetPoint(c.cabinet) : { x: c.x, z: c.z };
    return {
      id: `COLLECT-${c.id}`, x: p ? p.x : 0, z: p ? p.z : 0, range: inCab ? DOOR_INTERACTION.maxDistance : 1.5, facing: 0.35, nearFree: 1.1, priority: 0.6,
      spatial: { maxDistance: inCab ? DOOR_INTERACTION.maxDistance : 1.5, coneCos, level: inCab ? 0 : c.level, baseY: inCab ? 0 : c.baseY, maxDy: inCab ? DOOR_INTERACTION.maxDy : 0.6, nearFree: 1.1 },
      enabled: () => !found.has(c.id) && (!inCab || isCabinetOpen(c.cabinet)),
      prompt: () => c.hint,
      use() { api.collect(c.id); return null; },
    };
  });
  const api = {
    targets,
    isFound: (id) => found.has(id),
    count: () => found.size, total: () => defs.length,
    collect(id) {
      const c = defs.find((q) => q.id === id); if (!c || found.has(id)) return false;
      found.add(id); order.push(id); say(`${c.found} (${found.size} de ${defs.length})`); try { onFound(c); } catch (e) { /* visual opcional */ } return true;
    },
    snapshot: () => order.slice(),
    restore(ids) { found.clear(); order.length = 0; for (const id of ids) if (defs.some((q) => q.id === id) && !found.has(id)) { found.add(id); order.push(id); } msg.ttl = 0; },
    get message() { return msg.ttl > 0 ? msg.text : ''; },
    update(dt) { if (dt > 0 && msg.ttl > 0) msg.ttl -= dt; },
  };
  return api;
}
