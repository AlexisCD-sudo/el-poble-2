// =====================================================================
// THE FORGOTTEN VILLAGE — DETECTOR D'ESDEVENIMENTS SONORS (Fase G, lògica pura)
// =====================================================================
// Observa l'estat que ja existeix (portes, contenidors, inventari, porta secreta, reixa) i diu quins sons toquen quan canvia. NO modifica res
// de les mecàniques (puzzle.js, portes, desats...). `rebase()` memoritza l'estat actual sense emetre res: s'usa en carregar una partida
// (restore no emet esdeveniments) perquè mai no soni una porta «que s'obre» només perquè s'ha carregat una partida.
// Retorna noms de so lògics: { name, vol? }. El mapa nom → so real és a audioSystem.js.
// containerKinds: id de contenidor → 'drawer' | 'lid' (de KEYS.reveal).
export function createTriggerWatcher(game, { secretKeys = [], containerKinds = {} } = {}) {
  let prev = null;
  const read = () => {
    const hs = {}; for (const [id, hd] of Object.entries(game.houseDoors || {})) hs[id] = hd.state;
    const cs = {}; for (const [id, c] of Object.entries(game.containers || {})) cs[id] = !!c.isOpen();
    return {
      church: !!game.churchDoor.isOpen(), houses: hs, containers: cs,
      items: new Set(game.inventory.list().map((i) => i.id)),
      secret: game.secretDoor.state, inserted: secretKeys.filter((k) => game.secretDoor.isInserted(k)).length,
      gate: game.cemeteryGate ? game.cemeteryGate.state : 'closed',
    };
  };
  return {
    rebase() { prev = read(); },
    poll() {
      const cur = read(); const out = [];
      if (!prev) { prev = cur; return out; }
      if (cur.church !== prev.church) out.push({ name: cur.church ? 'churchDoorOpen' : 'churchDoorShut' });
      for (const id of Object.keys(cur.houses)) {
        const a = prev.houses[id]; const b = cur.houses[id]; if (a === b) continue;
        if (b === 'opening') out.push({ name: 'houseDoorOpen' });
        else if (b === 'closing') out.push({ name: 'houseDoorClose' });
        else if (b === 'closed' && a === 'closing') out.push({ name: 'houseDoorShut' });
      }
      for (const id of Object.keys(cur.containers)) if (id in prev.containers && cur.containers[id] !== prev.containers[id]) out.push({ name: containerKinds[id] === 'drawer' ? 'drawerOpen' : 'chestOpen', id });   // Fase O: el MATEIX so en obrir i en tancar
      for (const id of cur.items) if (!prev.items.has(id)) out.push({ name: 'pickup', id });
      if (cur.inserted > prev.inserted) out.push({ name: 'keyInsert' });
      if (cur.secret !== prev.secret && cur.secret === 'opening') out.push({ name: 'secretDoor' });
      if (cur.gate !== prev.gate && cur.gate === 'opening') out.push({ name: 'gateOpen' });
      prev = cur; return out;
    },
  };
}
