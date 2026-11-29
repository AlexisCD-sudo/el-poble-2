// =====================================================================
// THE FORGOTTEN VILLAGE — TAPA DE L'ARCA DE LA CASA EST (Fase H, geometria pura, sense Three.js)
// =====================================================================
// PROBLEMA (Fase C): la frontissa era a x = f.xMax (la cara interior de la paret est de la casa, x = 11,6) i la tapa girava 95°. Una tapa vertical
// té un gruix d'11,5 cm que, en girar, va cap a +x: tota la tapa quedava DINS de la paret i «desapareixia» en obrir-se.
// SOLUCIÓ: la frontissa se separa de la paret `setback` (gruix + marge); la tapa mesura `w − setback` i un llistó fix de l'arca omple la vora del darrere
// (a l'alçada de la vora, perquè la tapa en girar no el travessi); l'obertura màxima és de 90°, amb la tapa dreta a 1,5 cm de la paret.
export const CHEST_LID = {
  rimY: 0.4,            // alçada de la vora de l'arca (= pivot)
  thickness: 0.115,     // gruix de la tapa (tauler 0,07 + bombat 0,04 + 5 mm de marge del bombat)
  setback: 0.13,        // distància frontissa ↔ cara de la paret (≥ gruix + marge)
  openDeg: 90,
  wallClearance: 0.012, // mínim lliure entre la tapa oberta i la paret
};

// Extensions MÓN de la tapa (en x i y) per a una arca amb empremta `f` i oberta `p` (0..1). Retorna les 4 cantonades del perfil (x, y) de la tapa.
export function lidProfile(f, p, L = CHEST_LID) {
  const w = f.xMax - f.xMin - L.setback;                 // llargada de la tapa
  const px = f.xMax - L.setback; const py = L.rimY;      // pivot (món)
  const th = -p * (L.openDeg * Math.PI) / 180; const c = Math.cos(th); const s = Math.sin(th);
  const pts = [[-w, 0], [0, 0], [0, L.thickness], [-w, L.thickness]];
  return pts.map(([x, y]) => [px + x * c - y * s, py + x * s + y * c]);
}
