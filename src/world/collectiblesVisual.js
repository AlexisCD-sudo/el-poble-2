// =====================================================================
// THE FORGOTTEN VILLAGE — MODELS 3D DELS COL·LECCIONABLES (Fase Z3)
// =====================================================================
// Cinc objectes petits fets amb primitives (reconeixibles, no de màxim detall): rellotge de pulsera, medalla d'or, ulleres, cadena de plata i anell.
// Es deixen als armaris (sobre el prestatge) o a terra, en un racó. Un petit brillantor (sprite additiu) fa que es vegin a la foscor; es perd en agafar-los.
import * as THREE from 'three';

const mat = (color, emissive = 0x000000, extra = {}) => new THREE.MeshLambertMaterial({ color, emissive, ...extra });

function buildModel(kind, M) {
  const g = new THREE.Group(); g.name = `Col-${kind}`;
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  if (kind === 'watch') {   // corretja de cuir (anell pla), caixa d'or, esfera clara i dues busques
    const strap = add(new THREE.TorusGeometry(0.04, 0.0075, 6, 20), M.leather, 0.0, 0.007, 0, Math.PI / 2, 0, 0); strap.scale.set(1.2, 1, 1); strap.scale.z = 0.6;
    add(new THREE.CylinderGeometry(0.027, 0.027, 0.012, 18), M.gold, -0.052, 0.014, 0);
    add(new THREE.CylinderGeometry(0.021, 0.021, 0.003, 18), M.paper, -0.052, 0.021, 0);
    add(new THREE.BoxGeometry(0.003, 0.002, 0.018), M.dark, -0.052, 0.0235, -0.006, 0, 0.4, 0); add(new THREE.BoxGeometry(0.003, 0.002, 0.012), M.dark, -0.047, 0.0235, 0.003, 0, 1.9, 0);
    add(new THREE.BoxGeometry(0.014, 0.004, 0.01), M.gold, 0.052, 0.012, 0);   // sivella
  } else if (kind === 'medal') {   // disc d'or amb estrella en relleu, anella i cinta vermella
    add(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 26), M.gold, 0, 0.003, 0);
    add(new THREE.TorusGeometry(0.027, 0.0024, 5, 26), M.gold2, 0, 0.0065, 0, Math.PI / 2, 0, 0);
    add(new THREE.CylinderGeometry(0.019, 0.019, 0.004, 5), M.gold2, 0, 0.008, 0, 0, 0.3, 0);
    add(new THREE.TorusGeometry(0.006, 0.0018, 5, 10), M.gold, 0, 0.004, -0.041, Math.PI / 2, 0, 0);
    add(new THREE.BoxGeometry(0.02, 0.003, 0.075), M.red, -0.011, 0.0015, -0.085, 0, 0.18, 0); add(new THREE.BoxGeometry(0.02, 0.003, 0.075), M.red, 0.011, 0.0015, -0.085, 0, -0.18, 0);
  } else if (kind === 'glasses') {   // dues lents amb muntura, pont i dues potes plegades
    for (const s of [-1, 1]) { add(new THREE.TorusGeometry(0.024, 0.0038, 6, 22), M.frame, s * 0.03, 0.0045, 0, Math.PI / 2, 0, 0); add(new THREE.CircleGeometry(0.0235, 18), M.lens, s * 0.03, 0.0035, 0, -Math.PI / 2, 0, 0); }
    add(new THREE.BoxGeometry(0.012, 0.004, 0.004), M.frame, 0, 0.0045, -0.012);
    add(new THREE.BoxGeometry(0.003, 0.004, 0.07), M.frame, 0.056, 0.004, 0.034, 0, 0.12, 0); add(new THREE.BoxGeometry(0.003, 0.004, 0.065), M.frame, -0.054, 0.004, 0.034, 0, -0.35, 0);
  } else if (kind === 'chain') {   // cercle d'anelles de plata entrellaçades i un penjoll
    const n = 22; const R = 0.055;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const l = add(new THREE.TorusGeometry(0.0085, 0.0022, 5, 9), M.silver, Math.cos(a) * R, 0.0035, Math.sin(a) * R, i % 2 ? Math.PI / 2 : 0, -a, 0); l.scale.set(1.5, 1, 1); l.rotation.set(i % 2 ? Math.PI / 2 : 0, -a + Math.PI / 2, 0); }
    add(new THREE.CylinderGeometry(0.014, 0.014, 0.003, 14), M.silver, 0, 0.002, 0.095); add(new THREE.OctahedronGeometry(0.006), M.blue, 0, 0.0055, 0.095);
  } else if (kind === 'ring') {   // anell d'or ajagut sobre un costat amb una pedra vermella
    add(new THREE.TorusGeometry(0.014, 0.0034, 8, 20), M.gold, 0, 0.018, 0, 0.12, 0, 0);
    add(new THREE.OctahedronGeometry(0.0058), M.ruby, 0, 0.034, 0.002);
  }
  return g;
}

let glintTex = null;
function glintTexture() {
  if (glintTex) return glintTex; if (typeof document === 'undefined') return null;
  try { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.25, 'rgba(255,215,120,0.45)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); glintTex = new THREE.CanvasTexture(c); } catch (e) { glintTex = null; }
  return glintTex;
}

// defs = COLLECTIBLES; furniture = FURNITURE; cabinetFrame = (item) => frame (de village.js); returns { group, setFound(id), update(t) }
export function buildCollectibles({ defs, furniture, cabinetFrame, scale = 1.6 }) {
  const M = {
    gold: mat(0xd9a93a, 0x5c3f0c), gold2: mat(0xf0c860, 0x6a4a10), silver: mat(0xc9cdd4, 0x3a3e46), leather: mat(0x6a4426, 0x1c1006), paper: mat(0xece4c8, 0x4a4630), dark: mat(0x1a1a1a),
    red: mat(0xa02424, 0x3a0808), frame: mat(0x8a6a44, 0x2e1e0e), lens: mat(0xa8d4e4, 0x305060, { transparent: true, opacity: 0.45, side: THREE.DoubleSide }), blue: mat(0x6aa8e8, 0x1c3c70), ruby: mat(0xd42838, 0x640a14),
  };
  const group = new THREE.Group(); group.name = 'Collectibles'; const items = new Map(); const tex = glintTexture();
  for (const d of defs) {
    let x; let y; let z;
    if (d.cabinet) {
      const it = furniture.find((q) => q.id === d.cabinet); const Q = cabinetFrame(it); const h = it.visual.height; const shelfY = (h > 1.5 ? h / 3 : h / 2) + 0.025;
      const p = Q.pt(0, Q.D * 0.45); x = p.x; z = p.z; y = shelfY;
    } else { x = d.x; z = d.z; y = d.y; }
    const m = buildModel(d.kind, M); m.scale.setScalar(scale * (d.kind === 'ring' ? 1.5 : 1)); m.position.set(x, y, z); m.rotation.y = d.yaw || 0; m.userData.collectible = d.id; group.add(m);
    let sprite = null;
    if (tex) { sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffe2a0, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); sprite.scale.set(0.2, 0.2, 1); sprite.position.set(x, y + 0.05, z); group.add(sprite); }
    items.set(d.id, { m, sprite, ph: (d.x || 0) * 1.7 + (d.z || 0) });
  }
  return {
    group, M,
    setFound(id) { const it = items.get(id); if (!it) return; it.m.visible = false; if (it.sprite) it.sprite.visible = false; },
    setAllVisible(foundIds) { for (const [id, it] of items) { const f = foundIds.includes(id); it.m.visible = !f; if (it.sprite) it.sprite.visible = !f; } },
    update(t) { for (const it of items.values()) if (it.sprite && it.sprite.visible) it.sprite.material.opacity = 0.3 + 0.2 * Math.sin(t * 2.2 + it.ph); },
    dispose() { group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); Object.values(M).forEach((q) => q.dispose()); },
  };
}
