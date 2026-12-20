// =====================================================================
// THE FORGOTTEN VILLAGE — ARMARIS OBRIBLES DE LES CASES (Fase S)
// =====================================================================
// Els armaris baixos de les cases (layout.js, tipus 'cabinet': A-CAB, B-CAB, C-CAB1, C-CAB2) es poden obrir i tancar amb E. Per ara són BUITS:
// només es pot obrir, mirar l'interior i tancar. Cap puzle ni cap clau en depèn i l'estat NO es desa (en carregar una partida tornen a estar tancats).
// L'armari gran de dalt (C-U-WARD) té la seva pròpia seqüència (wardrobe.js) i no hi és.
// Lògica pura (sense Three.js ni DOM); les portes les mou main.js amb `progress(id)` i el so s'injecta (`sfx.play`).
import { DOOR_INTERACTION } from './interactions.js';

export const CABINET_TIMING = { openSeconds: 0.7, front: 0.1 };   // front = distància (m) del punt d'interacció davant la cara de l'armari (Fase Z3: gairebé a la cara; amb 0,55 el punt quedava DARRERE del jugador quan era just davant i l'armari no s'obria)
const FACE = { south: [0, 1], north: [0, -1], east: [1, 0], west: [-1, 0] };
export const CABINET_TEXT = { open: 'Obres l\'armari. Està buit.', openFull: 'Obres l\'armari.', close: 'Tanques l\'armari.' };

export function cabinetItems(furniture) { return furniture.filter((q) => q.type === 'cabinet'); }

export function createCabinets({ furniture, sfx = null, isEmpty = () => true, timing = CABINET_TIMING, coneDeg = DOOR_INTERACTION.coneDeg } = {}) {
  const coneCos = Math.cos((coneDeg / 2) * Math.PI / 180);
  const items = cabinetItems(furniture); const state = {}; const msg = { text: '', ttl: 0 };
  const say = (t) => { msg.text = t; msg.ttl = 3; };
  const play = () => { try { return sfx && sfx.play('drawerOpen', { vol: 0.8 }); } catch (e) { return false; } };   // so existent (calaix): la fusta que grinyola
  const targets = [];
  for (const it of items) {
    const f = it.visual.footprint; const n = FACE[it.faces]; const level = it.level || 0;
    const cx = (f.xMin + f.xMax) / 2; const cz = (f.zMin + f.zMax) / 2;
    const half = n[0] === 0 ? (f.zMax - f.zMin) / 2 : (f.xMax - f.xMin) / 2;
    const x = cx + n[0] * (half + timing.front); const z = cz + n[1] * (half + timing.front);   // punt davant les portes
    const st = state[it.id] = { open: false, p: 0 };
    const common = { x, z, range: DOOR_INTERACTION.maxDistance, facing: 0.35, nearFree: 1.1, priority: 0.25, spatial: { maxDistance: DOOR_INTERACTION.maxDistance, coneCos, level, baseY: 0, maxDy: DOOR_INTERACTION.maxDy, nearFree: 1.1 } };
    targets.push({ ...common, id: `CAB-OPEN-${it.id}`, enabled: () => !st.open, prompt: () => 'E - obrir l\'armari', use() { st.open = true; say(isEmpty(it.id) ? CABINET_TEXT.open : CABINET_TEXT.openFull); play(); return null; } });
    targets.push({ ...common, id: `CAB-CLOSE-${it.id}`, enabled: () => st.open, prompt: () => 'E - tancar l\'armari', use() { st.open = false; say(CABINET_TEXT.close); play(); return null; } });
  }
  return {
    targets, ids: items.map((q) => q.id),
    progress: (id) => (state[id] ? state[id].p : 0), isOpen: (id) => !!(state[id] && state[id].open),
    get message() { return msg.ttl > 0 ? msg.text : ''; },
    update(dt) {
      if (!(dt > 0)) return; if (msg.ttl > 0) msg.ttl -= dt;
      for (const st of Object.values(state)) { const goal = st.open ? 1 : 0; if (st.p !== goal) st.p = goal > st.p ? Math.min(1, st.p + dt / timing.openSeconds) : Math.max(0, st.p - dt / timing.openSeconds); }
    },
    reset() { for (const st of Object.values(state)) { st.open = false; st.p = 0; } msg.ttl = 0; },
  };
}
