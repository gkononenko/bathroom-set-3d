// Assembles the space-station bathroom set as in the reference frame, plus the reference camera and lights.
// Units: metres. Floor y = 0, back wall z = 0, right wall x = 2.39, the camera looks in from +z.
import * as THREE from 'three';
import { countTriangles } from './lib.mjs';
import { buildRoom, ROOM, DOOR } from './props/room.mjs';
import { buildFloor } from './props/floor.mjs';
import { buildDoorway } from './props/doorway.mjs';
import { buildGrabRail } from './props/grabRail.mjs';
import { buildToilet } from './props/toilet.mjs';
import { buildCounter, COUNTER } from './props/counter.mjs';
import { buildTowel } from './props/towel.mjs';
import { buildPorthole } from './props/porthole.mjs';
import { buildSign, buildHose, buildOrangeBar, buildCup, buildPaperRolls, buildPaperHolder } from './props/smallProps.mjs';

/** Camera of the reference frame (804 x 1434): 1.41 m high, 4.74 m from the back wall, turned 9° right,
 *  level, focal length 902 px, horizon at y = 660 px (a vertical lens shift, so walls stay upright). */
export const REF_CAMERA = { position: [0, 1.41, 4.742], yawDeg: 9, focalPx: 902, width: 804, height: 1434, horizonPx: 660 };

/** Where the two characters stand in the frame. pxToM converts kit pixels to metres at their size.
 *  New Guy stands nearer the camera (z 1.22) at 0.00397 m/px, so his head and feet land on the frame. */
export const CHARACTER_SPOTS = {
  officer: { x: -0.24, z: -0.3, pxToM: 0.00532 },   // in the doorway
  newGuy:  { x: 0.646, z: 1.22, pxToM: 0.00397 },   // in front of the wall, right of the door
};
/** New Guy at the kit's own size rule (0.862 x the Officer's scale, same real size), feet on the floor.
 *  From the reference camera his head sits about 57 px above the frame's. */
export const NEWGUY_KIT_SIZE = { x: 0.742, z: 0.671, pxToM: 0.00459 };

/** Point a PerspectiveCamera exactly like the reference frame. */
export function applyRefCamera(camera, C = REF_CAMERA) {
  const below = C.height - C.horizonPx;                 // make a frame symmetric about the horizon, then crop it
  const fullH = 2 * below;
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(below / C.focalPx));
  camera.aspect = C.width / fullH;
  camera.setViewOffset(C.width, fullH, 0, below - C.horizonPx, C.width, C.height);
  camera.position.set(...C.position);
  const yaw = THREE.MathUtils.degToRad(C.yawDeg);
  camera.lookAt(C.position[0] + Math.sin(yaw), C.position[1], C.position[2] - Math.cos(yaw));
  camera.near = 0.05; camera.far = 60;
  camera.updateProjectionMatrix();
  return camera;
}
/** Orbit target on the reference view axis, so OrbitControls starts exactly at the reference framing. */
export function refTarget(dist = 4.4, C = REF_CAMERA) {
  const yaw = THREE.MathUtils.degToRad(C.yawDeg);
  return new THREE.Vector3(C.position[0] + Math.sin(yaw) * dist, C.position[1], C.position[2] - Math.cos(yaw) * dist);
}

export function addLights(scene) {
  scene.add(new THREE.AmbientLight('#ffffff', 1.15));
  const key = new THREE.DirectionalLight('#ffffff', 2.1);
  key.position.set(-3, 6, 7);
  scene.add(key);
  const fill = new THREE.DirectionalLight('#cfd8ff', 0.5);
  fill.position.set(4, 2, 3);
  scene.add(fill);
}

/** Build every prop and place it as in the frame. Returns { group, props, triangles }. */
export function buildSet() {
  const group = new THREE.Group(); group.name = 'set';
  const props = {};
  const put = (name, obj, [x, y, z], ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; group.add(obj); props[name] = obj; return obj; };
  const R90 = -Math.PI / 2;                       // turns a +z-facing prop to face -x (onto the right wall)

  put('room', buildRoom(), [0, 0, 0]);
  put('floor', buildFloor({ x0: ROOM.left, x1: ROOM.corner }), [0, 0, 0]);
  put('doorway', buildDoorway(), [DOOR.cx, 0, 0]);
  const railL0 = ROOM.left, railL1 = DOOR.cx - DOOR.w / 2 - 0.06;
  const rails = new THREE.Group(); rails.name = 'grabRails';
  const r1 = buildGrabRail(railL1 - railL0); r1.position.set(railL0, 1.155, 0);
  const r2 = buildGrabRail(1.1); r2.position.set(DOOR.cx + DOOR.w / 2 + 0.06, 1.155, 0);
  rails.add(r1, r2);
  put('grabRails', rails, [0, 0, 0]);
  put('sign', buildSign(), [-1.125, 1.495, 0]);
  put('hose', buildHose(4.25), [ROOM.left, 0, 1.57]);
  put('counter', buildCounter(), [ROOM.corner - COUNTER.depth, 0, 0]);
  put('towel', buildTowel(), [ROOM.corner - COUNTER.depth - 0.045, COUNTER.bar.y, (COUNTER.bar.z0 + COUNTER.bar.z1) / 2], R90);
  put('toilet', buildToilet(), [1.34, 0, 1.48], R90 + 0.2).scale.setScalar(1.05);
  put('porthole', buildPorthole(), [ROOM.corner - 0.005, 2.055, 0.68], R90);
  put('orangeBar', buildOrangeBar(1.39), [2.19, COUNTER.height, 0]);
  put('cup', buildCup(), [2.15, COUNTER.height, 0.55]);
  put('paperRolls', buildPaperRolls(), [2.02, COUNTER.height, 0.16]);
  put('paperHolder', buildPaperHolder(), [1.77, 0.75, 0]);

  const triangles = Object.fromEntries(Object.entries(props).map(([k, v]) => [k, countTriangles(v)]));
  triangles.total = countTriangles(group);
  return { group, props, triangles };
}
