// Shared helpers for the props: toon materials, canvas textures, shapes, triangle counting.
// Units are metres. Floor is y = 0, the back wall is the plane z = 0, the room opens toward +z (the camera).
import * as THREE from 'three';

let gradient;
/** 3-step toon ramp (shadow / mid / lit). Shared by every toon material. */
export function toonRamp() {
  if (gradient) return gradient;
  gradient = new THREE.DataTexture(new Uint8Array([110, 185, 255]), 3, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}

const matCache = new Map();
/** Flat toon material. Plain colours are cached so props share materials. */
export function toon(color, opts = {}) {
  const key = Object.keys(opts).length ? null : String(color);
  if (key && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), ...opts });
  if (key) matCache.set(key, m);
  return m;
}

/** Unlit material (for views through windows, signs that should read cleanly). */
export const flat = (opts) => new THREE.MeshBasicMaterial(opts);

/** Draw into a canvas and wrap it as a repeating sRGB texture. */
export function canvasTexture(w, h, draw, { repeat = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Deterministic random numbers so textures look the same on every load. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Rounded rectangle path centred on (cx, cy). Works on THREE.Shape and THREE.Path. */
export function roundRect(p, cx, cy, w, h, r) {
  const x = cx - w / 2, y = cy - h / 2;
  r = Math.min(r, w / 2, h / 2);
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}
/** Same outline with true circular corners (absarc), for frames that must look round. */
export function roundRectArc(p, cx, cy, w, h, r, reverse = false) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  r = Math.min(r, w / 2, h / 2);
  const pts = [
    [x1 - r, y0 + r, -Math.PI / 2, 0],
    [x1 - r, y1 - r, 0, Math.PI / 2],
    [x0 + r, y1 - r, Math.PI / 2, Math.PI],
    [x0 + r, y0 + r, Math.PI, Math.PI * 1.5],
  ];
  const seq = reverse ? [...pts].reverse() : pts;
  seq.forEach(([ax, ay, a0, a1], i) => {
    if (reverse) [a0, a1] = [a1, a0];
    const sx = ax + r * Math.cos(a0), sy = ay + r * Math.sin(a0);
    if (i === 0) p.moveTo(sx, sy); else p.lineTo(sx, sy);
    p.absarc(ax, ay, r, a0, a1, reverse);
  });
  p.closePath();
  return p;
}

/**
 * Overwrite a geometry's UVs with world-space planar coordinates so tiling textures line up
 * across separate meshes: u = (pos[a] - a0) / pa, v = (pos[b] - b0) / pb.
 */
export function planarUV(geo, a = 'x', b = 'y', a0 = 0, b0 = 0, pa = 1, pb = 1) {
  const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
  const get = { x: (i) => pos.getX(i), y: (i) => pos.getY(i), z: (i) => pos.getZ(i) };
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (get[a](i) - a0) / pa;
    uv[i * 2 + 1] = (get[b](i) - b0) / pb;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

/** Real triangle count of an object tree (instanced meshes count every instance). */
export function countTriangles(obj) {
  let n = 0;
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    const t = (g.index ? g.index.count : g.attributes.position.count) / 3;
    n += o.isInstancedMesh ? t * o.count : t;
  });
  return Math.round(n);
}

/** Mesh helper: geometry + material, positioned. */
export function mesh(geo, mat, [x = 0, y = 0, z = 0] = [], name) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (name) m.name = name;
  return m;
}

/** Lathe around Y with an optional oval squash on Z (toilet bowls, cups). */
export function lathe(profile, segments = 24, zScale = 1) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  if (zScale !== 1) g.scale(1, 1, zScale);
  g.computeVertexNormals();
  return g;
}

/** Rounded box from an extruded rounded rectangle (w along x, h along y, d along z), centred. */
export function roundedBox(w, h, d, r = 0.02, seg = 2) {
  const bev = Math.min(r, d / 2 - 0.001);
  const s = roundRect(new THREE.Shape(), 0, 0, w - 2 * bev, h - 2 * bev, Math.max(r - bev, 0.0001));
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev,
    bevelSegments: seg, curveSegments: 2,
  });
  g.translate(0, 0, -(d - 2 * bev) / 2);
  g.computeVertexNormals();
  return g;
}
