// =====================================================================
// EL POBLE — LLANTERNA DEL JUGADOR (Fase N)
// =====================================================================
// UN sol SpotLight (con) que surt de l'altura dels ulls, una mica a la dreta i avall (com si es portés a la mà), i apunta on mira el jugador (horitzontal i vertical).
// Sense ombres (cost baix i cap artefacte), sense parpelleig, càlida, amb abast limitat i caiguda gradual (decay físic 2 + penombra suau al voltant del con).
// Funciona igual a l'exterior, als interiors, a la cripta i al campanar perquè només depèn de la posició i l'orientació de la càmera.
// Es reutilitza el model de llum del joc (llums puntuals físiques, sense ombres). La resta de llums no es toquen.
// Intensitat en candeles (unitats de la resta de llums del joc): ≈ 1,0 de brillantor sobre un color mitjà a ~2,5 m i ≈ 0,1 a 8 m.
// =====================================================================
import * as THREE from 'three';
import { patchSceneMaterials } from '../world/lightShoulder.js';

export const FLASHLIGHT = {
  color: 0xffdca8,            // blanc càlid (tungstè envellit): ni groc saturat ni blau
  intensity: 34,              // candeles
  distance: 26,               // abast màxim (m): a partir d'aquí no il·lumina res
  angle: 0.46,                // semiobertura del con (rad ≈ 26°)
  penumbra: 0.8,              // 80 % del con és degradat suau cap a la foscor
  decay: 2,                   // caiguda física 1/d²
  offset: { right: 0.22, up: -0.2, forward: 0.1 },   // on és la llanterna respecte dels ulls (m): mà dreta, a mitja alçada del pit
  aim: 9,                     // el feix s'orienta cap al punt que el jugador té al davant a aquesta distància (m): a prop queda una mica a la dreta/baix, com una llanterna real
};

// Matemàtica pura (sense three): `pos` = ulls [x,y,z]; yaw/pitch = camera.rotation.y/x (ordre YXZ, sense balanceig). Retorna origen i objectiu de la llum.
export function flashlightPose(pos, yaw, pitch, cfg = FLASHLIGHT) {
  const sy = Math.sin(yaw); const cy = Math.cos(yaw); const sp = Math.sin(pitch); const cp = Math.cos(pitch);
  const forward = [-cp * sy, sp, -cp * cy]; const right = [cy, 0, -sy]; const up = [sp * sy, cp, sp * cy];
  const o = cfg.offset;
  const origin = [0, 1, 2].map((i) => pos[i] + right[i] * o.right + up[i] * o.up + forward[i] * o.forward);
  const target = [0, 1, 2].map((i) => pos[i] + forward[i] * cfg.aim);
  return { origin, target, forward };
}

export function createFlashlight(scene, camera, cfg = FLASHLIGHT) {
  const light = new THREE.SpotLight(cfg.color, cfg.intensity, cfg.distance, cfg.angle, cfg.penumbra, cfg.decay);
  light.name = 'Flashlight'; light.castShadow = false;
  scene.add(light); scene.add(light.target);
  patchSceneMaterials(scene);   // espatller de llum (parets que se saturen a blanc a prop d'una llum): també per al feix de la llanterna sobre una paret pròxima
  function update() {
    const p = flashlightPose([camera.position.x, camera.position.y, camera.position.z], camera.rotation.y, camera.rotation.x, cfg);
    light.position.set(p.origin[0], p.origin[1], p.origin[2]); light.target.position.set(p.target[0], p.target[1], p.target[2]);
    light.target.updateMatrixWorld();
  }
  update();
  return { light, update, setEnabled(on) { light.visible = !!on; } };
}
