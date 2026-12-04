// Wall counter: brown wooden top, black front apron, black cabinet underneath at the back, chrome towel bar.
// Built in local axes: length along +z (from 0), depth along +x (front edge at x = 0, wall at x = depth), top at y = height.
import * as THREE from 'three';
import { toon, mesh } from '../lib.mjs';

export const COUNTER = { length: 3.0, depth: 0.83, height: 1.18, slab: 0.05, apron: 0.13, cabinetDepth: 0.66,
  bar: { z0: 2.05, z1: 2.65, y: 1.0 },
  colors: { wood: '#7E4426', woodEdge: '#5E3019', black: '#0E0F12', chrome: '#AEB6BF' } };

export function buildCounter(K = COUNTER) {
  const g = new THREE.Group(); g.name = 'counter';
  const C = K.colors, L = K.length, D = K.depth;
  const woodMats = [toon(C.woodEdge), toon(C.woodEdge), toon(C.wood), toon(C.woodEdge), toon(C.woodEdge), toon(C.woodEdge)];
  g.add(mesh(new THREE.BoxGeometry(D, K.slab, L), woodMats, [D / 2, K.height - K.slab / 2, L / 2], 'top'));
  const black = toon(C.black);
  g.add(mesh(new THREE.BoxGeometry(0.035, K.apron, L), black, [0.0175, K.height - K.slab - K.apron / 2, L / 2], 'apron'));
  const cabH = K.height - K.slab;
  g.add(mesh(new THREE.BoxGeometry(K.cabinetDepth, cabH, L), black, [D - K.cabinetDepth / 2, cabH / 2, L / 2], 'cabinet'));
  // towel bar on the apron
  const chrome = toon(C.chrome), b = K.bar;
  g.add(mesh(new THREE.CylinderGeometry(0.009, 0.009, b.z1 - b.z0, 6, 1, true).rotateX(Math.PI / 2), chrome, [-0.045, b.y, (b.z0 + b.z1) / 2], 'towelBar'));
  const arm = new THREE.BoxGeometry(0.05, 0.014, 0.014);
  g.add(mesh(arm, chrome, [-0.02, b.y, b.z0], 'barArm'), mesh(arm, chrome, [-0.02, b.y, b.z1], 'barArm'));
  return g;
}
