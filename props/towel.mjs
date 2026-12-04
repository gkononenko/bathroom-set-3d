// Orange towel with two cream stripes and a zig-zag hem, folded over a bar (front and back layer, slight wave).
// Local origin: the bar; the towel hangs down -y and spans x in [-w/2, w/2]; front layer faces +z.
import * as THREE from 'three';
import { toon, canvasTexture, mesh } from '../lib.mjs';

export const TOWEL = { w: 0.42, h: 0.5, orange: '#FC9013', stripe: '#FFE8CC', shade: '#E07A0C' };

function towelTexture(T) {
  return canvasTexture(128, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = T.orange; g.fillRect(0, 0, w, h - 10);
    g.fillStyle = T.stripe; g.fillRect(0, h * 0.36, w, h * 0.09); g.fillRect(0, h * 0.62, w, h * 0.09);
    g.fillStyle = T.shade; g.globalAlpha = 0.35; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 3, h - 10); g.globalAlpha = 1;   // soft fold lines
    g.fillStyle = T.orange; g.beginPath(); g.moveTo(0, h - 12);                          // zig-zag hem
    for (let x = 0; x <= w; x += 16) { g.lineTo(x + 8, h - 1); g.lineTo(x + 16, h - 12); }
    g.lineTo(w, h - 12); g.closePath(); g.fill();
  }, { repeat: false });
}

export function buildTowel(T = TOWEL) {
  const g = new THREE.Group(); g.name = 'towel';
  const mat = toon('#ffffff', { map: towelTexture(T), alphaTest: 0.5, side: THREE.DoubleSide });
  const layer = (h, z) => {
    const p = new THREE.PlaneGeometry(T.w, h, 6, 1);
    const pos = p.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.012 * Math.sin((pos.getX(i) / T.w) * Math.PI * 6));
    p.translate(0, -h / 2, z); p.computeVertexNormals();
    return p;
  };
  g.add(mesh(layer(T.h, 0.018), mat, [0, 0, 0], 'front'));
  g.add(mesh(layer(T.h * 0.55, -0.018), mat, [0, 0, 0], 'back'));
  return g;
}
