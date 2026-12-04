// Tall rounded porthole: grey bevelled frame with a ring of rivets (one instanced dome), and an unlit
// "view" panel painted with space, stars and the curve of the Earth with clouds.
// Local origin: window centre; it faces +z (rotate it onto a wall).
import * as THREE from 'three';
import { toon, canvasTexture, planarUV, roundRectArc, rng, mesh } from '../lib.mjs';

export const PORTHOLE = { w: 0.95, h: 1.55, r: 0.33, iw: 0.75, ih: 1.35, ir: 0.25, depth: 0.08, rivets: 22,
  colors: { frame: '#6A7079', rivet: '#9AA0A8', space: '#0C0120', space2: '#25104A', earth: '#2760BE', earthDeep: '#1A4A9E', rim: '#8BC4FF', cloud: '#FFFFFF' } };

function viewTexture(C) {
  const r = rng(3);
  return canvasTexture(256, 460, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, C.space); sky.addColorStop(1, C.space2);
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(r() * w, r() * h * 0.5, 1.5, 1.5); }
    g.globalAlpha = 1;
    const cx = w * 1.05, cy = h * 1.15, R = h * 0.78;            // Earth, low and to the right
    g.fillStyle = C.rim; g.beginPath(); g.arc(cx, cy, R + 7, 0, 7); g.fill();
    const e = g.createRadialGradient(cx - R * 0.3, cy - R * 0.5, R * 0.2, cx, cy, R);
    e.addColorStop(0, C.earth); e.addColorStop(1, C.earthDeep);
    g.fillStyle = e; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    g.fillStyle = C.cloud;
    for (let i = 0; i < 26; i++) {
      const a = Math.PI * (1.02 + r() * 0.5), d = R * (0.55 + r() * 0.45);
      g.globalAlpha = 0.55 + r() * 0.4;
      g.beginPath(); g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 10 + r() * 26, 5 + r() * 9, a + 1.4, 0, 7); g.fill();
    }
    g.restore(); g.globalAlpha = 1;
  }, { repeat: false });
}

export function buildPorthole(P = PORTHOLE) {
  const g = new THREE.Group(); g.name = 'porthole';
  const C = P.colors;
  const s = roundRectArc(new THREE.Shape(), 0, 0, P.w, P.h, P.r);
  s.holes.push(roundRectArc(new THREE.Path(), 0, 0, P.iw, P.ih, P.ir));
  const bev = 0.018;
  const frame = new THREE.ExtrudeGeometry(s, { depth: P.depth - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 4 });
  g.add(mesh(frame, toon(C.frame), [0, 0, 0], 'frame'));

  const view = planarUV(new THREE.ShapeGeometry(roundRectArc(new THREE.Shape(), 0, 0, P.iw + 0.02, P.ih + 0.02, P.ir), 4), 'x', 'y', -P.iw / 2, -P.ih / 2, P.iw, P.ih);
  g.add(mesh(view, new THREE.MeshBasicMaterial({ map: viewTexture(C) }), [0, 0, 0.01], 'view'));

  // Rivets along the middle of the frame face.
  const mid = roundRectArc(new THREE.Path(), 0, 0, (P.w + P.iw) / 2, (P.h + P.ih) / 2, (P.r + P.ir) / 2);
  const pts = mid.getSpacedPoints(P.rivets);
  const dome = new THREE.SphereGeometry(0.014, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  const inst = new THREE.InstancedMesh(dome, toon(C.rivet), P.rivets);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < P.rivets; i++) { m4.makeTranslation(pts[i].x, pts[i].y, P.depth); inst.setMatrixAt(i, m4); }
  inst.name = 'rivets';
  g.add(inst);
  return g;
}
