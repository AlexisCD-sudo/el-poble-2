// =====================================================================
// EL POBLE — «ESPATLLER» DE LLUM (Fase N): evita que les parets es vegin blanques i brillants a prop d'una llum
// =====================================================================
// PROBLEMA: tots els materials són Lambert (cap `roughness`/`metalness`: no hi ha reflexos). Les llums interiors (Fase L) i la llanterna són puntuals amb caiguda 1/d²:
// una paret a 1,5 m d'una llum interior rep 3–5× més llum de la que un color pot mostrar i el resultat se satura a blanc pla (sembla que «reflecteixi»).
// SOLUCIÓ: una corba suau al color final, just abans de la conversió de color i la boira. Per sota del GENOLL (60 % de brillantor lineal) NO canvia res; per sobre,
// la brillantor s'aproxima a 1 sense arribar-hi mai, i es conserva el to (s'escala el color pel quocient de la component màxima). No toca cap llum ni cap material.
// Si el shader de la versió de three no té el punt d'enganxament esperat, el pedaç no es fa (el joc es veu com abans; mai peta).
// =====================================================================

export const SHOULDER = { knee: 0.6 };

// La mateixa corba que el shader (per a les proves). x = brillantor lineal (component màxima).
export function shoulder(x, knee = SHOULDER.knee) {
  if (x <= knee) return x;
  const r = 1 - knee;
  return knee + r * (1 - Math.exp(-(x - knee) / r));
}

const f = (n) => (Number.isInteger(n) ? `${n}.0` : `${n}`);
export function shoulderGLSL(knee = SHOULDER.knee) {
  return `vec3 softShoulder(vec3 c) {\n  float m = max(c.r, max(c.g, c.b));\n  if (m <= ${f(knee)}) return c;\n  float r = ${f(+(1 - knee).toFixed(4))};\n  float s = ${f(knee)} + r * (1.0 - exp(-(m - ${f(knee)}) / r));\n  return c * (s / m);\n}\n`;
}

const MARKERS = ['#include <opaque_fragment>', '#include <output_fragment>'];   // el nom del chunk depèn de la versió de three
// Modifica `shader.fragmentShader`. Retorna true si ha pogut (hi ha un punt d'enganxament i `void main`).
export function patchFragment(shader, knee = SHOULDER.knee) {
  const src = shader && shader.fragmentShader; if (typeof src !== 'string' || src.includes('softShoulder(')) return false;
  const marker = MARKERS.find((m) => src.includes(m)); if (!marker || !/void\s+main\s*\(\s*\)\s*\{/.test(src)) return false;
  shader.fragmentShader = src.replace(/void\s+main\s*\(\s*\)\s*\{/, `${shoulderGLSL(knee)}\nvoid main() {`).replace(marker, `outgoingLight = softShoulder(outgoingLight);\n${marker}`);
  return true;
}

// Aplica l'espatller a un material (només Lambert), encadenant qualsevol `onBeforeCompile` que ja tingués.
export function applyLightShoulder(material) {
  if (!material || !material.isMeshLambertMaterial || material.userData.lightShoulder) return false;
  const prev = material.onBeforeCompile; const prevKey = material.customProgramCacheKey;
  material.onBeforeCompile = (shader, renderer) => { if (typeof prev === 'function') prev.call(material, shader, renderer); patchFragment(shader); };
  material.customProgramCacheKey = () => `shoulder-${SHOULDER.knee}|${prevKey ? prevKey.call(material) : ''}`;
  material.userData.lightShoulder = true;
  return true;
}

// Recorre l'escena i l'aplica a tots els materials Lambert (terra de main.js, poble, cripta, campanar…). Retorna quants n'ha tocat.
export function patchSceneMaterials(scene) {
  let n = 0;
  scene.traverse((o) => { if (!o.isMesh) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (applyLightShoulder(m)) n++; });
  return n;
}
