// Previsualització de les textures noves (Fase M) sense navegador: escriu PPM (RGB) en mosaic 2x2 per veure costures.
// Ús: node tools/preview-textures.js <carpeta de sortida>   (després es converteixen a PNG amb Python/PIL)
import fs from 'node:fs';
import path from 'node:path';
import { PAINTERS_V2, SIZES_V2 } from '../src/world/materialArt.js';
import { refineTexture } from '../src/world/textureRefine.js';
import { REFINE } from '../src/world/artDirection.js';

const out = process.argv[2] || '.';
fs.mkdirSync(out, { recursive: true });
const REF = { facade: 'facade', stone: 'stone', roof: 'roof', wood: 'wood', dirt: 'dirt' };
const stats = {};
for (const [name, paint] of Object.entries(PAINTERS_V2)) {
  const s = SIZES_V2[name]; const d = new Uint8ClampedArray(s * s * 4);
  const px = (x, y, hex, a = 1) => { x = ((Math.floor(x) % s) + s) % s; y = ((Math.floor(y) % s) + s) % s; const i = (y * s + x) * 4; d[i] = (hex >> 16) & 255; d[i + 1] = (hex >> 8) & 255; d[i + 2] = hex & 255; d[i + 3] = 255 * a; };
  paint(px, s, s);
  let tex = { data: d, w: s, h: s };
  const rk = REF[name]; if (rk && process.argv[3] === 'refine') tex = refineTexture(d, s, s, { ...REFINE[rk], up: 1 });
  let m = [0, 0, 0]; for (let i = 0; i < tex.w * tex.h; i++) for (let c = 0; c < 3; c++) m[c] += tex.data[i * 4 + c];
  stats[name] = m.map((v) => Math.round(v / (tex.w * tex.h)));
  const T = 2; const W = tex.w * T; const buf = Buffer.alloc(W * W * 3);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = ((y % tex.h) * tex.w + (x % tex.w)) * 4; const o = (y * W + x) * 3; buf[o] = tex.data[i]; buf[o + 1] = tex.data[i + 1]; buf[o + 2] = tex.data[i + 2]; }
  fs.writeFileSync(path.join(out, name + '.ppm'), Buffer.concat([Buffer.from(`P6 ${W} ${W} 255\n`), buf]));
}
console.log(JSON.stringify(stats));
