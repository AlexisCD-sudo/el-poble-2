// =====================================================================
// EL POBLE — FASE I: LECTURA DE DOCUMENTS DEL MÓN (lògica pura, sense DOM ni Three.js)
// =====================================================================
// Un paper del món es llegeix amb E (com la nota de la caixa-pista): s'obre una vista de lectura, E la tanca, i s'hi tanca sola en allunyar-se.
// En llegir-lo es descobreix al registre de documents (player/documents.js), que ja es desa, es carrega i es mostra al menú de pausa:
// NO hi ha cap segon sistema. El paper no es recull ni es gasta (es pot rellegir al lloc).
// =====================================================================
import { DOOR_INTERACTION } from './interactions.js';

export function createReader(defs = [], { onRead } = {}) {
  const byId = new Map(defs.map((d) => [d.id, d]));
  let openId = null;
  return {
    defs,
    isOpen: () => openId !== null,
    current: () => (openId ? byId.get(openId) : null),
    open(id) {
      if (!byId.has(id)) return false;
      openId = id; if (onRead) onRead(id);
      return true;
    },
    close() { const was = openId !== null; openId = null; return was; },
    // Es tanca sola si el jugador s'allunya del paper (p. ex. camina enrere).
    update(px, pz) {
      if (!openId) return;
      const d = byId.get(openId);
      if (Math.hypot(px - d.interact.x, pz - d.interact.z) > (d.closeDistance || 2.8)) openId = null;
    },
  };
}

// Objectius d'interacció (el mateix format que els de puzzle.js): proximitat, mirada, mateix pis i cap paret pel mig.
export function readTargets(reader, coneCos) {
  return reader.defs.map((d) => ({
    id: `READ-${d.id}`, x: d.interact.x, z: d.interact.z, range: d.interact.range, facing: d.interact.facing, priority: 0.3, nearFree: 1.1,
    spatial: { maxDistance: d.interact.range, nearFree: 1.1, coneCos, level: 0, baseY: 0, maxDy: DOOR_INTERACTION.maxDy },
    prompt: () => (reader.current() && reader.current().id === d.id ? 'E - tancar la lectura' : d.prompt),
    use: () => { reader.open(d.id); return { read: d.id }; },
  }));
}
