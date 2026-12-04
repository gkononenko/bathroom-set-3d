// Room shell: dark riveted back wall (with the door hole), right wall, sloped ceiling panel, flat ceiling,
// light trim line along the top and the slope, and the corner post. Panel seams and rivets are one baked
// tiling texture, so every wall is a handful of triangles.
import * as THREE from 'three';
import { toon, canvasTexture, planarUV, roundRectArc, mesh } from '../lib.mjs';

export const ROOM = {
  left: -3.2,        // back wall runs from here...
  corner: 2.39,      // ...to the right-wall corner
  top: 4.35,         // back wall height (flat part)
  slopeX: 0.87,      // where the chamfer meets the top
  rightH: 2.87,      // right wall height where the slope starts
  depth: 5.5,        // right wall / ceiling length toward the camera
  panelW: 0.656, panelH: 0.5, seamX: 0.473, seamY: 0.05,
};
export const WALL_COLORS = { panel: '#25262D', seam: '#0C0D10', bevel: '#3B3D45', rivet: '#8E939B', trim: '#5A5E66', post: '#2F3238', ceiling: '#141519' };

let panelTex;
/** One wall panel (0.656 x 0.5 m): dark plate, seam on every edge, a rivet in each corner. */
export function panelTexture() {
  if (panelTex) return panelTex;
  const C = WALL_COLORS;
  panelTex = canvasTexture(256, 196, (g, w, h) => {
    g.fillStyle = C.panel; g.fillRect(0, 0, w, h);
    g.fillStyle = C.bevel; g.fillRect(3, 3, w - 6, 2); g.fillRect(3, 3, 2, h - 6);   // lit top/left lip
    g.fillStyle = C.seam;                                                               // seams, half on each edge
    g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
    for (const [x, y] of [[12, 11], [w - 12, 11], [12, h - 11], [w - 12, h - 11]]) {
      g.fillStyle = '#060708'; g.beginPath(); g.arc(x + 1, y + 1, 3.2, 0, 7); g.fill();
      g.fillStyle = C.rivet; g.beginPath(); g.arc(x, y, 2.8, 0, 7); g.fill();
    }
  });
  return panelTex;
}
const panelMat = () => toon('#ffffff', { map: panelTexture() });

/** Door hole outline shared with the doorway prop so the frame always covers the cut. */
export const DOOR = { cx: -0.192, w: 1.07, h: 2.25, r: 0.21 };

export function buildRoom(R = ROOM) {
  const g = new THREE.Group(); g.name = 'room';
  const C = WALL_COLORS;

  // Back wall: pentagon (chamfered top-right corner) with the door cut out.
  const s = new THREE.Shape();
  s.moveTo(R.left, 0); s.lineTo(R.corner, 0); s.lineTo(R.corner, R.rightH); s.lineTo(R.slopeX, R.top); s.lineTo(R.left, R.top); s.closePath();
  const hole = roundRectArc(new THREE.Path(), DOOR.cx, DOOR.h / 2 - 0.02, DOOR.w - 0.06, DOOR.h - 0.02, DOOR.r - 0.03);
  s.holes.push(hole);
  const back = planarUV(new THREE.ShapeGeometry(s, 4), 'x', 'y', R.seamX, R.seamY, R.panelW, R.panelH);
  g.add(mesh(back, panelMat(), [0, 0, 0], 'backWall'));

  // Right wall (plane x = corner, facing -x).
  const right = new THREE.PlaneGeometry(R.depth, R.rightH);
  right.rotateY(-Math.PI / 2); right.translate(R.corner, R.rightH / 2, R.depth / 2);
  planarUV(right, 'z', 'y', 0.02, R.seamY, R.panelW, R.panelH);
  g.add(mesh(right, panelMat(), [0, 0, 0], 'rightWall'));

  // Sloped ceiling panel from the right wall top up to the flat ceiling.
  const dx = R.corner - R.slopeX, dy = R.top - R.rightH, len = Math.hypot(dx, dy);
  const slope = new THREE.PlaneGeometry(R.depth, len);
  slope.rotateY(-Math.PI / 2);                    // facing -x
  slope.rotateZ(Math.atan2(dx, dy));              // tip the top edge toward -x
  slope.translate((R.corner + R.slopeX) / 2, (R.rightH + R.top) / 2, R.depth / 2);
  planarUV(slope, 'z', 'y', 0.02, 0, R.panelW, R.panelH * 0.75);
  g.add(mesh(slope, toon('#3A3A3A', { map: panelTexture() }), [0, 0, 0], 'slope'));   // in shadow, near black

  // Flat ceiling.
  const ceil = new THREE.PlaneGeometry(R.slopeX - R.left, R.depth);
  ceil.rotateX(Math.PI / 2); ceil.translate((R.slopeX + R.left) / 2, R.top, R.depth / 2);
  g.add(mesh(ceil, toon(C.ceiling), [0, 0, 0], 'ceiling'));

  // Light trim line along the top edge and down the chamfer, and the dark corner post.
  const trimMat = toon(C.trim);
  const topTrim = new THREE.BoxGeometry(R.slopeX - R.left, 0.035, 0.03);
  g.add(mesh(topTrim, trimMat, [(R.slopeX + R.left) / 2, R.top - 0.06, 0.02], 'trimTop'));
  const chTrim = new THREE.BoxGeometry(len, 0.035, 0.03);
  const ch = mesh(chTrim, trimMat, [(R.corner + R.slopeX) / 2 - 0.04, (R.rightH + R.top) / 2 - 0.05, 0.02], 'trimSlope');
  ch.rotation.z = -Math.atan2(dy, dx);
  g.add(ch);
  const post = new THREE.BoxGeometry(0.12, R.rightH, 0.12);
  g.add(mesh(post, toon(C.post), [R.corner - 0.06, R.rightH / 2, 0.06], 'cornerPost'));
  return g;
}
