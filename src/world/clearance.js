// =====================================================================
// THE FORGOTTEN VILLAGE — SEPARACIÓ DELS OBJECTES DE FORA RESPECTE A LES PARETS (Fase S2)
// =====================================================================
// Les façanes tenen relleus: sòcol de 7 cm (0,55–0,6 m d'alt), blocs de pedra de 4 cm als murs i porticons de 12 cm. Un banc o una caixa enganxats a la paret (buits de 0 cm al layout)
// hi entren visualment («solapament»). layout.js està protegit, així que no es mou el col·lisionador: només es desplaça el DIBUIX (un pam, 9 cm) cap a fora de la paret.
// Lògica pura: `wallClearanceShift(footprint, solids)` → {dx, dz}.
export const WALL_CLEARANCE = 0.09;   // m: més que el relleu més gruixut de la base (sòcol 0,07)
export const CLEARANCE_TYPES = ['bench', 'crate'];

const EPS = 1e-3;
export function wallClearanceShift(fp, solids, clearance = WALL_CLEARANCE) {
  let west = 0; let east = 0; let north = 0; let south = 0;   // desplaçament màxim necessari en cada sentit (valors positius)
  for (const s of solids) {
    const gx = Math.max(fp.xMin - s.xMax, s.xMin - fp.xMax); const gz = Math.max(fp.zMin - s.zMax, s.zMin - fp.zMax);
    const gap = Math.max(gx, gz); if (gap < -EPS || gap >= clearance - EPS) continue;   // solapament franc (volgut) o ja prou lluny: no es toca
    if (gx >= gz) { if (fp.xMax <= s.xMin + EPS) west = Math.max(west, clearance - gap); else east = Math.max(east, clearance - gap); }
    else if (fp.zMax <= s.zMin + EPS) north = Math.max(north, clearance - gap); else south = Math.max(south, clearance - gap);
  }
  const r = (v) => Math.round(v * 1e4) / 1e4;
  return { dx: r(east - west), dz: r(south - north) };
}
export const rectsOf = (list) => list.map((o) => o.visual && o.visual.footprint).filter((f) => f && f.type === 'rect');
