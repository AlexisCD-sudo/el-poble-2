// =====================================================================
// THE FORGOTTEN VILLAGE — COL·LECCIONABLES (Fase Z3, dades pures, sense Three.js ni DOM)
// =====================================================================
// Cinc objectes personals de la gent del poble, amagats pel món. Es poden agafar amb E; no serveixen per a cap puzle (només són per
// curiositat i surten a les estadístiques del final). Cap text no té xifres «0».
//   · `cabinet`: dins un dels armaris baixos de les cases (només es veu i es pot agafar amb l'armari obert);
//   · sense `cabinet`: a terra, en un racó fosc (x, z, level, baseY).
// =====================================================================
export const COLLECTIBLES = [
  { id: 'COL-WATCH', kind: 'watch', name: 'Rellotge de pulsera', cabinet: 'A-CAB', yaw: 0.5,
    found: 'Dins l\'armari hi ha un rellotge de pulsera. S\'ha aturat fa molts anys.', hint: 'E - agafar el rellotge de pulsera' },
  { id: 'COL-MEDAL', kind: 'medal', name: 'Medalla d\'or', cabinet: 'B-CAB', yaw: -0.4,
    found: 'Una medalla d\'or amb una cinta vermella, guardada com un tresor.', hint: 'E - agafar la medalla d\'or' },
  { id: 'COL-GLASSES', kind: 'glasses', name: 'Ulleres de vista', cabinet: 'C-CAB2', yaw: 0.2,
    found: 'Unes ulleres de vista, plegades entre la roba. Algú se les va deixar.', hint: 'E - agafar les ulleres' },
  { id: 'COL-CHAIN', kind: 'chain', name: 'Cadena de plata', x: -10.9, z: -26.35, y: -5, level: -1, baseY: -5, yaw: 0.9,
    found: 'Una cadena de plata amb un penjoll. Algú l\'ha perdut en un racó de la cisterna.', hint: 'E - agafar la cadena de plata' },
  { id: 'COL-RING', kind: 'ring', name: 'Anell d\'or', x: 2.4, z: -19.75, y: 0, level: 0, baseY: 0, yaw: 0.3,
    found: 'Un anell d\'or, a l\'ombra de l\'altar, al racó més fosc de l\'església.', hint: 'E - agafar l\'anell d\'or' },
];
export const COLLECTIBLE_IDS = COLLECTIBLES.map((c) => c.id);
