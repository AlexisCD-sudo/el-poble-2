// Xifres dibuixades píxel a píxel (3x5), per als dos taulers de la cabana (Fase V).
// La font del joc escriu les xifres en romà i el zero és buit; aquí necessitem xifres àrabs de veritat (el puzle ho exigeix), així que
// es dibuixen com a gràfics (no és text de font): cada xifra és una màscara de 3 columnes × 5 files.
const G = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111', '_': '000000000000111',
};
// Dibuixa `str` amb la cantonada superior esquerra a (x, y); `s` = mida del píxel; retorna l'amplada. `ctx` = context 2D.
export function drawDigits(ctx, str, x, y, s, color) {
  ctx.fillStyle = color; let cx = x;
  for (const ch of String(str)) { const m = G[ch]; if (m) { for (let i = 0; i < 15; i++) if (m[i] === '1') ctx.fillRect(cx + (i % 3) * s, y + Math.floor(i / 3) * s, s, s); } cx += 4 * s; }
  return cx - x - s;
}
export const digitsWidth = (str, s) => Math.max(0, String(str).length * 4 * s - s);
