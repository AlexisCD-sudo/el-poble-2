// =====================================================================
// EL POBLE — MATERIALS I TEXTURES (Fase M): pintors nous de pedra, teulada, fusta, terra i metall, amb tots els paràmetres a un sol lloc
// =====================================================================
// Pur (cap import de three, cap DOM): cada pintor rep `px(x, y, 0xRRGGBB, alfa)` com els de village.js i és determinista (llavor fixa).
// Només s'usen quan la direcció artística nova és activa (`?art=legacy` torna als pintors antics de village.js).
// Criteris: conservar la PALETA del poble (els tons base són els dels pintors antics), afegir varietat DINS de cada peça (carreu, teula, post),
// sense soroll exagerat; sense brillantor (només Lambert). Les textures es poden repetir en mosaic sense costures (les coordenades donen la volta).
// Resolució: 128 px per rajola de pedra/teulada (4 m → 32 px/m, el doble que abans) i 64 px per a fusta, terra i metall.
// =====================================================================
import { rng, noiseGrid } from './textureRefine.js';

const clamp8 = (v) => Math.max(0, Math.min(255, Math.round(v)));
export function shade(hex, f) { return (clamp8(((hex >> 16) & 255) * f) << 16) | (clamp8(((hex >> 8) & 255) * f) << 8) | clamp8((hex & 255) * f); }
export function mix(a, b, t) { const c = (s) => clamp8(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (c(16) << 16) | (c(8) << 8) | c(0); }
const jit = (hex, amt, r) => shade(hex, 1 + (r() * 2 - 1) * amt);
const pick = (arr, r) => arr[Math.floor(r() * arr.length)];
const TAU = Math.PI * 2;
const smooth = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };   // 0→1 sense vora dura
const wrap = (v, n) => ((v % n) + n) % n;

// ---------------------------------------------------------------------
// PARÀMETRES (paleta i quantitats). Els tons són els dels pintors antics (pedra 0x9c8f76…, teula 0x7a4332…, fusta 0x5a3d26…, terra 0x6a6050).
// ---------------------------------------------------------------------
export const MAT = {
  stone: {
    tones: [0x9c8f76, 0xb0a283, 0xa59878, 0x8a7f6a, 0xbaac8c, 0x7a7566, 0x948a78, 0xa3987f],
    mortar: 0x4d483c, mortarLight: 0x6b6555, courseH: [11, 14], blockW: [18, 40],   // en píxels d'una rajola de 64 (s'escalen)
    damp: 0x5f6a55, gain: 1.2,    // guany de la cara dels carreus: compensa el morter fosc perquè la mitjana de color segueixi sent la de la pedra antiga (~0x9c8f76)
  },
  // FAÇANA (Fase M.1): parets de cases i església. Gris pedra natural, llis i discret: SENSE carreus, filades ni juntes de morter (a diferència de `stone`,
  // que es conserva per a sòcols, cantoneres, cornises, marcs, murs especials, pous i paviments). Pedra antiga arrebossada o treballada amb l'eina.
  facade: {
    base: 0x979695,            // gris pedra neutre (cap marró ni blau): els tints de cada edifici (st.wall) hi apliquen la seva calidesa o fredor
    worn: 0x8a8883,            // zones de desgast (arrebossat perdut): un gris una mica més càlid i fosc
    damp: 0x6a706b,            // humitat: gris verdós apagat
    tone: 0.10, fine: 0.06, trowel: 0.04, grain: 0.03,   // amplituds (fracció de la lluminositat): to a gran escala, gra mitjà, marques horitzontals de l'eina, gra per píxel
    pits: 0.005, chips: 0.003,                             // petites irregularitats de superfície (porus foscos i petites estelles clares), fracció de píxels
  },
  roof: {
    tones: [0x7a4332, 0x8a5038, 0x6d3a2b, 0x93573c, 0x5f3328],
    bleached: 0xa0694c, soot: 0x4a2a22, moss: 0x5a5a38, lichen: 0x8d8f78,
    rowH: 14, tileW: [14, 18],                                                       // píxels d'una rajola de 128
  },
  wood: {
    // nova (clara), envellida (grisa) i molt deteriorada (fosca i humida): proporció aproximada 25 / 50 / 25 %
    tiers: [{ w: 0.25, tones: [0x6c4a2c, 0x74502f, 0x684528] }, { w: 0.5, tones: [0x5a3d26, 0x634329, 0x5d4029, 0x57432f] }, { w: 0.25, tones: [0x362719, 0x30231a, 0x3b2c1d] }],
    plankW: [9, 14], nail: 0x1d1610, moss: 0x4a5230,
  },
  dirt: { base: 0x6a6050, tones: [0x6a6050, 0x5e5546, 0x74695a, 0x544c3e], pebble: 0x8c8268, dark: 0x3a352a, damp: 0x45402f, straw: 0x6f6550 },
  metal: { base: 0xe6e3de, rust: [0xb86a3c, 0x9a552e, 0x7a4426], rustAmount: 0.36, soot: 0x6d6a66 },   // base molt clara: el color final el dona el tint de cada peça
};

// Soroll periòdic de dues escales (repetible) -> valor 0..1
function makeNoise(seed, c1 = 4, c2 = 9) { const a = noiseGrid(c1, seed); const b = noiseGrid(c2, seed + 91); return (x, y, w, h) => { const u = wrap(x, w) / w; const v = wrap(y, h) / h; return a(u, v) * 0.65 + b(u, v) * 0.35; }; }   // wrap: les coordenades negatives (peces que donen la volta) no poden trencar el soroll

// ---------------------------------------------------------------------
// PEDRA: filades de carreus de mida variable, junts de morter visibles, tons per carreu, humitat que regalima des dels junts i pols de desgast
// ---------------------------------------------------------------------
export function paintStoneV2(px, w, h) {
  const P = MAT.stone; const s = w / 64; const r = rng(1101); const n1 = makeNoise(11, 6, 14); const n2 = makeNoise(12, 3, 7);
  // 1) Alçades de filada: es reparteixen perquè sumin exactament h (la textura es repeteix sense salt)
  const rows = []; let acc = 0; const lo = Math.round(P.courseH[0] * s); const hi = Math.round(P.courseH[1] * s);
  while (acc < h) { let rh = lo + Math.floor(r() * (hi - lo + 1)); if (h - acc - rh < lo) rh = h - acc; rows.push(rh); acc += rh; }
  let y0 = 0;
  for (let ri = 0; ri < rows.length; ri++) {
    const rh = rows[ri]; let x = -Math.floor(r() * 20 * s); const blocks = [];
    while (x < w) { const bw = Math.round((P.blockW[0] + r() * (P.blockW[1] - P.blockW[0])) * s); blocks.push([x, bw]); x += bw; }
    // l'últim carreu s'ajusta perquè la fila encaixi amb la volta (x = w + x0)
    const first = blocks[0][0]; const last = blocks[blocks.length - 1]; last[1] = (w + first) - last[0]; if (last[1] < 8 * s) { blocks.pop(); blocks[blocks.length - 1][1] += last[1]; }
    for (const [bx, bw] of blocks) {
      const base = jit(pick(P.tones, r), 0.07, r); const wet = r() < 0.18 ? 0.35 + r() * 0.3 : 0; const dark = r() < 0.12 ? 0.82 : 1;
      const cut = Math.max(1, Math.round(s * 1.5));                           // gruix del junt de morter (≈ 5 cm)
      for (let yy = 0; yy < rh; yy++) for (let xx = 0; xx < bw; xx++) {
        const X = bx + xx; const Y = y0 + yy; let c;
        if (yy < cut || xx < cut) { c = mix(P.mortar, P.mortarLight, ((X * 7 + Y * 3) % 5) === 0 ? 0.55 : r() * 0.25); }      // junt amb grans de morter
        else {
          const fx = xx / bw; const fy = yy / rh; const bulge = 1 - 0.16 * (Math.abs(fx - 0.5) * 2) ** 2 - 0.14 * (Math.abs(fy - 0.5) * 2) ** 2;   // carreu lleugerament bombat
          let f = bulge * dark * P.gain * (0.93 + n1(X, Y, w, h) * 0.14);
          if (yy < cut + Math.ceil(s)) f *= 1.13;                              // vora superior il·luminada
          else if (yy > rh - 1 - Math.ceil(s)) f *= 0.8;                       // vora inferior en ombra
          if (xx > bw - 1 - Math.ceil(s)) f *= 0.88;
          c = shade(base, f);
          if (wet) { const streak = Math.max(0, 1 - yy / (rh * 0.9)) * (0.5 + 0.5 * n2(X, Y, w, h)); c = mix(c, P.damp, Math.min(0.55, wet * streak)); }   // humitat des del junt de dalt
          const g = r(); if (g < 0.028) c = shade(c, 0.8); else if (g > 0.985) c = shade(c, 1.12);                                                          // porus i grans
        }
        px(X, Y, c);
      }
      // escrostonades a les cantonades i una esquerda ocasional
      if (r() < 0.35) { const cx = bx + (r() < 0.5 ? cut : bw - 2); const cy = y0 + cut + Math.floor(r() * 2); for (let k = 0; k < 3; k++) px(cx + k * (cx === bx + cut ? 1 : -1), cy + (k % 2), mix(P.mortar, base, 0.3)); }
      if (r() < 0.14) { let cx = bx + 3 * s + r() * (bw - 6 * s); let cy = y0 + cut + 1; for (let k = 0; k < rh - 3; k++) { px(cx, cy, shade(base, 0.55)); cy += 1; cx += (r() - 0.5) * 1.6; } }
    }
    y0 += rh;
  }
}

// Soroll periòdic ANISOTROP: les taques són `mx` vegades més estretes en X i `my` vegades en Y que a makeNoise (mx/my enters → continua sent repetible).
function makeNoiseA(seed, cells, mx, my) { const n = noiseGrid(cells, seed); return (x, y, w, h) => n((wrap(x, w) / w * mx) % 1, (wrap(y, h) / h * my) % 1); }

// ---------------------------------------------------------------------
// FAÇANA (Fase M.1): pedra antiga arrebossada. Superfície contínua i discreta, sense cap línia dibuïda: només variacions suaus de to, gra fi, marques
// horitzontals molt tènues de l'eina, regalims verticals i taques d'humitat difuses, zones de desgast i petits porus/estelles. Cap vora dura.
// ---------------------------------------------------------------------
export function paintFacade(px, w, h) {
  const P = MAT.facade; const r = rng(1201);
  const nTone = makeNoise(201, 3, 8); const nWorn = makeNoise(202, 2, 5); const nDamp = makeNoise(203, 3, 6); const nFine = makeNoise(206, 16, 32);
  const nStreak = makeNoiseA(204, 8, 5, 1); const nTrowel = makeNoiseA(205, 8, 1, 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let f = 1 + (nTone(x, y, w, h) - 0.5) * P.tone + (nFine(x, y, w, h) - 0.5) * P.fine + (nTrowel(x, y, w, h) - 0.5) * P.trowel + (r() - 0.5) * P.grain;
    let c = shade(P.base, f);
    const wv = nWorn(x, y, w, h); c = mix(c, shade(P.worn, f), 0.22 * smooth((wv - 0.45) / 0.35));            // desgast: l'arrebossat perdut deixa veure un gris una mica més fosc i càlid
    const st = nStreak(x, y, w, h); const d = nDamp(x, y, w, h) * 0.85 + st * 0.15;
    const dm = smooth((d - 0.42) / 0.38); c = mix(shade(c, 1 - 0.07 * dm), P.damp, 0.18 * dm);                                       // taques d'humitat difuses (regalims verticals inclosos)
    c = shade(c, 1 - 0.04 * smooth((st - 0.6) / 0.3));                                                                                    // regalim fi
    const q = r(); if (q < P.pits) c = shade(c, 0.8); else if (q > 1 - P.chips) c = shade(c, 1.1);                      // porus i estelles
    px(x, y, c);
  }
}

// ---------------------------------------------------------------------
// TEULADA: teules de tons i amplades variables, vora alta, ombra sota la teula, algunes esvorancades, deslluïdes per sol o sutjades, amb molsa i líquen
// ---------------------------------------------------------------------
export function paintRoofV2(px, w, h) {
  const P = MAT.roof; const s = w / 128; const r = rng(1123); const nz = makeNoise(23, 5, 11);
  const nRows = Math.round(h / (P.rowH * s));
  for (let ri = 0; ri < nRows; ri++) {
    const rowY0 = Math.floor(ri * h / nRows); const rowH = Math.floor((ri + 1) * h / nRows) - rowY0;   // les files sumen exactament h (sense files sense pintar)
    const sag = ri % 2 ? Math.round(2 * s) : 0; let x = -Math.floor(r() * 10 * s) - sag; const tiles = [];
    while (x < w) { const tw = Math.round((P.tileW[0] + r() * (P.tileW[1] - P.tileW[0])) * s); tiles.push([x, tw]); x += tw; }
    const last = tiles[tiles.length - 1]; last[1] = (w + tiles[0][0]) - last[0]; if (last[1] < 8 * s) { tiles.pop(); tiles[tiles.length - 1][1] += last[1]; }
    for (const [tx, tw] of tiles) {
      let base = jit(pick(P.tones, r), 0.06, r); const k = r();
      if (k < 0.12) base = mix(base, P.bleached, 0.5); else if (k < 0.2) base = mix(base, P.soot, 0.55);       // deslluïda pel sol / sutjada
      const broken = r() < 0.07; const moss = (ri > 1 && r() < 0.07) ? 0.3 + r() * 0.3 : 0; const lichen = r() < 0.06;
      const cornerX = r() < 0.5 ? 0 : tw - 1;
      for (let y = 0; y < rowH; y++) for (let x2 = 0; x2 < tw; x2++) {
        const X = tx + x2; const Y = rowY0 + y; const fx = x2 / tw;
        const pan = 0.86 + 0.22 * Math.sin(fx * Math.PI);                                                          // teula corba: centre més clar
        let f = pan * (0.94 + nz(X, Y, w, h) * 0.12);
        if (y < Math.ceil(2 * s)) f *= 1.15; else if (y >= rowH - Math.ceil(3 * s)) f *= 0.5;                      // vora alta clara, ombra sota la teula
        if (x2 === 0 || x2 === tw - 1) f *= 0.72;                                                                   // junta lateral
        let c = shade(base, f);
        if (broken && Math.abs(x2 - cornerX) + (rowH - 1 - y) < 5 * s) c = shade(P.soot, 0.5 + r() * 0.2);        // racó esvorancat: es veu la fusta de sota
        if (moss && y > 2 * s && y < rowH - 3 * s && r() < moss * (0.4 + 0.6 * nz(X + 40, Y, w, h))) c = mix(c, P.moss, 0.55);
        if (lichen && r() < 0.06) c = mix(c, P.lichen, 0.6);
        px(X, Y, c);
      }
    }
  }
}

// ---------------------------------------------------------------------
// FUSTA: posts verticals de ample variable, cadascuna NOVA, ENVELLIDA o MOLT DETERIORADA; vetes ondulades, nusos, juntes de topall, claus, esquerdes i humitat
// ---------------------------------------------------------------------
const TIER_CYCLE = [1, 0, 1, 2];   // índexs de MAT.wood.tiers: envellida 50 %, nova 25 %, molt deteriorada 25 %
export function paintWoodV2(px, w, h) {
  const P = MAT.wood; const s = w / 64; const r = rng(1137); const nz = makeNoise(37, 4, 10);
  const planks = []; let x = 0; const lo = Math.round(P.plankW[0] * s); const hi = Math.round(P.plankW[1] * s);
  while (x < w) { let pw = lo + Math.floor(r() * (hi - lo + 1)); if (w - x - pw < lo) pw = w - x; planks.push([x, pw]); x += pw; }
  const cycleStart = Math.floor(r() * TIER_CYCLE.length);
  for (const [px0, pw] of planks) {
    const tier = TIER_CYCLE[(planks.findIndex((q) => q[0] === px0) + cycleStart) % TIER_CYCLE.length];   // estat de la post: cicle fix (nova / envellida / molt deteriorada) amb inici aleatori → sempre hi ha els tres
    const base = jit(pick(P.tiers[tier].tones, r), 0.05, r);
    const cutY = r() < 0.4 ? Math.floor(r() * h) : -1; const knotX = 2 + Math.floor(r() * (pw - 4)); const knotY = Math.floor(r() * h); const hasKnot = r() < 0.5;
    const split = tier === 2 && r() < 0.6 ? px0 + 2 + Math.floor(r() * (pw - 4)) : -1; const phase = r() * 6.28; const kv = 1 + Math.floor(r() * 2);   // ones de la veta: nombre ENTER de cicles per alçada de rajola → repetible sense costura vertical
    for (let xx = 0; xx < pw; xx++) {
      for (let y = 0; y < h; y++) {
        const X = px0 + xx; let f = 1;
        const edge = xx === 0 ? 0.42 : xx === 1 ? 1.2 : xx === pw - 1 ? 0.8 : 1;                                    // junta fosca i vora clara
        const vein = Math.sin((xx * 1.9 + Math.sin(y * TAU * kv / h + phase) * 2.4) * (tier === 0 ? 1.3 : 0.95) + phase);   // vetes ondulades
        f *= edge * (0.9 + 0.07 * vein + (nz(X, y, w, h) - 0.5) * 0.12);
        if (tier === 1) f *= 0.96 + 0.06 * Math.sin(y * TAU * 9 / h + xx);                                                  // porus de la fusta envellida
        let c = shade(base, f);
        if (tier === 1) c = mix(c, 0x62594a, 0.07);                                                                 // grisor de la intempèrie
        if (tier === 2) { const dmp = nz(X + 20, y + 33, w, h); if (dmp > 0.5) c = mix(c, 0x1f1c14, Math.min(0.6, (dmp - 0.5) * 2.2)); if (r() < 0.025) c = P.moss; }
        if (X === split) c = shade(P.nail, 1.1);                                                                    // esquerda longitudinal
        if (y === cutY) c = shade(P.nail, 1.4);                                                                     // junta de topall
        if (y === (cutY + 1) % h && cutY >= 0) c = shade(base, 1.18);
        px(X, y, c);
      }
    }
    if (hasKnot) { const kx = px0 + knotX; for (const [dx, dy, f] of [[0, 0, 0.35], [1, 0, 0.45], [0, 1, 0.5], [-1, 0, 0.7], [0, -1, 0.7], [1, 1, 0.75], [-1, 1, 0.8], [2, 0, 0.85]]) px(kx + dx, knotY + dy, shade(base, f)); }
    if (r() < 0.45) for (const yy of [2, h - 3]) px(px0 + Math.floor(pw / 2), yy, P.nail);                           // claus
  }
}

// ---------------------------------------------------------------------
// TERRA: base apagada amb terrossos, còdols amb ombra, taques d'humitat fosques, palla i brutícia fina
// ---------------------------------------------------------------------
export function paintDirtV2(px, w, h) {
  const P = MAT.dirt; const s = w / 64; const r = rng(1151); const nz = makeNoise(51, 3, 8); const buf = new Int32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = nz(x, y, w, h); buf[y * w + x] = mix(shade(P.base, 0.9 + v * 0.2), v > 0.62 ? P.damp : P.base, Math.max(0, (v - 0.55) * 1.8)); }
  const put = (x, y, c) => { buf[wrap(Math.floor(y), h) * w + wrap(Math.floor(x), w)] = c; };
  for (let i = 0; i < 150 * s * s; i++) { const cx = r() * w; const cy = r() * h; const cw = 2 + Math.floor(r() * 4 * s); const ch = 1 + Math.floor(r() * 3 * s); const c = pick(P.tones, r); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) put(cx + x, cy + y, c); }
  for (let i = 0; i < 26 * s * s; i++) { const x = r() * w; const y = r() * h; const sz = 1 + Math.floor(r() * 1.8 * s); for (let a = 0; a < sz; a++) for (let b = 0; b < sz; b++) put(x + a, y + b, jit(P.pebble, 0.1, r)); put(x + sz, y + sz, 0x4a4435); put(x, y + sz, 0x4a4435); }   // còdols amb ombra
  for (let i = 0; i < 40 * s * s; i++) put(r() * w, r() * h, P.dark);
  for (let i = 0; i < 6 * s * s; i++) { const x = r() * w; const y = r() * h; const a = r() * 6.28; for (let k = 0; k < 3 + s * 2; k++) put(x + Math.cos(a) * k, y + Math.sin(a) * k, P.straw); }   // palla
  for (let i = 0; i < w * h; i++) px(i % w, Math.floor(i / w), buf[i]);
}

// ---------------------------------------------------------------------
// METALL (ferro): base clara (el color de cada peça el dona el tint), regalims verticals d'òxid, taques d'òxid, picat i ratllades
// ---------------------------------------------------------------------
export function paintMetal(px, w, h) {
  const P = MAT.metal; const r = rng(1163); const nz = makeNoise(63, 4, 9); const nz2 = makeNoise(64, 2, 14);
  const colDrip = []; for (let x = 0; x < w; x++) colDrip.push(r() < 0.2 ? 0.4 + r() * 0.6 : 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let f = 0.9 + (nz(x, y, w, h) - 0.5) * 0.22; let c = shade(P.base, f);
    const rust = nz2(x, y, w, h) - (1 - P.rustAmount) + colDrip[x] * 0.18 * (1 - y / h);                       // més òxid a dalt dels regalims
    if (rust > 0.5 - 0.5) { const t = Math.min(1, Math.max(0, rust * 3)); c = mix(c, pick(P.rust, r), Math.min(0.85, t)); }
    if (r() < 0.018) c = shade(c, 0.6);                                                                         // picat
    px(x, y, c);
  }
  for (let i = 0; i < 6; i++) { const x = r() * w; const y = r() * h; const l = 4 + Math.floor(r() * 8); for (let k = 0; k < l; k++) px(x + k, y + k * 0.3, shade(P.base, 1.05)); }   // ratllades clares
}

// ---------------------------------------------------------------------
// EMPEDRAT: passada d'envelliment sobre el pintor existent (paintCobble, a village.js): taques d'humitat fresca i fosca, molsa a les juntes humides,
// zones polides pel pas i brutícia a les juntes. Soroll de baixa freqüència (periòdic) → trenca la repetició de la rajola de 8 m.
// ---------------------------------------------------------------------
export function ageCobble(buf, w, h) {
  const r = rng(1181); const nd = makeNoise(81, 3, 7); const nm = makeNoise(82, 5, 12); const nw = makeNoise(83, 2, 5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; let c = buf[i]; const lum = ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;
    const d = nd(x, y, w, h);
    if (lum < 62) {                                                                    // junta: més bruta i, si és humida, amb molsa
      c = shade(c, 0.9 + r() * 0.1);
      if (d > 0.56 && r() < 0.25) c = mix(c, 0x4a5230, 0.4);
    } else {
      if (d > 0.6) c = mix(shade(c, 0.9), 0x4d5250, Math.min(0.16, (d - 0.6) * 0.9));    // pedra humida: més fosca i freda
      const m = nm(x, y, w, h); if (m > 0.78 && r() < 0.35) c = mix(c, 0x4f5833, 0.3);       // molsa en taques petites
      const wv = nw(x, y, w, h); if (wv < 0.3) c = shade(c, 1.05);                           // pedra polida pel pas
    }
    buf[i] = c;
  }
}
// Embolcalla un pintor existent (px, w, h) perquè després d'executar-lo s'apliqui `ageCobble`.
export function withCobbleAging(paint) {
  return (px, w, h) => {
    const buf = new Int32Array(w * h);
    paint((x, y, c) => { buf[(((Math.floor(y) % h) + h) % h) * w + (((Math.floor(x) % w) + w) % w)] = c; }, w, h);
    ageCobble(buf, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px(x, y, buf[y * w + x]);
  };
}

// ---------------------------------------------------------------------
// PAPERS I CARTES DEL MÓN (Fase N): paper vell, groguenc i irregular amb la lletra manuscrita IL·LEGIBLE (no és text), plecs, taques i dibuixos genèrics.
// Cada full és una caixa fina: la textura s'estén per la cara de dalt (u = +X, v cap a −Z, el «dalt» de la imatge és el costat −Z, com la lectura). L'alfa dona
// les cantonades tallades i les vores esquinçades (el material usa alphaTest). NO s'hi dibuixa cap text llegible ni cap símbol de les pistes/puzles.
// ---------------------------------------------------------------------
export const PAPER = {
  ink: [0x2a2418, 0x2b2013, 0x32281b, 0x261f16],
  brown: 0x8a6a3a, fox: 0xa68850, stain: 0x9c7a46, red: 0x7a2a22,
  // w × h = píxels de la textura; base = color del paper (més groguenc que abans, la mateixa lluminositat aproximada); la resta, vegeu paintSheet.
  kinds: {
    note:      { w: 64, h: 88, base: 0xe2d4ac, lines: 11, top: 18, folds: 'h2', seed: 3101, head: 'cross', foot: 'tally' },
    letter:    { w: 64, h: 88, base: 0xe4d6af, lines: 12, top: 12, folds: 'h3', seed: 3102, head: 'date', foot: 'flower' },
    envelope:  { w: 64, h: 44, base: 0xc4b28b, seed: 3103, env: true, addr: true },
    copy:      { w: 56, h: 76, base: 0xd7caa6, lines: 7, top: 30, folds: 'h2', seed: 3104, head: 'arch', hasty: true },
    mayor:     { w: 72, h: 96, base: 0xe6d8b1, lines: 13, top: 20, folds: 'h3', seed: 3105, head: 'crest', foot: 'signature', border: true },
    mayorEnv:  { w: 72, h: 50, base: 0xc9b98f, seed: 3106, env: true, addr: true },
    page:      { w: 48, h: 68, base: 0xd8caa4, lines: 7, top: 34, seed: 3107, head: 'stair', ruled: false },
    register:  { w: 56, h: 60, base: 0xd3c7a1, seed: 3108, ledger: true },
  },
};

export function paintSheet(kind, px, w, h) {
  const K = PAPER.kinds[kind]; const r = rng(K.seed); const buf = new Int32Array(w * h); const alpha = new Uint8Array(w * h).fill(255);
  const nBlot = makeNoise(K.seed, 3, 7); const nMott = makeNoise(K.seed + 1, 8, 16); const nEdge = makeNoise(K.seed + 2, 12, 24);
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x);
  const put = (x, y, c, t = 1) => { const i = at(Math.round(x), Math.round(y)); if (i >= 0) buf[i] = mix(buf[i], c, t); };
  // 1) paper: tons grans i mosquejat fi + fibres
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) buf[y * w + x] = shade(K.base, 0.94 + nBlot(x, y, w, h) * 0.1 + (nMott(x, y, w, h) - 0.5) * 0.05 + (r() - 0.5) * 0.025);
  for (let i = 0; i < w * h / 55; i++) { const x = r() * w; const y = r() * h; const l = 2 + Math.floor(r() * 5); const f = r() < 0.5 ? 0.95 : 1.04; for (let k = 0; k < l; k++) { const j = at(Math.round(x + k), Math.round(y + k * 0.25)); if (j >= 0) buf[j] = shade(buf[j], f); } }
  // 2) envelliment: vores fosques i irregulars, taques de rovell (foxing) i una taca d'humitat
  const edgeW = 2.5 + w / 40;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.min(x, y, w - 1 - x, h - 1 - y); const e = edgeW * (0.5 + nEdge(x, y, w, h));
    if (d < e) { const t = 1 - d / e; buf[y * w + x] = mix(shade(buf[y * w + x], 1 - 0.16 * t), PAPER.brown, 0.22 * t); }
  }
  for (let i = 0; i < 4 + Math.floor(w / 12); i++) { const x = r() * w; const y = r() * h; const rad = 0.8 + r() * 1.3; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b <= rad * rad) put(x + a, y + b, PAPER.fox, 0.5); }
  { const cx = r() * w; const cy = r() * h; const R = 6 + r() * 7; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dd = Math.hypot(x - cx, y - cy); if (dd < R) { const ring = dd > R - 1.6 ? 0.3 : 0.11; buf[y * w + x] = mix(buf[y * w + x], PAPER.stain, ring * (0.6 + 0.4 * nMott(x, y, w, h))); } } }
  // 3) plecs (clars i ombra) i vores esquinçades als extrems dels plecs
  const foldYs = K.folds === 'h3' ? [Math.round(h / 3), Math.round(h * 2 / 3)] : K.folds === 'h2' ? [Math.round(h / 2)] : [];
  for (const fy of foldYs) for (let x = 0; x < w; x++) { const j = fy + (x % 9 === 0 ? 1 : 0); buf[at(x, j)] = shade(buf[at(x, j)], 0.86); buf[at(x, j + 1)] = shade(buf[at(x, j + 1)], 1.05); }
  // 4) contingut
  const ink = pick(PAPER.ink, r); const x0 = Math.round(w * 0.12); const x1 = Math.round(w * 0.88);
  const hand = (xa, xb, y0, count, step) => {   // línies de lletra manuscrita IL·LEGIBLE: «paraules» de 2–7 px amb ondulació, ascendents ocasionals i última línia curta
    for (let i = 0; i < count; i++) {
      const y = y0 + i * step; const len = (xb - xa) * (i === count - 1 ? 0.4 : 0.78 + r() * 0.22); let x = xa + (i === 0 ? 4 : 0); const tilt = K.hasty ? (r() - 0.3) * 0.12 : 0;
      while (x < xa + len) { const wl = 2 + Math.floor(r() * 6); for (let k = 0; k < wl; k++) { const yy = y + Math.round(Math.sin((x + k) * 0.8 + i) * 0.5 + (r() - 0.5) * 0.9 + (x - xa) * tilt); put(x + k, yy, ink, 0.82); if (r() < 0.22) put(x + k, yy - 1, ink, 0.6); } x += wl + 1 + (r() < 0.3 ? 1 : 0); }
    }
  };
  if (K.lines) {
    const step = Math.max(4, Math.floor((h - K.top - 10) / K.lines)); hand(x0, x1, K.top, K.lines, step);
    if (K.head === 'cross') { const cx = Math.round(w / 2); for (let k = -5; k <= 5; k++) put(cx, 8 + k, ink, 0.9); for (let k = -3; k <= 3; k++) put(cx + k, 7, ink, 0.9); }
    if (K.head === 'date') { for (let k = 0; k < 14; k++) put(x1 - 14 + k, 8 + (k % 5 === 0 ? 0 : 0), ink, 0.7); hand(x1 - 22, x1, 6, 1, 4); }
    if (K.head === 'arch') { const cx = w / 2; for (let a = 0; a <= 180; a += 6) { const t = a * Math.PI / 180; put(cx + Math.cos(t) * 11, 20 - Math.sin(t) * 11, ink, 0.85); put(cx + Math.cos(t) * 8, 20 - Math.sin(t) * 8, ink, 0.6); } for (let k = 0; k < 10; k++) { put(cx - 11, 20 + k, ink, 0.8); put(cx + 11, 20 + k, ink, 0.8); put(cx - 8, 20 + k, ink, 0.5); put(cx + 8, 20 + k, ink, 0.5); } for (let k = -11; k <= 11; k += 2) put(cx + k, 30, ink, 0.6); }
    if (K.head === 'crest') { const cx = Math.round(w / 2); for (let a = 0; a < 24; a++) { const t = a * Math.PI / 12; put(cx + Math.cos(t) * 6, 10 + Math.sin(t) * 6, ink, 0.8); } for (let k = -9; k <= 9; k++) { put(cx + k, 18, ink, 0.7); put(cx + k, 19, ink, 0.45); } for (let k = -2; k <= 2; k++) put(cx + k, 10, ink, 0.9); for (let k = -3; k <= 3; k++) put(cx, 10 + k, ink, 0.9); }
    if (K.head === 'stair') { const cx = w / 2; for (let i = 0; i < 8; i++) { const a = i * 0.9; for (let t = 0; t < 12; t++) put(cx + Math.cos(a + t * 0.5) * (3 + i), 12 + i * 3 + Math.sin(a + t * 0.5) * 1.4, ink, 0.7); } }
    if (K.foot === 'tally') for (let g = 0; g < 3; g++) { for (let k = 0; k < 4; k++) for (let yy = 0; yy < 5; yy++) put(x0 + g * 9 + k * 2, h - 14 + yy, ink, 0.8); for (let k = 0; k < 8; k++) put(x0 + g * 9 + k * 0.9, h - 12 + k * 0.4 - 1, ink, 0.8); }
    if (K.foot === 'flower') { const cx = x1 - 8; const cy = h - 14; for (let k = 0; k < 9; k++) put(cx, cy + k / 2 + 1, ink, 0.7); for (let a = 0; a < 5; a++) { const t = a * Math.PI * 2 / 5; for (let k = 1; k < 4; k++) put(cx + Math.cos(t) * k, cy + Math.sin(t) * k, ink, 0.75); } put(cx, cy, PAPER.red, 0.9); }
    if (K.foot === 'signature') { let sx = x1 - 26; const sy = h - 12; for (let k = 0; k < 26; k++) { put(sx + k, sy + Math.round(Math.sin(k * 0.9) * 2 - k * 0.04), ink, 0.9); if (k % 5 === 0) put(sx + k, sy - 3, ink, 0.8); } for (let k = 0; k < 20; k++) put(sx + 2 + k, sy + 4 - k * 0.04, ink, 0.55); }
    if (K.border) for (let k = 4; k < w - 4; k++) { put(k, 4, ink, 0.4); put(k, h - 5, ink, 0.4); } if (K.border) for (let k = 4; k < h - 4; k++) { put(4, k, ink, 0.4); put(w - 5, k, ink, 0.4); }
  }
  if (K.ledger) {   // llibre de registre: línies horitzontals de taula + anotacions curtes a les cel·les (les columnes vermelles són caixes 3D a part)
    for (let y = 8; y < h - 6; y += 6) for (let x = 3; x < w - 3; x++) put(x, y, ink, 0.32);
    for (let row = 0; row < 8; row++) { const y = 10 + row * 6; hand(5, 17, y, 1, 4); hand(21, 40, y, 1, 4); if (r() < 0.6) for (let k = 0; k < 3; k++) put(46 + k * 2, y - 1, ink, 0.8); }
  }
  if (K.env) {   // sobre: solapa triangular i adreça il·legible
    for (let x = 0; x < w; x++) { const fy = Math.abs(x - w / 2) * (h * 0.7 / (w / 2)); put(x, Math.min(h - 2, h * 0.7 - fy * 0.9 + 1), shade(K.base, 0.7), 0.7); }
    if (K.addr) hand(Math.round(w * 0.3), Math.round(w * 0.82), Math.round(h * 0.62), 2, 4);
    put(w / 2, h * 0.55, PAPER.red, 0.8); put(w / 2 + 1, h * 0.55, PAPER.red, 0.8); put(w / 2, h * 0.55 + 1, PAPER.red, 0.8);
  }
  // 5) forma: vores irregulars, cantonades tallades i algun esquinçament (alfa 0 → alphaTest descarta el píxel)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.min(x, y, w - 1 - x, h - 1 - y); if (d < Math.round(nEdge(x * 3, y * 3, w, h) * 1.6)) alpha[y * w + x] = 0; }
  for (const [cx, cy] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) { const c = 1 + Math.floor(r() * (r() < 0.4 ? 5 : 2)); for (let a = 0; a < c; a++) for (let b = 0; b < c - a; b++) { alpha[(cy === 0 ? b : h - 1 - b) * w + (cx === 0 ? a : w - 1 - a)] = 0; } }
  if (!K.env) for (let n = 0, side = Math.floor(r() * 4); n < 2; n++) { const t = 4 + Math.floor(r() * ((side % 2 ? h : w) - 8)); for (let k = 0; k < 2; k++) for (let b = -(2 - k); b <= (2 - k); b++) { const xx = side === 0 ? t + b : side === 1 ? w - 1 - k : side === 2 ? t + b : k; const yy = side === 0 ? k : side === 1 ? t + b : side === 2 ? h - 1 - k : t + b; if (at(xx, yy) >= 0) alpha[yy * w + xx] = 0; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px(x, y, buf[y * w + x], alpha[y * w + x]);
}
export const PAPER_KEYS = Object.keys(PAPER.kinds);

export const PAINTERS_V2 = { facade: paintFacade, stone: paintStoneV2, roof: paintRoofV2, wood: paintWoodV2, dirt: paintDirtV2, metal: paintMetal };
// Mida (px) amb què es pinta cada textura nova (abans: pedra 64, teulada 64, fusta 32, terra 32).
export const SIZES_V2 = { facade: 128, stone: 128, roof: 128, wood: 64, dirt: 64, metal: 64 };

// Metall: un tint de `plainD` es considera ferro si és fosc i poc saturat (o amb un toc d'òxid vermellós). Redirigeix a la textura de metall.
export function isIronTint(tint) {
  if (tint === undefined || tint === null) return false; const r = (tint >> 16) & 255; const g = (tint >> 8) & 255; const b = tint & 255;
  return Math.max(r, g, b) <= 0x48 && Math.max(r, g, b) - Math.min(r, g, b) <= 0x16 && Math.max(r, g, b) >= 0x14;
}
