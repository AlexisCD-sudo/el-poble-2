// =====================================================================
// EL POBLE — REFINAMENT DE TEXTURES (Fase K): més detall i desgast SENSE aplicar cap filtre borrós
// =====================================================================
// Funció pura sobre dades RGBA (Uint8ClampedArray/Array), sense canvas ni three → es prova a Node.
//   1. Ampliació ×`up` amb interpolació bilineal que DONA LA VOLTA (la textura és repetible: no apareixen costures).
//   2. Soroll de «valor» periòdic (també repetible) per a: taques fosques (stains), humitat (damp: verd/blau fred en to baix) i brutícia (grime).
//   3. Gra fi per píxel a la mida nova: evita que l'ampliació es vegi suau/plastificada.
// Determinista (llavor fixa): el mateix resultat a cada càrrega. No toca l'alfa. Retorna { data, w, h }.
// =====================================================================

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Soroll de valor periòdic: reixeta `cells`×`cells` amb valors aleatoris; interpolació suau; dona la volta.
export function noiseGrid(cells, seed) {
  const r = rng(seed); const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = r();
  return (u, v) => { // u, v en [0,1)
    const x = u * cells; const y = v * cells; const x0 = Math.floor(x) % cells; const y0 = Math.floor(y) % cells;
    const x1 = (x0 + 1) % cells; const y1 = (y0 + 1) % cells; let fx = x - Math.floor(x); let fy = y - Math.floor(y);
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = g[y0 * cells + x0] + (g[y0 * cells + x1] - g[y0 * cells + x0]) * fx;
    const b = g[y1 * cells + x0] + (g[y1 * cells + x1] - g[y1 * cells + x0]) * fx;
    return a + (b - a) * fy;
  };
}

export function upscaleWrap(src, w, h, up) {
  const W = w * up; const H = h * up; const out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    const sy = (y + 0.5) / up - 0.5; const y0 = Math.floor(sy); const fy = sy - y0;
    const ya = ((y0 % h) + h) % h; const yb = (ya + 1) % h;
    for (let x = 0; x < W; x++) {
      const sx = (x + 0.5) / up - 0.5; const x0 = Math.floor(sx); const fx = sx - x0;
      const xa = ((x0 % w) + w) % w; const xb = (xa + 1) % w;
      const i00 = (ya * w + xa) * 4; const i10 = (ya * w + xb) * 4; const i01 = (yb * w + xa) * 4; const i11 = (yb * w + xb) * 4;
      const o = (y * W + x) * 4;
      for (let c = 0; c < 4; c++) {
        const t = src[i00 + c] * (1 - fx) + src[i10 + c] * fx; const b = src[i01 + c] * (1 - fx) + src[i11 + c] * fx;
        out[o + c] = t * (1 - fy) + b * fy;
      }
    }
  }
  return { data: out, w: W, h: H };
}

export function refineTexture(src, w, h, cfg) {
  const up = Math.max(1, cfg.up | 0); const base = up === 1 ? { data: Uint8ClampedArray.from(src), w, h } : upscaleWrap(src, w, h, up);
  const { data: d, w: W, h: H } = base; const r = rng(cfg.seed || 1);
  const nStain = noiseGrid(5, (cfg.seed || 1) * 7 + 1); const nStain2 = noiseGrid(11, (cfg.seed || 1) * 7 + 2);
  const nDamp = noiseGrid(4, (cfg.seed || 1) * 7 + 3); const nGrime = noiseGrid(9, (cfg.seed || 1) * 7 + 4);
  for (let y = 0; y < H; y++) {
    const v = y / H;
    for (let x = 0; x < W; x++) {
      const u = x / W; const i = (y * W + x) * 4;
      if (d[i + 3] === 0) continue;
      let k = 1;                                                    // factor de lluminositat
      const s = nStain(u, v) * 0.65 + nStain2(u, v) * 0.35;         // taques grans i mitjanes
      k -= Math.max(0, s - 0.45) * 2 * cfg.stains;
      const g = nGrime(u, v); k -= Math.max(0, g - 0.55) * 2 * cfg.grime; // brutícia en taques petites
      k += (r() * 2 - 1) * cfg.grain;                               // gra fi
      const dm = Math.max(0, nDamp(u, v) - 0.5) * 2 * cfg.damp;     // humitat: baixa el to i el fa fred/verdós
      let R = d[i] * k; let G = d[i + 1] * k; let B = d[i + 2] * k;
      R *= 1 - dm * 0.35; G *= 1 - dm * 0.08; B *= 1 - dm * 0.05;
      d[i] = R; d[i + 1] = G; d[i + 2] = B;
    }
  }
  return base;
}
