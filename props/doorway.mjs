// Doorway: rounded grey hatch frame (one bevelled extrusion) and the short blue-tiled corridor behind it.
// Local origin: bottom centre of the frame on the floor, front face toward +z. The back wall cut is room.DOOR.
import * as THREE from 'three';
import { toon, canvasTexture, planarUV, roundRectArc, mesh } from '../lib.mjs';

export const DOORWAY = {
  w: 1.07, h: 2.25, r: 0.21,                    // outer frame
  iw: 0.836, ih: 2.03, ib: 0.06, ir: 0.15,      // opening: width, height, bottom (sill top), corner radius
  depth: 0.2,                                    // frame thickness through the wall
  corridor: { w: 1.6, h: 2.5, len: 2.3 },
  colors: { frame: '#646A72', tile: '#28508F', grout: '#1C3A6C', tileLit: '#3A66A8', floor: '#38414D', floorLine: '#272E37', ceiling: '#1A2333' },
};

function blueTiles(C) {
  return canvasTexture(256, 256, (g, w) => {
    const t = w / 2;
    g.fillStyle = C.tile; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = C.tileLit; g.fillRect(i * t + 3, j * t + 3, t - 6, 3); g.fillRect(i * t + 3, j * t + 3, 3, t - 6);
    }
    g.fillStyle = C.grout;
    for (let k = 0; k <= 2; k++) { g.fillRect(k * t - 2, 0, 4, w); g.fillRect(0, k * t - 2, w, 4); }
  });
}
function greyTiles(C) {
  return canvasTexture(128, 128, (g, w) => {
    g.fillStyle = C.floor; g.fillRect(0, 0, w, w);
    g.fillStyle = C.floorLine; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, w);
  });
}

export function buildDoorway(D = DOORWAY) {
  const g = new THREE.Group(); g.name = 'doorway';
  const C = D.colors;

  // Frame: outer rounded rect minus the opening, extruded and bevelled so the edges catch light.
  const s = roundRectArc(new THREE.Shape(), 0, D.h / 2, D.w, D.h, D.r);
  s.holes.push(roundRectArc(new THREE.Path(), 0, D.ib + D.ih / 2, D.iw, D.ih, D.ir));
  const bev = 0.022;
  const frameGeo = new THREE.ExtrudeGeometry(s, { depth: D.depth - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 2, curveSegments: 4 });
  frameGeo.translate(0, 0, -D.depth + bev + 0.05);   // front face sits 5 cm proud of the wall
  g.add(mesh(frameGeo, toon(C.frame), [0, 0, 0], 'frame'));

  // Corridor behind the opening: floor, back wall, two side walls, ceiling (all facing inward).
  const { w, h, len } = D.corridor, z0 = -D.depth + 0.05, zb = z0 - len;
  const tiles = toon('#ffffff', { map: blueTiles(C) });
  const back = planarUV(new THREE.PlaneGeometry(w, h).translate(0, h / 2, zb), 'x', 'y', 0.1, 0, 1.2, 1.2);
  g.add(mesh(back, tiles, [0, 0, 0], 'corridorBack'));
  for (const side of [-1, 1]) {
    const p = new THREE.PlaneGeometry(len, h);
    p.rotateY(side * -Math.PI / 2);
    p.translate(side * w / 2, h / 2, (z0 + zb) / 2);
    planarUV(p, 'z', 'y', 0, 0, 1.2, 1.2);
    g.add(mesh(p, tiles, [0, 0, 0], side < 0 ? 'corridorLeft' : 'corridorRight'));
  }
  const fl = new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2).translate(0, 0.001, (z0 + zb) / 2);
  planarUV(fl, 'x', 'z', 0, 0, 0.5, 0.5);
  g.add(mesh(fl, toon('#ffffff', { map: greyTiles(C) }), [0, 0, 0], 'corridorFloor'));
  const ce = new THREE.PlaneGeometry(w, len).rotateX(Math.PI / 2).translate(0, h, (z0 + zb) / 2);
  g.add(mesh(ce, toon(C.ceiling), [0, 0, 0], 'corridorCeiling'));
  return g;
}
