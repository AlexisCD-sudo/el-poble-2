// =====================================================================
// THE FORGOTTEN VILLAGE — ZONES SONORES I MATERIAL DEL TERRA (Fase G, lògica pura: sense Web Audio, sense DOM, sense Three.js)
// =====================================================================
// Dóna, per a una posició (x, z), una alçada dels peus i un nivell, la ZONA sonora (quin ambient toca) i la SUPERFÍCIE (quins passos sonen).
// Les dades surten del que ja existeix: les zones del mapa (`mapData.zones`, amb els interiors a `inside`), l'interior del mausoleu i del campanar.
// Zones: outdoor | house | church | cemetery | underground (cripta i mausoleu) | belfry.   Superfícies: cobble | wood | dirt | gravel | stone | crypt.
// Prioritat: sota terra (cripta) > campanar > mausoleu > interior d'església/casa > cementiri > exterior.
export const ZONE_IDS = ['outdoor', 'house', 'church', 'cemetery', 'underground', 'belfry'];
export const SURFACES = ['cobble', 'wood', 'dirt', 'gravel', 'stone', 'crypt', 'gravelDark'];   // Fase G.4: «gravelDark» = el so de la grava, més fosc (església, cripta i mausoleu)
// Quantitat de reverberació de cada zona (0 = sec, 1 = catedral).
export const ROOM = { outdoor: 0, house: 0.12, church: 0.55, cemetery: 0.04, underground: 0.7, belfry: 0.35 };

const inR = (x, z, r) => x >= r.xMin && x <= r.xMax && z >= r.zMin && z <= r.zMax;

export function createZoneClassifier({ zones, mausoleum, belfry, undergroundBelowY = -0.8, belfryWoodFromY = 6.5 }) {
  const inside = []; const outside = [];
  for (const z of zones) {
    for (const r of z.inside || []) inside.push({ kind: z.kind, r });
    if (z.kind !== 'crypt') for (const r of z.rects) outside.push({ kind: z.kind, r });
  }
  return {
    classify(x, z, feetY = 0, level = 0) {
      if (level < 0 || feetY < undergroundBelowY) return { zone: 'underground', surface: 'gravelDark' };   // Fase G.4: abans 'crypt'
      if (inR(x, z, belfry.tower.interior)) return { zone: 'belfry', surface: feetY >= belfryWoodFromY ? 'wood' : 'stone' };
      if (inR(x, z, mausoleum.interior)) return { zone: 'underground', surface: 'gravelDark' };
      for (const b of inside) {
        if (!inR(x, z, b.r)) continue;
        if (b.kind === 'church') return { zone: 'church', surface: 'gravelDark' };   // Fase G.4: abans 'stone'
        if (b.kind === 'house') return { zone: 'house', surface: 'wood' };
      }
      for (const b of outside) {
        if (!inR(x, z, b.r)) continue;
        if (b.kind === 'cemetery') return { zone: 'cemetery', surface: 'dirt' };
        if (b.kind === 'plaza') return { zone: 'outdoor', surface: 'gravel' };   // Fase G.4: abans 'cobble'
        // Fase G.3/G.4: els «carrers» del mapa (camí d'entrada i carrerons est/oest) són exactament els rectangles que village.js cobreix d'empedrat
        // (buildDecor: plaça, street, eastAlley, westAlley), el mateix material que la plaça. Tot aquest empedrat fa el so de la GRAVA (el que agrada).
        if (b.kind === 'road') return { zone: 'outdoor', surface: 'gravel' };
        if (b.kind === 'forest') return { zone: 'outdoor', surface: 'dirt' };
      }
      return { zone: 'outdoor', surface: 'dirt' };
    },
  };
}
