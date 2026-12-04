// Black-and-white checkered floor: one quad, with a baked 4 x 4 tile texture (thin grey veins on the black tiles).
import * as THREE from 'three';
import { toon, canvasTexture, planarUV, rng, mesh } from '../lib.mjs';

export const FLOOR = { tile: 0.335, edgeX: 0.218, edgeZ: 1.974, white: '#F1F1F3', black: '#2C2D32', vein: '#8A8C94', grout: '#B9BBC2' };

export function floorTexture(F = FLOOR) {
  const r = rng(7);
  return canvasTexture(512, 512, (g, w) => {
    const t = w / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const dark = (i + j) % 2 === 1;
      g.fillStyle = dark ? F.black : F.white;
      g.fillRect(i * t, j * t, t, t);
      if (dark) {                                       // marble veins on the black tiles
        g.strokeStyle = F.vein; g.globalAlpha = 0.45; g.lineWidth = 1.2;
        for (let k = 0; k < 2; k++) {
          g.beginPath();
          let x = i * t + r() * t, y = j * t + r() * t * 0.3;
          g.moveTo(x, y);
          for (let s = 0; s < 4; s++) { x += (r() - 0.5) * t * 0.5; y += t * 0.22; g.lineTo(Math.min(Math.max(x, i * t + 2), i * t + t - 2), Math.min(y, j * t + t - 2)); }
          g.stroke();
        }
        g.globalAlpha = 1;
      }
    }
    g.strokeStyle = F.grout; g.globalAlpha = 0.35; g.lineWidth = 1;   // faint grout
    for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * t, 0); g.lineTo(k * t, w); g.moveTo(0, k * t); g.lineTo(w, k * t); g.stroke(); }
    g.globalAlpha = 1;
  });
}

export function buildFloor({ x0 = -3.2, x1 = 2.39, z0 = 0, z1 = 6 } = {}, F = FLOOR) {
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  geo.rotateX(-Math.PI / 2);
  geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  planarUV(geo, 'x', 'z', F.edgeX, F.edgeZ, F.tile * 4, F.tile * 4);
  const m = mesh(geo, toon('#ffffff', { map: floorTexture(F) }), [0, 0, 0], 'floor');
  return m;
}
