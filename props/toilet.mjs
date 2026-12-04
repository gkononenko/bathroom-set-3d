// White toilet with the lid up: lathed pedestal and bowl (oval), water, seat ring, raised lid,
// hinges, rear block, rounded tank and tank lid, chrome flush lever.
// Local origin: on the floor under the bowl; the bowl faces +z, the tank is at -z. About 0.79 m long, 0.82 m tall.
import * as THREE from 'three';
import { toon, lathe, roundedBox, mesh } from '../lib.mjs';

export const TOILET_COLORS = { body: '#F4F4F2', water: '#8494A6', hinge: '#59616B', chrome: '#B9C1C9' };

export function buildToilet(C = TOILET_COLORS) {
  const g = new THREE.Group(); g.name = 'toilet';
  const white = toon(C.body);
  const OV = 1.32, BZ = 0.14;                         // oval stretch and bowl centre

  const pedestal = lathe([[0.14, 0], [0.145, 0.02], [0.12, 0.08], [0.108, 0.16], [0.128, 0.235], [0.165, 0.27]], 20, 1.35);
  g.add(mesh(pedestal, white, [0, 0, 0.1], 'pedestal'));

  const bowl = lathe([
    [0.165, 0.27], [0.19, 0.32], [0.204, 0.365], [0.208, 0.392], [0.2, 0.405], [0.18, 0.404],
    [0.163, 0.385], [0.138, 0.34], [0.1, 0.31], [0.055, 0.296], [0, 0.292],
  ], 24, OV);
  g.add(mesh(bowl, white, [0, 0, BZ], 'bowl'));

  const water = new THREE.CircleGeometry(0.118, 20).rotateX(-Math.PI / 2).scale(1, 1, OV);
  g.add(mesh(water, toon(C.water), [0, 0.302, BZ], 'water'));

  const ring = [];
  for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI * 2; ring.push([0.186 + 0.036 * Math.cos(a), 0.418 + 0.012 * Math.sin(a)]); }
  g.add(mesh(lathe(ring, 24, OV), white, [0, 0, BZ], 'seat'));

  const lidShape = new THREE.Shape().absellipse(0, 0, 0.2, 0.25, 0, Math.PI * 2);
  const lid = new THREE.ExtrudeGeometry(lidShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 22 });
  const lidM = mesh(lid, white, [0, 0.68, -0.155], 'lid');
  lidM.rotation.x = -0.12;
  g.add(lidM);

  const hinge = new THREE.BoxGeometry(0.03, 0.022, 0.035);
  g.add(mesh(hinge, toon(C.hinge), [-0.08, 0.426, -0.135], 'hingeL'), mesh(hinge, toon(C.hinge), [0.08, 0.426, -0.135], 'hingeR'));

  g.add(mesh(roundedBox(0.26, 0.3, 0.16, 0.03, 1), white, [0, 0.27, -0.21], 'rearBlock'));
  g.add(mesh(roundedBox(0.46, 0.36, 0.2, 0.03, 2), white, [0, 0.6, -0.27], 'tank'));
  g.add(mesh(roundedBox(0.49, 0.045, 0.23, 0.015, 1), white, [0, 0.8, -0.27], 'tankLid'));
  g.add(mesh(new THREE.BoxGeometry(0.06, 0.016, 0.022), toon(C.chrome), [-0.17, 0.72, -0.16], 'flushLever'));
  return g;
}
