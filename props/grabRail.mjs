// Horizontal grab rail: a grey tube on short stand-offs, with round end caps.
// Local origin: wall surface at rail height; the rail runs along +x from 0 to `length`.
import * as THREE from 'three';
import { toon, mesh } from '../lib.mjs';

export const RAIL = { radius: 0.02, standoff: 0.055, spacing: 0.9, color: '#6A7079', mount: '#4A4F57' };

export function buildGrabRail(length = 2, R = RAIL) {
  const g = new THREE.Group(); g.name = 'grabRail';
  const mat = toon(R.color), mMat = toon(R.mount);
  const tube = new THREE.CylinderGeometry(R.radius, R.radius, length, 8, 1, true).rotateZ(Math.PI / 2);
  g.add(mesh(tube, mat, [length / 2, 0, R.standoff], 'tube'));
  const cap = new THREE.SphereGeometry(R.radius, 8, 4);
  g.add(mesh(cap, mat, [0, 0, R.standoff], 'capL'), mesh(cap, mat, [length, 0, R.standoff], 'capR'));
  const n = Math.max(2, Math.round(length / R.spacing) + 1);
  const post = new THREE.CylinderGeometry(R.radius * 0.6, R.radius * 0.9, R.standoff, 6, 1, true).rotateX(Math.PI / 2);
  for (let i = 0; i < n; i++) {
    const x = 0.08 + (i * (length - 0.16)) / (n - 1);
    g.add(mesh(post, mMat, [x, 0, R.standoff / 2], 'standoff'));
  }
  return g;
}
