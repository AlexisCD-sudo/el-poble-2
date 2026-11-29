// Fase H — punts de llum VISIBLES (braseres de la cripta i cadell de paret del campanar). Dades pures, sense llums reals:
// la il·luminació és un halo additiu (sprite) com el de les espelmes, de manera que no s'afegeix cap PointLight ni cost de shader.
import { CRYPT } from './layout.js';

export const CRYPT_BRAZIERS = [
  { id: 'CR-B1', x: 2.3, z: -30.85 },     // gran sala, racó sud-est (vora l'antecambra)
  { id: 'CR-B2', x: -5.55, z: -35.1 },    // gran sala, racó nord-oest (vora l'arc)
  { id: 'CR-B3', x: -6.85, z: -31.4 },    // sala del guardià, a l'entrada de l'arc
  { id: 'CR-B4', x: -1.9, z: -29.6 },     // antecambra, racó sud-oest
];
export const BRAZIER = { height: 0.62, bowlR: 0.2, flameScale: 1.6, glow: 1.9, glowOpacity: 0.5 };

// Cadell de ferro a la cara de la nau de la paret oest, al costat LLIURE de la fulla de la porta del campanar (fora de la zona on la fulla oscil·la).
export const BELFRY_SCONCE = { id: 'BEL-SCONCE', wallX: -3.0, y: 1.95, z: -11.85, projection: 0.24 };

export function cryptBrazierFloorY() { return CRYPT.floorY; }
