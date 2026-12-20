
import * as THREE from 'three';
import { buildVillage, createGroundGeometry, cabinetFrame } from './world/village.js'; import { COLLECTIBLES } from './world/collectiblesData.js'; import { createCollectibles } from './player/collectibles.js'; import { buildCollectibles } from './world/collectiblesVisual.js';   // Fase Z3: col·leccionables
import { buildColliders, movePlayer, createMoveResult, makeCollider } from './player/collisions.js';
import { createSwingDoor } from './player/doors.js';
import { createGameplay, KEY_DESCRIPTIONS } from './player/puzzle.js';
import { createHouseDoor } from './player/houseDoors.js';
import { createFloors, smoothHeight } from './player/floors.js';
import { BUILDINGS, WALLS, PROPS, DOORS, FURNITURE, STAIRS, FLOORS, SECRET_DOOR, KEYS, CEM_WALLS, CEM_PROPS, CEM_AREA, CEM_GATE, CEM_GATE_MECH, D4_REMOVED_COLLIDERS, CRYPT, CRYPT_WALLS, CRYPT_PROPS, CRYPT_FLOORS } from './world/layout.js';
import { createCryptAccess, undergroundView } from './player/crypt.js';
import { installTheme, FONT_PIXEL, TEXT_MIN, PIXEL_GRID, COLORS } from './ui/theme.js';
import { createTitleScreen, GAME_TITLE } from './ui/titleScreen.js'; import { LEGACY_WORLD, lightScale, tunedLights } from './world/artDirection.js'; import { createFlashlight } from './player/flashlight.js';   // Fase N: llanterna.   // Fase K: direcció artística PS2 (?art=legacy)
import { createMausoleum } from './player/mausoleum.js'; // Fase E: mausoleu (porta amb KEY-C, trencaclosques de lloses, cambra i clau)
import { MAUSOLEUM, SLAB_PUZZLE } from './world/mausoleumData.js';
import { installResponsiveUI } from './ui/responsiveUI.js';
import { createTouchControls, isTouchDevice, TOUCH } from './input/touchControls.js';
import { createBelfry } from './player/belfry.js'; import { createSewer } from './player/sewer.js'; import { createFinale } from './player/finale.js'; import { createGardenPuzzle } from './player/gardenPuzzle.js'; import { createWhispers } from './audio/whispers.js'; import { createChamberUI } from './ui/chamberUI.js'; import { SCARE_AUDIO } from './world/gardenData.js'; import { createFinaleDirector, ladderTarget, manholeTarget } from './player/finaleDirector.js'; import { gardenColliders, WELL_HOLE, MANHOLE_HOLE, FINALE_FILES } from './world/gardenData.js'; import { createSwing, createGardenAmbience } from './audio/gardenAmbience.js'; import { SEWER_LIGHT_POINTS } from './world/sewerData.js'; // Fase F: campanar (porta amb KEY-BELLS, escala de cargol, tres campanes); Fase R: clavegueres
import { BELFRY, belfryLightPlan } from './world/belfryData.js';
import { createCemeteryGate } from './player/cemeteryGate.js'; // Fase D.4: reixa del cementiri (s'obre amb KEY-C)
import { computeRenderSize } from './render/viewport.js'; import { createNoteView, createReadView } from './ui/noteView.js'; import { createSewerMapNote } from './ui/sewerMapNote.js'; import { createGamepad } from './input/gamepad.js'; import { withNarrativeOverrides } from './world/narrativeOverrides.js';
import { createCryptSounds } from './audio/cryptSounds.js';
import { createAudioEngine } from './audio/audioEngine.js';
import { createAudioSystem } from './audio/audioSystem.js';
import { createZoneClassifier } from './audio/audioZones.js'; import { createSamples } from './audio/samples.js'; import { createWardrobe } from './player/wardrobe.js'; import { createCabinets } from './player/cabinets.js'; import { createDrips, SEWER_DRIP_Y } from './audio/drips.js';   // Fase G, P
// Fase D.3.1: menú de pausa, desar/carregar, documents i mapa (cada cosa al seu mòdul; aquí només es connecten)
import { createPauseController } from './game/pauseState.js';
import { captureState, canSave, applyState, readSave, writeSave, formatSavedAt } from './game/saveGame.js';
import { createDocuments, documentDefs, DOCUMENT_IDS, NARRATIVE_DOCS } from './player/documents.js';
import { buildMapData, createMapProgress, buildMapModel } from './world/mapData.js';
import { drawMap } from './ui/mapView.js';
import { createPauseMenu } from './ui/pauseMenu.js';
import { inventoryEntries, documentEntries, collectibleEntries, NO_SAVE_TEXT } from './ui/menuModel.js';
import * as LAYOUT_ALL from './world/layout.js';

// -----------------------------------------------------
// 1. CONFIGURACIÓ (valors que pots retocar fàcilment)
// -----------------------------------------------------
const EYE_HEIGHT = 1.7;        // Alçada dels ulls en metres
const WALK_SPEED = 4.0;        // Velocitat de caminar (metres per segon)
const ACCELERATION = 10.0;     // Com de ràpid s'arriba a la velocitat màxima (més alt = més àgil)
const MOUSE_SENSITIVITY = 0.0013; // Sensibilitat del ratolí (R4: abans 0,002; més baixa = menys mareig)
const MAP_LIMIT = 95;          // Límit del terra (el terra fa 200x200, de -100 a 100)
const PLAYER_RADIUS = 0.35;    // Radi de col·lisió del jugador (cercle en el pla XZ)

// -----------------------------------------------------
// 2. RENDERER (el que dibuixa l'escena a la pantalla)
// -----------------------------------------------------
// antialias desactivat: va millor en targetes gràfiques antigues
// i encaixa amb l'estil pixel-art.
const renderer = new THREE.WebGLRenderer({ antialias: false });
// Fase Y: la resolució interna té un límit de píxels (pantalles grans/4K) i el canvas s'estira per CSS fins a omplir la finestra (render/viewport.js).
function applyRenderSize() {
  const r = computeRenderSize(window.innerWidth, window.innerHeight);
  renderer.setSize(r.width, r.height, false);
  renderer.domElement.style.cssText = 'display:block;width:100vw;height:100vh;width:100dvw;height:100dvh;';
}
applyRenderSize();
// Limitem la densitat de píxels a 1 per no sobrecarregar la GPU.
renderer.setPixelRatio(1);

// Treiem els marges de la pàgina i afegim el canvas.
document.body.style.margin = '0'; document.body.style.overflow = 'hidden';
document.body.style.overflow = 'hidden';
document.body.style.background = '#000';
document.body.appendChild(renderer.domElement);   // Fase K: vinyeta CSS lleu (només amb la direcció nova)

// -----------------------------------------------------
// 3. ESCENA, BOIRA I ATMOSFERA NOCTURNA
// -----------------------------------------------------
const scene = new THREE.Scene();
// La boira i l'horitzó del cel comparteixen EXACTAMENT el mateix color: així el terra
// llunyà (esvaït per la boira) es fon amb el cel sense cap línia d'horitzó visible.
const SKY_ZENITH = 0x050a1a;            // Blau marí molt fosc (part alta del cel)
const SKY_HORIZON = 0x142038;           // Blau fred una mica més clar (horitzó i boira)
scene.background = new THREE.Color(SKY_HORIZON); // només és el color de reserva: el cel el tapa
const ART = LEGACY_WORLD; const ART_SCALE = lightScale(ART); const TL = tunedLights(MAUSOLEUM, CRYPT, false); scene.fog = new THREE.Fog(SKY_HORIZON, ART.fog.near, ART.fog.far);   // Fase K: llum i boira (artDirection.js); abans 8 i 60 m

// -----------------------------------------------------
// 4. CÀMERA (els ulls del jugador)
// -----------------------------------------------------
const camera = new THREE.PerspectiveCamera(
  70,                                    // Camp de visió
  window.innerWidth / window.innerHeight,
  0.1,                                   // Distància mínima de dibuix
  100                                    // Distància màxima de dibuix
);
camera.position.set(0, EYE_HEIGHT, 27);  // Comencem a l'entrada del carrer (mirant cap al nord)
// L'ordre 'YXZ' evita que la càmera es "decanti" al girar i mirar amunt/avall.
camera.rotation.order = 'YXZ';

// -----------------------------------------------------
// 5. LLUMS
// -----------------------------------------------------

// Llum ambiental: permet veure el poble sense eliminar la nit.
const hemiLight = new THREE.HemisphereLight(ART.hemi.sky, ART.hemi.ground, ART.hemi.intensity);
scene.add(hemiLight);

// Llum de lluna: il·luminació freda i més intensa.
const moonLight = new THREE.DirectionalLight(ART.moon.color, ART.moon.intensity);
moonLight.position.set(-20, 40, 10);
scene.add(moonLight);

// -----------------------------------------------------
// 5b. CEL NOCTURN (degradat, lluna, estrelles i núvols)
// -----------------------------------------------------
// Tot el cel penja d'UN SOL grup que se situa a la posició de la càmera a cada
// fotograma (però MAI gira amb ella): el jugador no pot apropar-se a la geometria
// del cel i les estrelles/lluna queden fixes respecte al món. Cap peça del cel
// escriu al buffer de profunditat, així que el poble sempre es dibuixa per davant.
// Ordre de dibuix (renderOrder): cúpula → estrelles → núvols → halo → lluna.
// El cel no existeix per a les col·lisions ni per al pointer lock (no hi ha cap
// raycast ni llistat d'obstacles que el vegi).
const SKY = {
  domeRadius: 90,      // la càmera dibuixa fins a 100: tot el cel hi queda dins
  starRadius: 88,
  cloudRadius: 86,
  moonRadius: 80,
  moonDir: new THREE.Vector3(-0.5, 0.5, -0.7).normalize(), // ~30° d'alçada, al nord-oest
  moonSize: 10,        // costat del quad de la lluna (≈ 7° de diàmetre aparent)
  haloSize: 50,
  cloudSpeed: 0.003,   // rad/s: una volta completa cada ~35 min (gairebé imperceptible)
  starCount: 1000,
};

function skyRandom(seed) { // generador pseudoaleatori determinista (el cel és igual a cada partida)
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function skyClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function skySmooth(e0, e1, x) { const t = skyClamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }

// Textura de canvas petita. `pixel` = filtre Nearest (píxel visible, estil pixel-art).
function skyCanvasTexture(w, h, pixel, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  paint(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.magFilter = pixel ? THREE.NearestFilter : THREE.LinearFilter;
  tex.minFilter = pixel ? THREE.NearestFilter : THREE.LinearFilter;
  return tex;
}

// Lluna 64×64: disc blanc trencat amb to blavós, mars i cràters, llum des de dalt-esquerra,
// enfosquiment a la vora i colors quantitzats (bandes de píxel visibles).
function paintMoon(ctx, w, h) {
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const rnd = skyRandom(1907);
  const c = (w - 1) / 2;
  const R = w / 2 - 1.5;
  const maria = []; const craters = [];
  for (let i = 0; i < 5; i++) { // mars: taques grans i fosques
    const a = rnd() * Math.PI * 2; const rr = rnd() * R * 0.55;
    maria.push({ x: c + Math.cos(a) * rr, y: c + Math.sin(a) * rr, r: 7 + rnd() * 7 });
  }
  for (let i = 0; i < 16; i++) { // cràters: forats petits amb vora il·luminada
    const a = rnd() * Math.PI * 2; const rr = Math.sqrt(rnd()) * R * 0.82;
    craters.push({ x: c + Math.cos(a) * rr, y: c + Math.sin(a) * rr, r: 2 + rnd() * 4 });
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - c; const dy = y - c;
      const dist = Math.hypot(dx, dy);
      if (dist > R) continue; // fora del disc: transparent
      let lum = 0.72 + 0.3 * skyClamp(0.5 - (dx + dy) / (R * 2.8), 0, 1); // llum cap a dalt-esquerra
      lum *= 1 - 0.24 * Math.pow(dist / R, 3);                               // vora més fosca
      for (const m of maria) {
        const md = Math.hypot(x - m.x, y - m.y) + Math.sin((x + y) * 0.9) * 0.9; // vora irregular
        if (md < m.r) lum *= 0.84;
      }
      for (const k of craters) {
        const kd = Math.hypot(x - k.x, y - k.y);
        if (kd < k.r - 0.6) lum *= 0.86;
        else if (kd < k.r + 0.7) lum *= ((x - k.x) + (y - k.y)) < 0 ? 1.07 : 0.93; // vora clara/ombra
      }
      lum *= 0.97 + rnd() * 0.05;
      lum = Math.round(skyClamp(lum, 0, 1.08) * 16) / 16; // paleta curta: aspecte pixel-art
      const i = (y * w + x) * 4;
      d[i] = Math.min(255, 226 * lum);
      d[i + 1] = Math.min(255, 233 * lum);
      d[i + 2] = Math.min(255, 247 * lum); // lleuger to blavós
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

// Halo: degradat radial suau (s'usarà en additiu, per tant només suma una mica de llum al cel).
function paintHalo(ctx, w, h) {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0.00, 'rgba(185,205,255,0.55)');
  g.addColorStop(0.18, 'rgba(160,185,240,0.30)');
  g.addColorStop(0.40, 'rgba(120,150,215,0.12)');
  g.addColorStop(0.70, 'rgba(90,115,180,0.04)');
  g.addColorStop(1.00, 'rgba(70,95,160,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// Núvols: soroll de valors que ENVOLTA horitzontalment (sense costura), 3 nivells d'alfa.
// Fila 0 = zenit, última fila = horitzó. Es desvaeixen als dos extrems.
function paintClouds(ctx, w, h) {
  const rnd = skyRandom(4242);
  const octaves = [{ gx: 8, gy: 4, amp: 0.55 }, { gx: 16, gy: 8, amp: 0.3 }, { gx: 32, gy: 16, amp: 0.15 }];
  for (const o of octaves) { // reixeta de valors aleatoris (la columna 0 es repeteix al final)
    o.lat = [];
    for (let j = 0; j <= o.gy; j++) {
      const row = [];
      for (let i = 0; i < o.gx; i++) row.push(rnd());
      o.lat.push(row);
    }
  }
  const sample = (o, u, v) => { // u, v en [0,1)
    const x = u * o.gx; const y = v * o.gy;
    const x0 = Math.floor(x); const y0 = Math.min(Math.floor(y), o.gy - 1);
    const fx = x - x0; const fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx); const sy = fy * fy * (3 - 2 * fy);
    const a = o.lat[y0][x0 % o.gx]; const b = o.lat[y0][(x0 + 1) % o.gx];
    const c = o.lat[y0 + 1][x0 % o.gx]; const e = o.lat[y0 + 1][(x0 + 1) % o.gx];
    return (a + (b - a) * sx) * (1 - sy) + (c + (e - c) * sx) * sy;
  };
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const levels = [ // [llindar, r, g, b, alfa]: blaus foscos i freds, molt subtils
    [0.56, 38, 56, 92, 46],
    [0.64, 32, 48, 82, 66],
    [0.72, 24, 38, 68, 84],
  ];
  for (let y = 0; y < h; y++) {
    const f = y / (h - 1);
    const fade = skySmooth(0.04, 0.16, f) * (1 - skySmooth(0.78, 0.96, f)); // sense núvols al zenit ni a l'horitzó
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (const o of octaves) v += sample(o, x / w, f * 0.999) * o.amp;
      v = v * fade + (1 - fade) * 0; // fora de la franja, no hi ha núvol
      let level = null;
      for (const l of levels) if (v >= l[0]) level = l;
      if (!level) continue;
      const i = (y * w + x) * 4;
      d[i] = level[1]; d[i + 1] = level[2]; d[i + 2] = level[3]; d[i + 3] = level[4];
    }
  }
  ctx.putImageData(img, 0, 0);
}

function createSky() {
  const group = new THREE.Group();
  group.name = 'Sky';
  const geometries = []; const materials = []; const textures = [];
  const track = (list, item) => { list.push(item); return item; };

  // --- Cúpula amb degradat (colors als vèrtexs + dithering: transició sense bandes) ---
  const domeGeo = track(geometries, new THREE.SphereGeometry(SKY.domeRadius, 24, 40));
  {
    const pos = domeGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cz = new THREE.Color(SKY_ZENITH); const ch = new THREE.Color(SKY_HORIZON); const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const t = skyClamp(pos.getY(i) / SKY.domeRadius, 0, 1); // 0 = horitzó, 1 = zenit
      tmp.lerpColors(ch, cz, Math.pow(t, 0.65));
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    domeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  const domeMat = track(materials, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, dithering: true,
  }));
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.name = 'SkyDome'; dome.renderOrder = -100; dome.frustumCulled = false;
  group.add(dome);

  // --- Estrelles: distribució no uniforme (banda més densa), evitant la zona de la lluna ---
  const rnd = skyRandom(777);
  const bandNormal = new THREE.Vector3(0.35, 0.8, -0.5).normalize(); // "camí de llet" molt subtil
  const dim = []; const bright = []; const twinkle = [[], [], []];
  const palette = [0xdfe8ff, 0xcdd9ff, 0xfff1d6, 0xffffff, 0xb8c8ff].map((h) => new THREE.Color(h));
  const dir = new THREE.Vector3();
  let placed = 0;
  for (let tries = 0; placed < SKY.starCount && tries < 60000; tries++) {
    const u = rnd() * 2 - 1; const a = rnd() * Math.PI * 2; const s = Math.sqrt(1 - u * u);
    dir.set(s * Math.cos(a), u, s * Math.sin(a));
    if (dir.y < 0.03) continue;                                   // només per sobre de l'horitzó
    if (dir.dot(SKY.moonDir) > Math.cos(0.17)) continue;          // la lluna i el seu halo queden nets
    const band = Math.abs(dir.dot(bandNormal));
    if (rnd() > 0.3 + 0.7 * Math.exp(-Math.pow(band / 0.22, 2))) continue; // més estrelles a la banda
    const kind = rnd();
    const base = palette[Math.floor(rnd() * palette.length)];
    const horizonFade = 0.35 + 0.65 * skySmooth(0.03, 0.3, dir.y); // més tènues a prop de l'horitzó
    let target; let lum;
    if (kind < 0.06) { target = bright; lum = 0.9 + rnd() * 0.1; }
    else if (kind < 0.14) { target = twinkle[Math.floor(rnd() * 3)]; lum = 0.8 + rnd() * 0.2; }
    else { target = dim; lum = 0.3 + rnd() * 0.45; }
    lum *= horizonFade;
    target.push(dir.x * SKY.starRadius, dir.y * SKY.starRadius, dir.z * SKY.starRadius, base.r * lum, base.g * lum, base.b * lum);
    placed += 1;
  }
  const starLayer = (data, size, order, animated) => {
    const n = data.length / 6;
    const p = new Float32Array(n * 3); const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = data[i * 6]; p[i * 3 + 1] = data[i * 6 + 1]; p[i * 3 + 2] = data[i * 6 + 2];
      c[i * 3] = data[i * 6 + 3]; c[i * 3 + 1] = data[i * 6 + 4]; c[i * 3 + 2] = data[i * 6 + 5];
    }
    const geo = track(geometries, new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    // Punts quadrats d'amplada fixa en píxels (sense atenuació): estrelles de píxel net.
    const mat = track(materials, new THREE.PointsMaterial({
      size, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false,
      transparent: animated, opacity: 1,
    }));
    const pts = new THREE.Points(geo, mat);
    pts.renderOrder = order; pts.frustumCulled = false;
    group.add(pts);
    return mat;
  };
  starLayer(dim, 2, -90, false);
  starLayer(bright, 3, -89, false);
  const twinkleMats = twinkle.map((data, i) => starLayer(data, i === 0 ? 3 : 2, -85 + i, true));
  const twinkleSpeed = [0.55, 0.8, 0.4];  // rad/s: períodes de 8 a 16 s
  const twinklePhase = [0, 2.1, 4.2];

  // --- Núvols: mitja cúpula amb textura transparent que gira molt lentament ---
  const cloudTex = track(textures, skyCanvasTexture(256, 64, true, paintClouds));
  const cloudGeo = track(geometries, new THREE.SphereGeometry(SKY.cloudRadius, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2));
  const cloudMat = track(materials, new THREE.MeshBasicMaterial({
    map: cloudTex, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false,
  }));
  const clouds = new THREE.Mesh(cloudGeo, cloudMat);
  clouds.name = 'SkyClouds'; clouds.renderOrder = -70; clouds.frustumCulled = false;
  group.add(clouds);

  // --- Halo i lluna: dos quads orientats cap a la càmera (el grup no gira, per tant fixos al món) ---
  const quad = track(geometries, new THREE.PlaneGeometry(1, 1));
  const haloTex = track(textures, skyCanvasTexture(128, 128, false, paintHalo));
  const haloMat = track(materials, new THREE.MeshBasicMaterial({
    map: haloTex, transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false,
  }));
  const halo = new THREE.Mesh(quad, haloMat);
  halo.name = 'MoonHalo'; halo.renderOrder = -60; halo.frustumCulled = false;
  halo.scale.set(SKY.haloSize, SKY.haloSize, 1);
  halo.position.copy(SKY.moonDir).multiplyScalar(SKY.moonRadius + 0.5);
  halo.lookAt(0, 0, 0); // el grup encara és a l'origen: la orientació és local i correcta
  group.add(halo);

  const moonTex = track(textures, skyCanvasTexture(64, 64, true, paintMoon));
  const moonMat = track(materials, new THREE.MeshBasicMaterial({
    map: moonTex, transparent: true, alphaTest: 0.5, fog: false, depthWrite: false,
  }));
  const moon = new THREE.Mesh(quad, moonMat);
  moon.name = 'Moon'; moon.renderOrder = -50; moon.frustumCulled = false;
  moon.scale.set(SKY.moonSize, SKY.moonSize, 1);
  moon.position.copy(SKY.moonDir).multiplyScalar(SKY.moonRadius);
  moon.lookAt(0, 0, 0);
  group.add(moon);

  scene.add(group);

  return {
    group,
    // Es crida a cada fotograma: segueix la càmera (només posició), anima núvols i parpelleig.
    update(dt, cam, seconds) {
      group.position.copy(cam.position);
      clouds.rotation.y += SKY.cloudSpeed * dt;
      for (let i = 0; i < twinkleMats.length; i++) {
        twinkleMats[i].opacity = 0.7 + 0.3 * Math.sin(seconds * twinkleSpeed[i] + twinklePhase[i]); // 0.4–1.0, lent
      }
    },
    dispose() {
      scene.remove(group);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

const sky = createSky();
// Alliberem els recursos GPU del cel en tancar/descarregar la pàgina.
window.addEventListener('pagehide', () => sky.dispose());

// -----------------------------------------------------
// 6. TERRA PROVISIONAL I POBLE
// -----------------------------------------------------
// MeshLambertMaterial és més lleuger que MeshStandardMaterial:
// ideal per a la teva AMD Radeon HD 6770M.
const ground = new THREE.Mesh(
  createGroundGeometry(200, [CRYPT.shaft.hole, BELFRY.tower.interior, WELL_HOLE, MANHOLE_HOLE]), // Fase Y: i el de la tapa de claveguera. Fase D.3: terra 200×200 amb el forat de l'escala de la cripta; Fase R: i el de l'interior del campanar (baixada a les clavegueres)
  new THREE.MeshLambertMaterial({ color: 0x2b2f38 })
);
ground.rotation.x = -Math.PI / 2; // El plànol és vertical per defecte; el posem horitzontal
scene.add(ground);

// Poble greybox (edificis, murs, font, arbre, atrezzo i fanals), construït
// a partir de les dades de src/world/layout.js.
const village = buildVillage(scene); const flashlight = createFlashlight(scene, camera);   // Fase N: llanterna del jugador (+ espatller de llum als materials)

// Col·lidors: es construeixen UNA sola vegada a partir del mateix layout.
// FURNITURE: bancs, altar i mobles (Fase B); STAIRS: escala de la casa C (Fase C); CEM_WALLS / CEM_PROPS: cementiri, inaccessible (Fase D.2)
const colliders = buildColliders({ BUILDINGS, WALLS, PROPS, FURNITURE, STAIRS });
// Fase D.2: el cementiri és visible però inaccessible. Els seus murs i atrezzo (CEM_WALLS, CEM_PROPS) afegeixen només obstacles.
colliders.push(...buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CEM_WALLS, CEM_PROPS }).filter((c) => !D4_REMOVED_COLLIDERS.includes(c.id))); // D.4: sense pal del cartell, sense el seu obstacle
// Fase D.3: cripta secreta (nivell −1), escala i tauleta de la caixa-pista. L'accés per la paret de l'altar només s'obre quan SD és 'open'
// (CH-N-B es parteix en dues peces; amb SD tancada tot és idèntic a abans).
colliders.push(...buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CRYPT_WALLS, CRYPT_PROPS }));
const cryptAccess = createCryptAccess(colliders, CRYPT);
// Fase D.4: la reixa del cementiri. Substitueix el collider sòlid de M-E3 pel pilar nord (sempre) i el bloc de l'obertura (fins que la reixa és oberta).
const cemeteryGate = createCemeteryGate(colliders, CEM_GATE, CEM_GATE_MECH);
// Fase E: el bloc sòlid del mausoleu (layout.js, intacte) se substitueix per parets, porta i envà; la porta s'obre amb KEY-C.
const mausoleum = createMausoleum(colliders, MAUSOLEUM, SLAB_PUZZLE);
// Fase F: el bloc sòlid del campanar (CH-T, layout.js intacte) se substitueix per parets i escala; la paret oest de la nau (CH-N-W) es parteix per deixar el pas de la porta.
const belfry = createBelfry(colliders, BELFRY); const sewer = createSewer(colliders, { B: BELFRY });   // Fase R: clavegueres (col·lisions, terra, puzle)

// Porta física de l'església (D1): dues fulles que giren. Les seves col·lisions (segments)
// s'afegeixen a la mateixa llista i es MOUEN amb les fulles; doors.js en calcula l'estat.
const churchDoor = createSwingDoor(DOORS.find((d) => d.id === 'D1'));
colliders.push(...churchDoor.colliders);
const churchDoorVisual = village.doors.D1;
const syncDoorVisual = () => churchDoorVisual.setAngles(churchDoor.leaves[0].angle, churchDoor.leaves[1].angle);
syncDoorVisual();

// Primer puzle (Fase B): inventari, calaix/arca, dues claus i porta secreta. Tota la lògica és a src/player/puzzle.js;
// aquí només es connecten la mirada, la tecla E, el HUD i el que es dibuixa (village.puzzle).
// Portes de les cases A, B i C (Fase C): comencen TANCADES; E les obre i les tanca. El seu obstacle de pas és a la mateixa llista.
const houseDoors = DOORS.filter((d) => d.house).map((d) => createHouseDoor(d));
for (const hd of houseDoors) colliders.push(hd.collider);
const houseDoorVisuals = village.doors;
const shownDoor = {};
function syncHouseDoors() { // només toca la geometria quan l'angle ha canviat
  for (const hd of houseDoors) {
    const a = hd.signedAngle;
    if (shownDoor[hd.id] !== a) { shownDoor[hd.id] = a; houseDoorVisuals[hd.id].setAngle(a); }
  }
}
syncHouseDoors();

// Terra i escala de la casa C (Fase C): l'alçada dels peus depèn de la posició i del nivell (src/player/floors.js).
const floors = createFloors({ ...FLOORS, slabs: [...FLOORS.slabs, ...CRYPT_FLOORS.slabs, ...sewer.slabs], stairs: [...FLOORS.stairs, ...CRYPT_FLOORS.stairs], levelSplitDown: CRYPT_FLOORS.levelSplitDown, surfaces: [sewer.surface, belfry.surface] });   // Fase F: l'escala de cargol del campanar és una superfície contínua
let playerLevel = 0;      // 0 = planta baixa, 1 = pis superior, −1 = cripta (Fase D.3)
let feetY = 0;            // alçada dels peus (la càmera és a feetY + EYE_HEIGHT, suavitzada)
let eyeY = EYE_HEIGHT;

// Línia de visió de les portes de casa: només obstacles massissos (parets, escales), no els mobles baixos.
const doorOccluders = buildColliders({ BUILDINGS, WALLS, PROPS: [], FURNITURE: [], STAIRS }).filter((c) => c.id !== 'CH-T'); // Fase F: el campanar ja és buit (les cordes s'han de poder veure des de dins)
const cryptOccluders = buildColliders({ BUILDINGS: [], WALLS: [], PROPS: [], CRYPT_WALLS }).filter((c) => !c.id.startsWith('CH-N-B-')); // les peces de CH-N-B no són obstacles de visió
const gameplay = createGameplay({ KEYS, SECRET_DOOR, churchDoor, houseDoors, occluders: doorOccluders, playerRadius: PLAYER_RADIUS, crypt: { def: CRYPT, occluders: cryptOccluders }, cemeteryGate: { gate: cemeteryGate, def: CEM_GATE, mech: CEM_GATE_MECH }, mausoleum: { mau: mausoleum, occluders: mausoleum.colliders.filter((c) => c.id !== 'MAU-PEDESTAL' && c.id !== 'MAU-LEAF') }, belfry: { bel: belfry }, narrative: { defs: [...withNarrativeOverrides(NARRATIVE_DOCS), ...sewer.docs], onRead: (id) => documents.discover(id) } }); sewer.attach(gameplay);
const cryptVisual = village.crypt;            // geometria i animacions de la cripta (grup propi, fora del poble)
const audioEngine = createAudioEngine({ storage: (() => { try { return window.localStorage; } catch (e) { return null; } })() });   // Fase G: un sol context d'àudio
const samples = createSamples(audioEngine); const fsamples = createSamples(audioEngine, { files: FINALE_FILES }); const whispers = createWhispers(); const cryptSounds = createCryptSounds(audioEngine, { override: (n) => n === 'stone' && samples.play('portaMausoleu') });   // Fase P: sons en fitxer
const _bodyBefore = new Set(document.body.children); const noteView = createNoteView(CRYPT); const readView = createReadView(); const sewerMap = createSewerMapNote(readView);   for (const c of document.body.children) if (!_bodyBefore.has(c)) c.classList.add('fv-hud');   // Fase Y: les notes/documents s'encongeixen al mòbil (responsiveUI.js)   // Fase I: lectura dels documents del món
// Fase D.4: sota terra la llum ambiental passa a un to CÀLID (el de les espelmes) i una mica més alta; a la superfície no canvia res.
const baseHemiSky = hemiLight.color.clone(); const baseHemiGround = hemiLight.groundColor.clone();
const deepHemiSky = new THREE.Color(CRYPT.ambient.hemiSkyDeep); const deepHemiGround = new THREE.Color(CRYPT.ambient.hemiGroundDeep);
const baseFogNear = scene.fog.near; const baseFogFar = scene.fog.far;
const baseFogColor = scene.fog.color.clone(); const deepFogColor = new THREE.Color(CRYPT.ambient.fogColorDeep);
let cryptLightTarget = 0; let cryptLightX = CRYPT.lights[0].x; let cryptLightY = CRYPT.lights[0].y; let cryptLightZ = CRYPT.lights[0].z; const CRYPT_LIGHTS = [...CRYPT.lights, ...SEWER_LIGHT_POINTS];
const puzzleVisual = village.puzzle;
const shown = { door: -1, drawer: -1, lid: -1, keys: {}, inserted: {} };
function syncPuzzleVisual() { // només toca la geometria quan l'estat ha canviat
  const sd = gameplay.secretDoor.progress();
  if (sd !== shown.door) { shown.door = sd; puzzleVisual.setSecretDoorProgress(sd); }
  for (const [id, key] of [['A-DRS', 'drawer'], ['B-CHS', 'lid']]) {
    const p = gameplay.containers[id].progress();
    if (p !== shown[key]) { shown[key] = p; puzzleVisual.setContainerProgress(id, p); }
  }
  for (const k of KEYS) {
    const vis = (gameplay.containers[k.container].isOpen() || gameplay.containers[k.container].progress() > 0.001) && !gameplay.hasKeyTaken(k.id);   // Fase O: també mentre es tanca
    if (vis !== shown.keys[k.id]) { shown.keys[k.id] = vis; puzzleVisual.setKeyVisible(k.id, vis); }
    const ins = gameplay.secretDoor.isInserted(k.id);
    if (ins !== shown.inserted[k.id]) { shown.inserted[k.id] = ins; puzzleVisual.setKeyInserted(k.id, ins); }
  }
}
const cemGateShown = { leaf: NaN, drop: NaN };
function syncCemeteryGateVisual() { // només toca la geometria quan l'estat ha canviat
  const h = village.cemeteryGate; if (!h) return;
  const a = cemeteryGate.leafAngle(); if (a !== cemGateShown.leaf) { cemGateShown.leaf = a; h.setLeafAngle(a); }
  const d = cemeteryGate.lockDrop(); if (d !== cemGateShown.drop) { cemGateShown.drop = d; h.setLockDrop(d); }
}

// ---------------------------------------------------------------------
// FASE E — MAUSOLEU: visuals, llum, sons i VISTA DE PROP DEL MECANISME DE LES LLOSES
// ---------------------------------------------------------------------
// Estat a src/player/mausoleum.js. Aquí només: (1) la geometria segueix l'estat, (2) la llum interior, (3) els sons i (4) el mode «tauler»:
// amb E davant del mecanisme la càmera s'acosta (0,7 s) i el ratolí passa a ser un cursor virtual (el punter segueix capturat, així Esc continua
// obrint la pausa). Arrossegar una llosa adjacent al forat la mou; un clic sense arrossegar també; les fletxes (o WASD) mouen la llosa que
// entra al forat des d'aquest costat. E surt. En pausa o en carregar una partida el mode es tanca a l'instant.
const mauVisual = village.mausoleum;
const slab = { state: 'off', t: 0, from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, cx: 0, cy: 0, hover: -1, drag: null, anim: null, doneAt: -1, hint: '' };
const mauShown = { door: NaN, secret: NaN, key: null, pose: {}, glow: {} };
const SLAB_PLANE_X = MAUSOLEUM.board.x + 0.04 + MAUSOLEUM.board.depth + 0.002;
const smooth01 = (t) => t * t * (3 - 2 * t);
const lerpAngle = (a, b, t) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * t; };
const slabCursor = document.createElement('div');   // cursor virtual: petit rombe ambre (no intercepta res)
slabCursor.style.cssText = 'position:fixed;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;display:none;pointer-events:none;z-index:15;border:2px solid #f2d27a;transform:rotate(45deg);background:rgba(242,210,122,0.18);box-shadow:0 0 8px #000;';
document.body.appendChild(slabCursor);
const _ray = new THREE.Vector3();
function slabCellAtCursor() {   // casella (0..8) sota el cursor, o -1; també retorna la posició fraccionària al tauler
  camera.updateMatrixWorld(true);
  const W = window.innerWidth; const H = window.innerHeight;
  _ray.set((slab.cx / W) * 2 - 1, -((slab.cy / H) * 2 - 1), 0.5).unproject(camera).sub(camera.position).normalize();
  if (Math.abs(_ray.x) < 1e-6) return { cell: -1, colF: NaN, rowF: NaN };
  const t = (SLAB_PLANE_X - camera.position.x) / _ray.x; if (t <= 0) return { cell: -1, colF: NaN, rowF: NaN };
  const B = MAUSOLEUM.board; const half = 1.5 * B.pitch;
  const colF = (B.zc + half - (camera.position.z + _ray.z * t)) / B.pitch; const rowF = (B.yc + half - (camera.position.y + _ray.y * t)) / B.pitch;
  const col = Math.floor(colF); const row = Math.floor(rowF);
  return { cell: col >= 0 && col < 3 && row >= 0 && row < 3 ? row * 3 + col : -1, colF, rowF };
}
function enterSlabMode() {
  if (slab.state !== 'off' || pause.paused || !isLocked()) return;
  slab.from = { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw, pitch };
  slab.state = 'in'; slab.t = 0; slab.drag = null; slab.hover = -1; slab.doneAt = -1;
  slab.cx = window.innerWidth / 2; slab.cy = window.innerHeight / 2;
  for (const k in keys) keys[k] = false; velocity.set(0, 0, 0);
}
function leaveSlabMode(instant) {
  if (slab.state === 'off') return;
  slab.drag = null; slab.hover = -1; slabCursor.style.display = 'none';
  if (instant) { slab.state = 'off'; slab.t = 0; camera.position.set(slab.from.x, slab.from.y, slab.from.z); camera.rotation.y = yaw; camera.rotation.x = pitch; return; }
  slab.state = 'out';
}
function slabTileAnimTarget(id) { const i = mausoleum.puzzle.cells.indexOf(id); return { r: Math.floor(i / 3), c: i % 3 }; }
function startSlabDrag() {
  if (slab.state !== 'on' || slab.drag) return;
  const h = slabCellAtCursor(); if (h.cell < 0 || !mausoleum.puzzle.canMove(h.cell)) return;
  const cells = mausoleum.puzzle.cells; const b = cells.indexOf(-1);
  const dr = Math.floor(b / 3) - Math.floor(h.cell / 3); const dc = (b % 3) - (h.cell % 3);
  slab.drag = { cell: h.cell, id: cells[h.cell], dr, dc, startRow: h.rowF, startCol: h.colF, t: 0, maxT: 0 };
}
function endSlabDrag() {
  const d = slab.drag; if (!d) return; slab.drag = null;
  if (d.t > 0.4 || d.maxT < 0.06) {   // arrossegat més de la meitat, o clic sense arrossegar → es mou
    const r = mausoleum.puzzle.move(d.cell);
    if (r.ok) { slab.anim[d.id] = { r: Math.floor(d.cell / 3) + d.dr * d.t, c: (d.cell % 3) + d.dc * d.t }; mauShown.pose[d.id] = null; cryptSounds.play('slab'); }
  } else slab.anim[d.id] = { r: Math.floor(d.cell / 3) + d.dr * d.t, c: (d.cell % 3) + d.dc * d.t };
}
function slabKeyMove(code) {   // la llosa que entra al forat des del costat oposat a la tecla
  const cells = mausoleum.puzzle.cells; const b = cells.indexOf(-1); const br = Math.floor(b / 3); const bc = b % 3;
  const d = { ArrowLeft: [0, 1], KeyA: [0, 1], ArrowRight: [0, -1], KeyD: [0, -1], ArrowUp: [1, 0], KeyW: [1, 0], ArrowDown: [-1, 0], KeyS: [-1, 0] }[code]; if (!d) return false;
  const r = br + d[0]; const c = bc + d[1]; if (r < 0 || r > 2 || c < 0 || c > 2) return true;
  const i = r * 3 + c; const id = cells[i]; const res = mausoleum.puzzle.move(i);
  if (res.ok) { slab.anim[id] = { r, c }; cryptSounds.play('slab'); }
  return true;
}
function updateSlabMode(dt) {   // després del moviment normal: la càmera, el cursor i la sortida automàtica un cop resolt
  if (slab.state === 'off') return;
  const V = MAUSOLEUM.board.view;
  if (slab.state === 'in') { slab.t += dt / V.seconds; if (slab.t >= 1) { slab.t = 1; slab.state = 'on'; } }
  else if (slab.state === 'out') { slab.t -= dt / V.seconds; if (slab.t <= 0) { slab.t = 0; slab.state = 'off'; camera.position.set(slab.from.x, slab.from.y, slab.from.z); camera.rotation.y = yaw; camera.rotation.x = pitch; slabCursor.style.display = 'none'; return; } }
  const e = smooth01(slab.t); const f = slab.from;
  camera.position.set(f.x + (V.x - f.x) * e, f.y + (V.y - f.y) * e, f.z + (V.z - f.z) * e);
  camera.rotation.y = lerpAngle(f.yaw, V.yaw, e); camera.rotation.x = f.pitch + (V.pitch - f.pitch) * e;
  if (slab.state === 'on') {
    const h = slabCellAtCursor(); slab.hover = h.cell;
    if (slab.drag) {
      const d = slab.drag; const proj = (h.colF - d.startCol) * d.dc + (h.rowF - d.startRow) * d.dr;
      d.t = Number.isFinite(proj) ? Math.max(0, Math.min(1, proj)) : d.t; d.maxT = Math.max(d.maxT, d.t);
    }
    slabCursor.style.display = 'block'; slabCursor.style.left = `${slab.cx}px`; slabCursor.style.top = `${slab.cy}px`;
    slabCursor.style.borderColor = slab.drag ? '#ffffff' : (slab.hover >= 0 && mausoleum.puzzle.canMove(slab.hover) ? '#f2d27a' : '#8d7d5d');
    if (mausoleum.puzzle.solved) {                           // un cop resolt, es deixa veure la il·luminació i se surt sol
      if (slab.doneAt < 0) slab.doneAt = gameTime + mausoleum.puzzle.glowSeconds() + 0.8;
      if (gameTime >= slab.doneAt) leaveSlabMode(false);
    }
  }
}
function syncMausoleumVisual(dt) {   // només toca la geometria quan l'estat ha canviat
  const h = mauVisual; if (!h) return;
  const da = mausoleum.doorAngle(); if (da !== mauShown.door) { mauShown.door = da; h.setDoorAngle(da); }
  const sp = mausoleum.secretProgress(); if (sp !== mauShown.secret) { mauShown.secret = sp; h.setSecretDrop(sp); }
  const kv = !mausoleum.keyTaken; if (kv !== mauShown.key) { mauShown.key = kv; h.setKeyVisible(kv); }
  const cells = mausoleum.puzzle.cells;
  if (!slab.anim) { slab.anim = {}; cells.forEach((id, i) => { if (id >= 0) slab.anim[id] = { r: Math.floor(i / 3), c: i % 3 }; }); mauShown.pose = {}; }
  const k = 1 - Math.exp(-22 * dt);
  for (const t of SLAB_PUZZLE.tiles) {
    const tgt = slabTileAnimTarget(t.id); const a = slab.anim[t.id]; let r; let c;
    if (slab.drag && slab.drag.id === t.id) { r = Math.floor(slab.drag.cell / 3) + slab.drag.dr * slab.drag.t; c = (slab.drag.cell % 3) + slab.drag.dc * slab.drag.t; slab.anim[t.id] = { r, c }; }
    else {
      a.r += (tgt.r - a.r) * k; a.c += (tgt.c - a.c) * k; if (Math.abs(tgt.r - a.r) < 0.002) a.r = tgt.r; if (Math.abs(tgt.c - a.c) < 0.002) a.c = tgt.c;
      r = a.r; c = a.c;
    }
    const sig = `${r.toFixed(3)}|${c.toFixed(3)}`; if (mauShown.pose[t.id] !== sig) { mauShown.pose[t.id] = sig; h.setSlabPose(t.id, r, c); }
  }
  // il·luminació progressiva dels canals, llosa a llosa pel recorregut (després, un pols suau)
  const lit = mausoleum.puzzle.litCount(); const path = mausoleum.puzzle.path; const pulse = mausoleum.puzzle.glowDone() ? 0.88 + 0.12 * Math.sin(gameTime * 2.4) : 1;
  for (const t of SLAB_PUZZLE.tiles) {
    const idx = path.findIndex((cell) => cells[cell] === t.id);
    const o = idx < 0 ? 0 : Math.max(0, Math.min(1, lit - idx)) * pulse; const q = o.toFixed(3);
    if (mauShown.glow[t.id] !== q) { mauShown.glow[t.id] = q; h.setSlabGlow(t.id, o); }
  }
}
let mauLightT = 0; let mauLightZ = MAUSOLEUM.light.hall.z;
const MAU_SOUND = { doorOpen: 'door', solved: 'glow', stone: 'stone', key: 'key' };
function mausoleumFrame(dt, seconds) {   // llum interior, sons i esdeveniments
  const px = camera.position.x; const pz = camera.position.z; const I = MAUSOLEUM.interior; const D = MAUSOLEUM.door;
  const inside = px > I.xMin - 0.2 && px < I.xMax + 0.2 && pz > I.zMin - 0.2 && pz < D.zMax + 0.2;
  const nearOpenDoor = mausoleum.isOpen() && Math.abs(px - 15) < 2.5 && pz > D.zMax - 0.1 && pz < D.zMax + 3;   // des de la porta oberta es veu la sala il·luminada
  const wantLight = (inside || nearOpenDoor) && playerLevel === 0 ? TL.mau.intensity * (0.94 + 0.04 * Math.sin(seconds * 7.3) + 0.02 * Math.sin(seconds * 19.1)) : 0;
  mauLightT += (wantLight - mauLightT) * Math.min(1, 6 * dt);
  const inChamber = pz < MAUSOLEUM.chamber.zMax + 0.2 && inside; const tz = inChamber ? MAUSOLEUM.light.chamber.z : MAUSOLEUM.light.hall.z;
  mauLightZ += (tz - mauLightZ) * (1 - Math.exp(-3 * dt));
  if (mauVisual) { mauVisual.light.intensity = mauLightT; mauVisual.light.position.set(MAUSOLEUM.light.hall.x, MAUSOLEUM.light.hall.y, mauLightZ); }
  for (const ev of mausoleum.drainEvents()) if (MAU_SOUND[ev.type]) cryptSounds.play(MAU_SOUND[ev.type]);
}
// ---- Fase F: campanar (llum, campanes que oscil·len, cordes, sons) ----
const belVisual = village.belfry; const belShown = { door: NaN }; const ropeT = [9, 9, 9];
const BEL_BELL_SOUND = { small: 'bellSmall', large: 'bellLarge', medium: 'bellMedium' };
let belLightT = 0; const belWarm = new THREE.Color();   // Fase J: la llum del campanar també il·lumina la porta i la planta baixa (belfryLightPlan)
function belfryFrame(dt, seconds) {
  const px = camera.position.x; const pz = camera.position.z;
  for (const ev of belfry.drainEvents()) {   // sons (el gest de l'usuari és la tecla E: l'AudioContext ja es pot crear)
    if (ev.type === 'doorOpen') cryptSounds.play('towerDoor');
    else if (ev.type === 'ring') { ropeT[ev.index] = 0; cryptSounds.play('rope'); cryptSounds.play(BEL_BELL_SOUND[ev.bell]); sewer.noteBell(ev.bell); if (!ev.correct && !ev.free) cryptSounds.play('wrong'); }
    else if (ev.type === 'resonance') cryptSounds.play('resonance');
  }
  if (!belVisual) return;
  const da = belfry.doorAngle(); if (da !== belShown.door) { belShown.door = da; belVisual.setDoorAngle(da); }
  for (let i = 0; i < BELFRY.bells.length; i++) {
    ropeT[i] += dt; belVisual.setRopePull(i, Math.max(0, 1 - ropeT[i] / 0.6));
    belVisual.setBellAngle(i, belfry.bellAngle(i) + belfry.bellTremble(i) * 0.05 * Math.sin(seconds * 41 + i * 2));
  }
  const L = BELFRY.light; const pl = belfryLightPlan(BELFRY, px, pz, feetY, belfry.isOpen());
  const want = pl.on ? pl.intensity * TL.bel.i * (belfry.solved ? 1.35 : 1) * (0.95 + 0.05 * Math.sin(seconds * 5.1) + belfry.bellTremble(0) * 0.4) : 0;
  belLightT += (want - belLightT) * Math.min(1, 6 * dt);
  belVisual.light.intensity = belLightT; belVisual.light.distance = pl.distance * TL.bel.d; belVisual.light.position.y = pl.y;
  belVisual.light.color.setHex(belfry.solved ? 0xb9d2ff : L.color).lerp(belWarm.setHex(pl.warmColor), belfry.solved ? 0 : pl.k);
}
const cryptShown = { disc: [NaN, NaN, NaN], seal: -1, unlock: -1, lid: -1, key: null, sel: -2 };
function syncCryptVisual(px, pz, dirX, dirZ, t) { // només toca la geometria quan l'estat ha canviat
  const cg = gameplay.crypt; const h = cryptVisual.handles;
  for (let i = 0; i < 3; i++) { const a = cg.puzzle.discAngle(i); if (a !== cryptShown.disc[i]) { cryptShown.disc[i] = a; h.setDiscAngle(i, a); } }
  const seal = cg.puzzle.sealProgress(); if (seal !== cryptShown.seal) { cryptShown.seal = seal; h.setSeal(seal); }
  const un = cg.sarcophagus.unlockProgress(); if (un !== cryptShown.unlock) { cryptShown.unlock = un; h.setSarcUnlock(un); }
  const lid = cg.sarcophagus.lidProgress(); if (lid !== cryptShown.lid) { cryptShown.lid = lid; h.setLid(lid); }
  const kv = cg.sarcophagus.keyVisible() && !cg.sarcophagus.keyTaken(); if (kv !== cryptShown.key) { cryptShown.key = kv; h.setKeyVisible(kv); }
  const sel = !cg.puzzle.solved() && gameplay.target && gameplay.target.id === 'CR-DISCS' ? cg.puzzle.aimedDisc(px, pz, dirX, dirZ) : -1;
  if (sel !== cryptShown.sel) { cryptShown.sel = sel; h.setSelectedDisc(sel); }
}
const CRYPT_SOUND = { disc: 'disc', solved: 'solved', mechanism: 'mechanism', lid: 'lid', key: 'key', note: 'note' }; const SEWER_SOUND = { pickup: 'key', insert: 'disc', wrong: 'lid', solved: 'mechanism', gate: 'mechanism', bat: 'bat', sting: 'sting' };
function cryptFrame(dt, seconds) { // arbres d'accés, llum, visibilitat i sons de la cripta
  const px = camera.position.x; const pz = camera.position.z;
  cryptAccess.sync(gameplay.secretDoor.state);
  const view = undergroundView(feetY, px, pz, CRYPT);
  village.root.visible = view.villageVisible;
  cryptVisual.interior.visible = view.interiorVisible;
  hemiLight.intensity = view.hemi * (1 + (ART_SCALE.hemi - 1) * (1 - view.fogT)); moonLight.intensity = view.moon * (1 + (ART_SCALE.moon - 1) * (1 - view.fogT));   // Fase K: factor només a la superfície
  hemiLight.color.copy(baseHemiSky).lerp(deepHemiSky, view.fogT); hemiLight.groundColor.copy(baseHemiGround).lerp(deepHemiGround, view.fogT);
  scene.fog.near = baseFogNear + (view.fogNearDeep - baseFogNear) * view.fogT;
  scene.fog.far = baseFogFar + (view.fogFarDeep - baseFogFar) * view.fogT;
  scene.fog.color.copy(baseFogColor).lerp(deepFogColor, view.fogT);
  // Una sola llum puntual: s'apropa al racó d'espelmes més proper (suau) i parpelleja.
  let best = CRYPT.lights[0]; let bd = Infinity;
  for (const l of CRYPT_LIGHTS) { const d = Math.hypot(l.x - px, l.z - pz); if (d < bd) { bd = d; best = l; } }
  const k = 1 - Math.exp(-3 * dt);
  cryptLightX += (best.x - cryptLightX) * k; cryptLightY += (best.y - cryptLightY) * k; cryptLightZ += (best.z - cryptLightZ) * k;
  cryptVisual.light.position.set(cryptLightX, cryptLightY, cryptLightZ);
  const want = view.lightOn ? TL.crypt.intensity * (0.93 + 0.04 * Math.sin(seconds * 9.1) + 0.03 * Math.sin(seconds * 23.7)) : 0;
  cryptLightTarget += (want - cryptLightTarget) * Math.min(1, 6 * dt);
  cryptVisual.light.intensity = cryptLightTarget;
  for (const ev of gameplay.crypt.drainEvents()) if (CRYPT_SOUND[ev.type]) cryptSounds.play(CRYPT_SOUND[ev.type]);
  noteView.setVisible(gameplay.crypt.note.isOpen()); readView.show(gameplay.reader.current()); sewerMap.sync(gameplay.reader.current()); sewer.update(dt, px, pz, feetY); if (village.sewer) village.sewer.sync(sewer, feetY); for (const ev of sewer.drainEvents()) { if (SCARE_AUDIO[ev.type] && fsamples.play(SCARE_AUDIO[ev.type].id, SCARE_AUDIO[ev.type])) continue; if (SEWER_SOUND[ev.type]) cryptSounds.play(SEWER_SOUND[ev.type]); }   // Fase I; Fase R (clavegueres)
}
const moveResult = createMoveResult(); // objecte reutilitzat cada fotograma (sense crear brossa)

// -----------------------------------------------------
// 7. CAPA D'INSTRUCCIONS (overlay)
// -----------------------------------------------------
// Fase D.4: pantalla inicial «EL POBLE» (src/ui/titleScreen.js); main.js només la mostra/amaga amb `overlay.style.display`.
installTheme();
document.title = GAME_TITLE;
const overlay = createTitleScreen(document.body, {   // Fase K: Nova partida / Continuar / Controls (`hasSave` no usa `storage`: es declara més avall)
  hasSave: () => { try { return readSave(window.localStorage).status === 'ok'; } catch (e) { return false; } },
  onNew: () => { audioEngine.unlock(); requestLock(); }, onContinue: () => { audioEngine.unlock(); const r = doLoad(); if (r.ok) requestLock(); return r; } });

// Indicador de la porta (només visible a prop de la porta de l'església, amb el ratolí capturat).
// pointer-events: none → no intercepta clics ni afecta el pointer lock.
const doorHint = document.createElement('div'); doorHint.className = 'fv-hud'; // indicació de la tecla E (només amb un objecte interactuable davant)
doorHint.style.cssText = `
  position: fixed; left: 50%; bottom: 12%; transform: translateX(-50%);
  padding: 6px 14px; display: none; pointer-events: none; user-select: none;
  background: rgba(5, 5, 7, 0.72); color: ${COLORS.bone}; border-radius: 0; border-bottom: 2px solid ${COLORS.line};
  font-family: ${FONT_PIXEL}; font-synthesis: none; font-size: ${PIXEL_GRID}px; line-height: 1.1; letter-spacing: 0.04em;
`;
document.body.appendChild(doorHint);
// Missatges (examinar la porta, recollir una clau...) i inventari mínim. Tots amb pointer-events: none.
const messageBox = document.createElement('div'); messageBox.className = 'fv-hud';
messageBox.style.cssText = `
  position: fixed; left: 50%; bottom: 20%; transform: translateX(-50%); max-width: min(78%, 900px);
  padding: 10px 18px; display: none; pointer-events: none; user-select: none; text-align: center;
  background: rgba(5, 5, 7, 0.78); color: ${COLORS.bone}; border-radius: 0; border-left: 3px solid ${COLORS.boneDim};
  font-family: ${FONT_PIXEL}; font-synthesis: none; font-size: ${PIXEL_GRID}px; line-height: 1.25; letter-spacing: 0.02em;
`;
document.body.appendChild(messageBox);
const inventoryBox = document.createElement('div'); inventoryBox.className = 'fv-hud';
inventoryBox.style.cssText = `
  position: fixed; left: 16px; top: 16px; padding: 8px 12px; display: none; pointer-events: none; user-select: none;
  background: rgba(5, 5, 7, 0.72); color: ${COLORS.bone}; border-radius: 0; border-left: 3px solid ${COLORS.boneDim};
  font-family: ${FONT_PIXEL}; font-synthesis: none; font-size: ${TEXT_MIN}px; line-height: 1.25; letter-spacing: 0.02em; max-width: calc(100vw - 56px);
`;
document.body.appendChild(inventoryBox);

// -----------------------------------------------------
// 8. POINTER LOCK (captura del ratolí)
// -----------------------------------------------------
// Només es pot activar com a resposta a un clic de l'usuari.
// Fase X: en pantalles tàctils no hi ha pointer lock; «capturat» vol dir «jugant» (pause.locked) i la pausa es fa amb el botó II.
const touchMode = isTouchDevice(window);
function isLocked() { return touchMode ? pause.locked : document.pointerLockElement === renderer.domElement; }
function requestLock() {
  if (touchMode) {
    try { const el = document.documentElement; if (!document.fullscreenElement && el.requestFullscreen) { const f = el.requestFullscreen(); if (f && f.catch) f.catch(() => {}); } if (screen.orientation && screen.orientation.lock) { const o = screen.orientation.lock('landscape'); if (o && o.catch) o.catch(() => {}); } } catch (e) { /* no passa res: es juga igual */ }
    applyLock(true); return;
  }
  const r = renderer.domElement.requestPointerLock();
  if (r && typeof r.catch === 'function') r.catch(() => { pause.onLockError(); pauseMenu.setHint('El navegador no ha deixat recuperar el ratolí. Torna a fer clic a "Tornar al joc".'); });
}

// Aquest esdeveniment salta quan el ratolí es captura o s'allibera. ESC amb el ratolí capturat NOMÉS el desactiva (el navegador no
// envia cap `keydown`): per això la pausa neix aquí (Fase D.3.1). Mentre hi ha pausa, el joc no avança (vegeu animate()).
// Fase Z3.2: el menú de pausa només s'obre amb P o ESC. Si el navegador allibera el ratolí perquè la finestra perd el focus (volum,
// brillantor, una altra aplicació…), el joc es congela però NO s'obre el menú: un clic (o P) el reprèn.
let lastBlurAt = -Infinity; let softPause = false;
window.addEventListener('blur', () => { lastBlurAt = performance.now(); });
const softHint = document.createElement('div');
softHint.textContent = 'Joc aturat. Fes clic o prem P per continuar.';
softHint.style.cssText = `position:fixed;left:50%;bottom:8%;transform:translateX(-50%);padding:8px 16px;background:rgba(0,0,0,.7);color:#cbbf9f;font-family:${FONT_PIXEL};font-size:${TEXT_MIN}px;z-index:20;display:none;pointer-events:none`;
document.body.appendChild(softHint);
function lostByFocus() { return !touchMode && pause.started && !pKeyExit && (!document.hasFocus() || document.visibilityState === 'hidden' || performance.now() - lastBlurAt < 600); }
let pKeyExit = false;
document.addEventListener('mousedown', () => { if (softPause && !touchMode) { try { pause.resume(); } catch (e) { /* cal un altre clic */ } } });
document.addEventListener('pointerlockchange', () => applyLock(document.pointerLockElement === renderer.domElement));
function applyLock(locked) {
  pause.onLockChange(locked);
  if (locked) { softPause = false; softHint.style.display = 'none'; }
  const soft = !locked && lostByFocus(); pKeyExit = false;
  if (locked) { audioEngine.unlock(); audio.onResume(); } else { audio.onPause(); gameplay.reader.close(); }   // Fase G: l'àudio es crea amb el clic i se suspèn en pausa
  if (!locked) leaveSlabMode(true);   // Fase E: en pausa el tauler es tanca a l'instant (l'estat de les lloses es manté)
  if (locked) {
    overlay.style.display = 'none'; pauseMenu.hide();
  } else {
    // Si sortim, esborrem les tecles premudes i la velocitat perquè el jugador no segueixi caminant sol.
    for (const key in keys) keys[key] = false;
    velocity.set(0, 0, 0);
    if (soft) { softPause = true; overlay.style.display = 'none'; pauseMenu.hide(); softHint.style.display = 'block'; }
    else if (pause.started) { overlay.style.display = 'none'; pauseMenu.show(); } else overlay.style.display = 'flex';
  }
}

document.addEventListener('pointerlockerror', () => {
  console.warn('No s\'ha pogut capturar el ratolí.');
  pause.onLockError();
  if (pause.started) pauseMenu.setHint('No s\'ha pogut recuperar el ratolí. Torna a fer clic a "Tornar al joc".');
});

// -----------------------------------------------------
// 9. ENTRADA: TECLAT I RATOLÍ
// -----------------------------------------------------
const keys = { forward: false, back: false, left: false, right: false };

// Fem servir event.code (posició física de la tecla), així WASD funciona
// igual amb qualsevol disposició de teclat.
function setKey(code, pressed) {
  if (slab.state !== 'off') return;   // Fase E: amb el tauler de prop, WASD no mou el jugador
  if (code === 'KeyW') keys.forward = pressed;
  if (code === 'KeyS') keys.back = pressed;
  if (code === 'KeyA') keys.left = pressed;
  if (code === 'KeyD') keys.right = pressed;
}
document.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') { // només arriba amb el ratolí lliure (menú de pausa obert): reprèn la partida
    if (pause.paused && !e.repeat) pause.onEscape();
    return;
  }
  if (e.code === 'KeyP' && !e.repeat && pause.started && !chamUI.isOpen) {   // Fase Z3.2: P obre i tanca el menú de pausa (com ESC); P compta com a gest de l'usuari i el navegador sí deixa recuperar el ratolí
    if (isLocked()) { pKeyExit = true; if (touchMode) applyLock(false); else document.exitPointerLock(); }
    else if (pause.paused || softPause) pause.resume();
    return;
  }
  if (slab.state !== 'off' && isLocked()) {   // Fase E: mode tauler
    if (e.code === 'KeyE' && !e.repeat) leaveSlabMode(false);
    else if (e.code === 'KeyR' && !e.repeat && slab.state === 'on' && !slab.drag && !mausoleum.puzzle.solved) { mausoleum.puzzle.reset(); cryptSounds.play('slab'); }   // les lloses tornen lliscant soles: syncMausoleumVisual les mou cap a la seva casella   // Fase E.2: R reinicia el tauler
    else if (slab.state === 'on' && !slab.drag && !mausoleum.puzzle.solved && /^(Arrow|Key[WASD])/.test(e.code) && slabKeyMove(e.code)) e.preventDefault();
    return;
  }
  if (isLocked()) setKey(e.code, true); // en pausa no s'acumulen tecles
  // E: interacciona amb UN SOL objecte (el més proper i davant dels ulls): porta de l'església, calaix, arca, clau
  // o porta secreta. Només amb el ratolí capturat i sense repetició de tecla.
  if (e.code === 'KeyE' && !e.repeat && (document.pointerLockElement === renderer.domElement || (touchMode && pause.locked))) {
    gameplay.pressE(camera.position.x, camera.position.z, -Math.sin(yaw), -Math.cos(yaw), { level: playerLevel, feetY });
    if (mausoleum.takePuzzleRequest()) enterSlabMode();   // Fase E: E davant del mecanisme de lloses
  }
});
document.addEventListener('keyup', (e) => setKey(e.code, false));
document.addEventListener('mousedown', (e) => { if (e.button === 0 && slab.state === 'on' && document.pointerLockElement === renderer.domElement) startSlabDrag(); });
document.addEventListener('mouseup', (e) => { if (e.button === 0) endSlabDrag(); });

// Rotació de la càmera:
// yaw = girar a esquerra/dreta, pitch = mirar amunt/avall (en radians).
let yaw = 0;
let pitch = 0;
// Fase Z3.4: navegació pel menú de pausa amb comandament (el menú és DOM: es mou el focus entre els seus botons).
const menuNav = {
  visible: () => pauseMenu.isVisible(),
  buttons: () => Array.from(pauseMenu.element.querySelectorAll('button')).filter((b) => b.offsetParent !== null),
  move(dir) {   // navegació espacial: tria el botó més proper en la direcció demanada (pestanyes en horitzontal, contingut cap avall)
    const bs = this.buttons(); if (!bs.length) return; const cur = bs.indexOf(document.activeElement);
    const go = (b) => { if (b.dataset.tab && b.dataset.tab !== pauseMenu.tab) pauseMenu.select(b.dataset.tab); b.focus({ focusVisible: true }); b.scrollIntoView({ block: 'nearest' }); };   // en caure sobre una pestanya, s'obre (després, avall entra al contingut)
    if (cur < 0) { go(pauseMenu.element.querySelector(`button[data-tab="${pauseMenu.tab}"]`) || bs[0]); return; }
    const c = (b) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const [cx, cy] = c(bs[cur]); const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir]; let best = null; let bestScore = Infinity;
    bs.forEach((b, i) => { if (i === cur) return; const [x, y] = c(b); const dx = x - cx; const dy = y - cy; const along = dx * v[0] + dy * v[1]; if (along < 4) return; const perp = Math.abs(dx * v[1] - dy * v[0]); const score = along + 2.5 * perp; if (score < bestScore) { bestScore = score; best = b; } });
    if (best && dir === 'up' && best.dataset.tab && !bs[cur].dataset.tab) best = pauseMenu.element.querySelector(`button[data-tab="${pauseMenu.tab}"]`) || best;   // des del contingut, amunt torna a la pestanya oberta
    if (best) go(best);
  },
  activate() { const a = document.activeElement; if (a && pauseMenu.element.contains(a) && a.tagName === 'BUTTON') a.click(); else this.move(1); },
  tab(d) { const ids = Array.from(pauseMenu.element.querySelectorAll('button[data-tab]')).map((b) => b.dataset.tab); const i = Math.max(0, ids.indexOf(pauseMenu.tab)); pauseMenu.select(ids[(i + d + ids.length) % ids.length]); const t = pauseMenu.element.querySelector(`button[data-tab="${pauseMenu.tab}"]`); if (t) t.focus({ focusVisible: true }); },
  scroll(dy) { const c = pauseMenu.element.querySelector('.fv-content'); if (c) c.scrollTop += dy; },
};
{ const st = document.createElement('style'); st.textContent = '.fv-pause button:focus { outline: 2px solid #e2dcc8; outline-offset: 2px; }'; document.head.appendChild(st); }
const MAX_PITCH = Math.PI / 2 - 0.05; createGamepad({ active: () => isLocked(), slab: () => slab.state, key: (c, d) => document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })), look: (dx, dy) => { yaw -= dx; pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch - dy)); }, cursor: (dx, dy) => { slab.cx = Math.max(0, Math.min(window.innerWidth, slab.cx + dx)); slab.cy = Math.max(0, Math.min(window.innerHeight, slab.cy + dy)); }, drag: (on) => (on ? startSlabDrag() : endSlabDrag()), pause: () => { pKeyExit = true; document.exitPointerLock(); }, menu: menuNav, resume: () => { try { requestLock(); } catch (e) { /* cal un clic */ } } }).start();   // Gairebé 90° (sense girar el cap del revés); Fase R4: comandament
// Fase X: controls tàctils (mòbil/tauleta). Només es munten en dispositius tàctils; teclat, ratolí i comandament no canvien.
const touchUI = touchMode ? createTouchControls({ doc: document, win: window,
  key: (c, d) => document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })),
  look: (dx, dy) => { if (chamUI.isOpen) { chamUI.handleMove(dx, dy); return; } yaw -= dx * TOUCH.lookSens; pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch - dy * TOUCH.lookSens)); },
  pointerDown: (x, y) => { slab.cx = x; slab.cy = y; startSlabDrag(); },
  pointerMove: (x, y) => { if (slab.state === 'on') { slab.cx = Math.max(0, Math.min(window.innerWidth, x)); slab.cy = Math.max(0, Math.min(window.innerHeight, y)); } },
  pointerUp: () => endSlabDrag(), tap: () => { if (chamUI.kind === 'pent') chamUI.handleClick(); },
  onPause: () => { if (pause.locked) applyLock(false); },
  mode: () => (!pause.locked ? 'off' : slab.state !== 'off' ? 'slab' : chamUI.isOpen ? chamUI.kind : 'play') }) : null;

document.addEventListener('mousemove', (e) => {
  // Només girem si el ratolí està capturat i el moviment és fiable (sense el salt que alguns navegadors fan en recuperar el ratolí).
  if (document.pointerLockElement !== renderer.domElement) return;
  if (!pause.acceptMouse(e.movementX, e.movementY)) return;
  if (slab.state !== 'off') {   // Fase E: el ratolí mou el cursor virtual del tauler, no la càmera
    if (slab.state === 'on') { slab.cx = Math.max(0, Math.min(window.innerWidth, slab.cx + e.movementX)); slab.cy = Math.max(0, Math.min(window.innerHeight, slab.cy + e.movementY)); }
    return;
  }
  yaw -= Math.max(-70, Math.min(70, e.movementX)) * MOUSE_SENSITIVITY;   // R4: un sol esdeveniment no pot fer girar la càmera de cop
  pitch -= Math.max(-70, Math.min(70, e.movementY)) * MOUSE_SENSITIVITY;
  // Limitem el pitch perquè no es pugui fer una volta completa.
  pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch));
});

// -----------------------------------------------------
// 10. MOVIMENT
// -----------------------------------------------------
let playSeconds = 0;                         // Fase Z3: temps de partida (s) per a les estadístiques del final (es desa amb la partida)
let gameTime = 0;                            // segons de joc (no avança en pausa)
const velocity = new THREE.Vector3();        // Velocitat actual (suavitzada)
const targetVelocity = new THREE.Vector3();  // Velocitat que volem aconseguir
const forwardDir = new THREE.Vector3();
const rightDir = new THREE.Vector3();

function updateHud() { // indicació d'E, missatge i inventari
  const locked = isLocked();
  const hintText = locked && slab.state === 'on' ? (mausoleum.puzzle.solved ? '' : 'Arrossega les lloses al forat - R - reiniciar - E - sortir') : locked && slab.state !== 'off' ? '' : locked ? (gameplay.prompt || gameplay.hint(camera.position.x, camera.position.z)) : ''; // sense objectiu: indicació discreta de l'altar (D.3)
  if (doorHint.textContent !== hintText) { doorHint.textContent = hintText; doorHint.style.display = hintText ? 'block' : 'none'; }
  const msgText = gameplay.message || sewer.message || collectibles.message || cabinets.message || gardenPuzzle.message;
  if (messageBox.textContent !== msgText) { messageBox.textContent = msgText; messageBox.style.display = msgText ? 'block' : 'none'; }
  const inv = gameplay.inventory.list();
  const invText = inv.length ? `Inventari - ${inv.map((i) => i.name).join(' · ')}   (${inv.length}/${KEYS.length + 1 + (gameplay.inventory.has(MAUSOLEUM.key.id) ? 1 : 0)} claus)` : '';
  if (inventoryBox.textContent !== invText) { inventoryBox.textContent = invText; inventoryBox.style.display = invText ? 'block' : 'none'; }
}

function updatePlayer(dt) {
  gameTime += dt;   // rellotge de joc: s'atura en pausa (efectes dependents del temps: parpelleig de la llum, cel, etc.)
  // Direccions "endavant" i "dreta" segons cap a on mira el jugador (només horitzontal).
  forwardDir.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  rightDir.set(Math.cos(yaw), 0, -Math.sin(yaw));

  // Sumem les direccions segons les tecles premudes.
  targetVelocity.set(0, 0, 0);
  if (keys.forward) targetVelocity.add(forwardDir);
  if (keys.back) targetVelocity.sub(forwardDir);
  if (keys.right) targetVelocity.add(rightDir);
  if (keys.left) targetVelocity.sub(rightDir);

  // Normalitzem perquè caminar en diagonal no sigui més ràpid.
  if (targetVelocity.lengthSq() > 0) {
    targetVelocity.normalize().multiplyScalar(WALK_SPEED);
  }

  // Apropem la velocitat actual a la desitjada: arrencada i frenada suaus però àgils.
  const blend = Math.min(1, ACCELERATION * dt);
  velocity.lerp(targetVelocity, blend);

  // Apliquem el moviment amb col·lisions: movePlayer() empeny el jugador fora
  // de parets i objectes i el deixa lliscar al llarg d'ells.
  // Primer la porta (les fulles cedeixen si el jugador les empeny o s'animen amb E) i després el moviment:
  // així movePlayer() ja veu les fulles a la seva posició real d'aquest fotograma.
  const doorStep = churchDoor.update(dt, camera.position.x, camera.position.z, velocity.x * dt, velocity.z * dt, PLAYER_RADIUS, colliders);
  if (doorStep.nudged) { // una fulla animada amb E ha empès el jugador cap enrere (de forma segura)
    camera.position.x = doorStep.x;
    camera.position.z = doorStep.z;
  }
  movePlayer(
    camera.position.x, camera.position.z,   // posició actual
    velocity.x * dt, velocity.z * dt,       // desplaçament d'aquest fotograma
    PLAYER_RADIUS, colliders, moveResult, playerLevel
  );
  camera.position.x = moveResult.x;
  camera.position.z = moveResult.z;

  // Límits del mapa (seguretat: el poble ja queda tancat pels murs).
  camera.position.x = Math.max(-MAP_LIMIT, Math.min(MAP_LIMIT, camera.position.x));
  camera.position.z = Math.max(-MAP_LIMIT, Math.min(MAP_LIMIT, camera.position.z));

  // Terra: pla a y = 0 excepte a la casa C (escala i pis superior). L'alçada dels peus surt de la posició i el nivell;
  // els ulls hi van darrere, suavitzats (sense salts a cada graó).
  const fl = floors.resolve(camera.position.x, camera.position.z, playerLevel, feetY);   // feetY = alçada anterior: l'escala de cargol tria la volta on ja ets
  feetY = fl.y; playerLevel = fl.level; belfry.setPlayerY(feetY);
  eyeY = smoothHeight(eyeY, feetY + EYE_HEIGHT, dt);
  camera.position.y = eyeY;

  syncDoorVisual(); // la fulla dibuixada segueix la de la física (no toca res si no s'ha mogut)

  // Puzle: l'estat avança i el que es veu el segueix; després el HUD (indicació d'E, missatge i inventari).
  gameplay.update(dt, camera.position.x, camera.position.z, -Math.sin(yaw), -Math.cos(yaw), { level: playerLevel, feetY });
  syncPuzzleVisual();
  syncHouseDoors();
  syncCemeteryGateVisual();
  syncMausoleumVisual(dt); mausoleumFrame(dt, gameTime);
  belfryFrame(dt, gameTime);
  cryptFrame(dt, gameTime);
  syncCryptVisual(camera.position.x, camera.position.z, -Math.sin(yaw), -Math.cos(yaw));
  trackProgress();
  updateHud(); finaleDir.update(dt); gardenPuzzle.update(dt); chamUI.update(dt); if (touchUI) touchUI.update(); if (village.garden) village.garden.setPuzzle(gardenPuzzle.view());   // Fase T: seqüència final / pou / jardí (pot forçar la pose del jugador)

  // Apliquem la rotació a la càmera.
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
  updateSlabMode(dt);   // Fase E: si el tauler és de prop, la càmera i el cursor hi manen
}

// -----------------------------------------------------
// 10b. PAUSA, DOCUMENTS, MAPA, DESAR I CARREGAR (Fase D.3.1)
// -----------------------------------------------------
// La lògica és als mòduls: game/pauseState.js (pausa i pointer lock), game/saveGame.js (desar/validar/carregar), player/documents.js,
// world/mapData.js i ui/pauseMenu.js. Aquí només es connecten amb el joc.
const pause = createPauseController({ requestLock: () => requestLock() });
const documents = createDocuments([...documentDefs(CRYPT), ...sewer.docs.map((d) => ({ id: d.id, title: d.title, source: `${d.date} - ${d.source}`, text: d.text, symbols: [] }))]);   // Fase R: carta i quadern de les clavegueres
const mapData = buildMapData(LAYOUT_ALL);
const mapProgress = createMapProgress(mapData);
const houseDoorIds = DOORS.filter((d) => d.house).map((d) => d.id);
const churchSwing = DOORS.find((d) => d.id === 'D1').swing;
const saveDefs = {
  KEYS, CRYPT, SECRET_DOOR, houseDoorIds,
  churchLimits: { min: (churchSwing.minAngleDeg * Math.PI) / 180, max: (churchSwing.maxAngleDeg * Math.PI) / 180 },
  documentIds: documents.knownIds(), noteDocumentId: DOCUMENT_IDS.symbolNote, zoneIds: mapData.zones.map((z) => z.id),
  levelSplit: FLOORS.levelSplit, levelSplitDown: CRYPT_FLOORS.levelSplitDown, mapLimit: MAP_LIMIT, CEM_AREA,
  MAUSOLEUM, SLAB_PUZZLE,   // Fase E
  collectibleIds: COLLECTIBLES.map((c) => c.id),   // Fase Z3
  BELFRY, SEWER: sewer.saveDefs,   // Fase F; Fase R (clavegueres)
};
let storage = null;
try { storage = window.localStorage; } catch (e) { storage = null; }

function getPose() { return { x: camera.position.x, z: camera.position.z, yaw, pitch, level: playerLevel, feetY }; }
function setPose(p) {
  camera.position.x = p.x; camera.position.z = p.z; yaw = p.yaw; pitch = p.pitch;
  const fl = floors.resolve(p.x, p.z, p.level, p.feetY); feetY = fl.y; playerLevel = fl.level; belfry.setPlayerY(feetY);   // l'alçada surt del terra, no de la dada desada
  eyeY = feetY + EYE_HEIGHT; camera.position.y = eyeY;
  velocity.set(0, 0, 0);
  camera.rotation.y = yaw; camera.rotation.x = pitch; finaleDir.reset(p);   // Fase U: la fase de la seqüència final depèn d'on s'apareix (sala o jardí)
}
const mapFlags = () => ({ sdOpen: gameplay.secretDoor.state === 'open', cemeteryOpen: cemeteryGate.isOpen() }); // Fase D.4: el cementiri és accessible quan la reixa és oberta
function trackProgress() { // documents descoberts i zones del mapa (cada fotograma de joc; molt barat)
  if (gameplay.crypt && gameplay.crypt.note.seen()) documents.discover(DOCUMENT_IDS.symbolNote);
  mapProgress.update(camera.position.x, camera.position.z, playerLevel, mapFlags());
}
const saveCtx = () => ({ extras: { snapshot: () => ({ collectibles: collectibles.snapshot(), playSeconds: Math.round(playSeconds) }), restore: (x) => { collectibles.restore(x.collectibles); collectView.setAllVisible(collectibles.snapshot()); playSeconds = x.playSeconds; } }, gameplay: sewer.saveView(gameplay), getPose, setPose, documents, mapProgress, colliders, radius: PLAYER_RADIUS, mapLimit: MAP_LIMIT, afterRestore: () => { cryptAccess.sync(gameplay.secretDoor.state); leaveSlabMode(true); slab.anim = null; } });

// Després de carregar: la geometria, la llum i el HUD es posen al dia sense fer avançar el temps de joc.
function refreshWorld() {
  syncDoorVisual(); syncPuzzleVisual(); syncHouseDoors(); syncCemeteryGateVisual(); syncMausoleumVisual(0); belfryFrame(0, gameTime);
  cryptFrame(0, gameTime);
  syncCryptVisual(camera.position.x, camera.position.z, -Math.sin(yaw), -Math.cos(yaw));
  trackProgress(); updateHud();
}
function doSave() {
  if (!storage) return { ok: false, message: 'El navegador no permet desar (emmagatzematge no disponible).' };
  trackProgress();
  const c = canSave(saveCtx());
  if (!c.ok) return { ok: false, message: c.reason };
  const data = captureState(saveCtx());
  const w = writeSave(storage, data);
  return w.ok ? { ok: true, message: `Partida guardada (${formatSavedAt(data.savedAt)}).` } : { ok: false, message: w.error };
}
function doLoad() {
  if (!storage) return { ok: false, message: 'El navegador no permet carregar (emmagatzematge no disponible).' };
  const r = readSave(storage);
  if (r.status === 'none') return { ok: false, message: NO_SAVE_TEXT };
  if (r.status !== 'ok') return { ok: false, message: 'La partida desada està malmesa i no es pot carregar.' };
  const res = applyState(saveCtx(), r.data, saveDefs);
  if (!res.ok) { console.warn('Càrrega refusada:', res.errors); return { ok: false, message: res.error }; }
  refreshWorld(); audio.rebase(); wardrobe.abort();
  return { ok: true, message: 'Partida carregada. Prem "Tornar al joc" per continuar.' };
}
const pauseMenu = createPauseMenu({
  drawMap,
  model: {
    getInventory: () => inventoryEntries({ KEYS, CRYPT, MAUSOLEUM, keyDescription: (k) => KEY_DESCRIPTIONS[k.material] }, gameplay.inventory.list().map((i) => i.id)),
    getCollectibles: () => collectibleEntries(COLLECTIBLES, collectibles.snapshot()),   // Fase Z3.2: objectes a l'inventari
    getDocuments: () => documentEntries(documents.list()),
    getMap: () => { trackProgress(); return buildMapModel(mapData, mapProgress, getPose(), mapFlags()); },
    audio: { get: (c) => audioEngine.getStep(c), set: (c, v) => { audioEngine.setStep(c, v); if (c === 'sfx') audio.sfx.step('stone', 1); } },   // Fase G: pestanya «So»
    getSaveInfo: () => { const r = readSave(storage || { getItem: () => { throw new Error('sense emmagatzematge'); } }); return { status: r.status, savedAt: r.data && r.data.savedAt }; },
  },
  actions: { resume: () => pause.resume(), save: doSave, load: doLoad },
});
installResponsiveUI(document);   // Fase X: menú de pausa i portada adaptables (després de crear-los, perquè la seva fulla d'estil els guanyi)
const audio = createAudioSystem({   // Fase G: ambients, passos, sons d'interacció i música (observa l'estat; no toca cap mecànica)
  engine: audioEngine, cryptSounds, samples, game: gameplay, secretKeys: SECRET_DOOR.slots.map((q) => q.key), containerKinds: Object.fromEntries(KEYS.map((k) => [k.container, k.reveal])),
  classifier: createZoneClassifier({ zones: mapData.zones, mausoleum: MAUSOLEUM, belfry: BELFRY }),
  flags: () => ({ slabOn: slab.state !== 'off', mauSolved: mausoleum.puzzle.solved, mauSecret: mausoleum.secretOpen(), bells: belfry.solved, sd: gameplay.secretDoor.state === 'open', crypt: gameplay.crypt.puzzle.solved() }),
}); const wardrobe = createWardrobe({ samples, sfx: audio.sfx, ui: village.wardrobe }); gameplay.targets.push(wardrobe.target); let collectibles = null; const cabinets = createCabinets({ furniture: FURNITURE, sfx: audio.sfx, isEmpty: (id) => !(collectibles && COLLECTIBLES.some((c) => c.cabinet === id && !collectibles.isFound(c.id))) }); gameplay.targets.push(...cabinets.targets);   // Z3: «Està buit» només si no hi ha cap objecte
const collectView = buildCollectibles({ defs: COLLECTIBLES, furniture: FURNITURE, cabinetFrame }); scene.add(collectView.group);   // Fase Z3: objectes amagats (armaris, racons)
collectibles = createCollectibles({ defs: COLLECTIBLES, cabinetPoint: (id) => cabinets.targets.find((t) => t.id === `CAB-OPEN-${id}`), isCabinetOpen: (id) => cabinets.isOpen(id), onFound: (c) => collectView.setFound(c.id) }); gameplay.targets.push(...collectibles.targets); const drips = createDrips(); const finale = createFinale(); const forcePose = (p) => { camera.position.set(p.x, p.eyeY, p.z); eyeY = p.eyeY; feetY = p.feetY; playerLevel = p.level; yaw = p.yaw; pitch = p.pitch; velocity.set(0, 0, 0); belfry.setPlayerY(feetY); }; colliders.push(...gardenColliders(makeCollider)); gameplay.targets.push(ladderTarget(finale, getPose)); gameplay.targets.push(manholeTarget(finale, getPose)); const gardenPuzzle = createGardenPuzzle({ sfx: audio.sfx, sounds: cryptSounds, colliders }); gameplay.targets.push(...gardenPuzzle.targets); sewer.setExtra(gardenPuzzle); const chamUI = createChamberUI({ puzzle: gardenPuzzle, read: () => ({ x: camera.position.x, z: camera.position.z, feetY, eyeY, level: playerLevel, yaw, pitch }), force: forcePose, message: () => gardenPuzzle.message, getStats: () => ({ seconds: playSeconds, collectibles: [collectibles.count(), collectibles.total()], documents: [documents.count(), documents.knownIds().length] }) }); sewer.setBusy(() => finale.busy || gardenPuzzle.busy || chamUI.isOpen); const finaleDir = createFinaleDirector({ finale, garden: village.garden, swing: createSwing(), ambience: createGardenAmbience(), flashlight, light: cryptVisual.light, sounds: cryptSounds, fsamples, sewer, read: () => ({ x: camera.position.x, z: camera.position.z, feetY, yaw, pitch, villageVisible: village.root.visible }), force: forcePose });   // Fase T: seqüència final, pou i jardí   // Fase P: armari del susto (pis de dalt de la casa C); Fase S: armaris obribles
// Eina de depuració per a proves en navegador (consola: window.__forgottenVillage); el joc no la fa servir
window.__forgottenVillage = { chamUI, collectibles, cabinets, collectView, audio, pause, documents, mausoleum, belfry, slab, getPose, setPose, refreshWorld, doSave, doLoad, gameplay, mapProgress, get gameTime() { return gameTime; } };

// -----------------------------------------------------
// 11. REDIMENSIONAT DE LA FINESTRA
// -----------------------------------------------------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  applyRenderSize();
});

// -----------------------------------------------------
// 12. BUCLE PRINCIPAL
// -----------------------------------------------------
let lastTime = performance.now();

function animate() {
  requestAnimationFrame(animate);

  // dt = segons des de l'últim fotograma. El limitem a 0,05 s
  // per evitar salts grans si la pestanya queda en segon pla.
  const now = performance.now();
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  // En pausa (ratolí alliberat després d'haver començat) el temps de joc NO avança: ni moviment, ni interaccions, ni portes, ni cel.
  const gdt = pause.started ? pause.gameDt(dt) : dt; // abans del primer clic el món «respira» (el jugador no es pot moure)
  if (gdt > 0) {
    updatePlayer(gdt);
    audio.update(gdt, { x: camera.position.x, z: camera.position.z, feetY, level: playerLevel, walking: slab.state === 'off' }); wardrobe.update(gdt, { x: camera.position.x, z: camera.position.z, level: playerLevel }); village.wardrobe.setOpen(wardrobe.progress); cabinets.update(gdt); collectibles.update(gdt); collectView.update(gameTime); playSeconds += pause.started ? gdt : 0; if (drips.update(gdt, feetY < SEWER_DRIP_Y)) cryptSounds.play('drip'); { const w = whispers.update(gdt, feetY < SEWER_DRIP_Y && !finale.busy); if (w) fsamples.play('whispers', w); } for (const id of cabinets.ids) village.cabinets.setOpen(id, cabinets.progress(id));
    sky.update(gdt, camera, gameTime); // el cel segueix la càmera (després de moure-la)
  }
  flashlight.update(); renderer.render(scene, camera);   // Fase N: el feix segueix la càmera d'aquest fotograma
}

animate();
