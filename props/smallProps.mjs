// Small set dressing: the FLUSH schedule sign, corrugated floor hose, orange wall bar,
// toothbrush cup, toilet-paper rolls and the wall paper holder. One builder each.
import * as THREE from 'three';
import { toon, canvasTexture, lathe, mesh } from '../lib.mjs';

export const SMALL_COLORS = {
  signBlue: '#15307F', signWhite: '#F5F3EE', signInk: '#2A2E3A', signRed: '#D0302A',
  hoseDark: '#273337', hoseLight: '#C9D3D7', orange: '#F79718', mount: '#4A4F57',
  cup: '#1E80C8', brush: '#D83A2E', paper: '#F4F2EE', paperCore: '#BDB4A6', chrome: '#AEB6BF',
};

/** Schedule sign: 0.36 x 0.47 m plate. Local origin: centre of the back face; front faces +z. */
export function buildSign(C = SMALL_COLORS) {
  const tex = canvasTexture(256, 336, (g, w, h) => {
    g.fillStyle = C.signWhite; g.fillRect(0, 0, w, h);
    g.fillStyle = C.signBlue; g.fillRect(0, 0, w, 62);
    g.fillStyle = '#ffffff'; g.font = 'bold 38px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.fillText('FLUSH', w / 2, 40);
    g.font = 'bold 11px Arial, Helvetica, sans-serif'; g.fillText('SCHEDULE • CREW', w / 2, 56);
    const rows = [['MON', '07:00', 1], ['MON', '21:00', 1], ['TUE', '07:00', 1], ['TUE', '21:00', 2], ['WED', '07:00', 0], ['WED', '21:00', 0]];
    g.textAlign = 'left'; g.font = 'bold 20px Arial, Helvetica, sans-serif';
    rows.forEach(([d, t, st], i) => {
      const y = 100 + i * 42;
      g.strokeStyle = C.signInk; g.lineWidth = 2; g.strokeRect(16, y - 18, 22, 22);
      if (st === 1) { g.beginPath(); g.moveTo(20, y - 7); g.lineTo(26, y); g.lineTo(36, y - 16); g.stroke(); }
      g.fillStyle = C.signInk; g.fillText(d, 56, y); g.fillText(t, 140, y);
      if (st === 2) { g.strokeStyle = C.signRed; g.lineWidth = 3; g.beginPath(); g.moveTo(10, y - 8); g.lineTo(w - 12, y - 6); g.stroke(); }
    });
  }, { repeat: false });
  const plate = new THREE.BoxGeometry(0.36, 0.47, 0.012);
  const side = toon(C.signWhite);
  const m = mesh(plate, [side, side, side, side, toon('#ffffff', { map: tex }), side], [0, 0, 0.006], 'sign');
  const g = new THREE.Group(); g.name = 'sign'; g.add(m);
  return g;
}

/** Corrugated hose lying on the floor, along +x from 0 to `length`. Ribs are a baked stripe texture. */
export function buildHose(length = 4, radius = 0.035, C = SMALL_COLORS) {
  const tex = canvasTexture(64, 16, (g, w, h) => {
    g.fillStyle = C.hoseDark; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { g.fillStyle = C.hoseLight; g.fillRect(x + 1, 0, 4, h); }
  });
  tex.repeat.set(length / 0.1, 1);
  const geo = new THREE.CylinderGeometry(radius, radius, length, 10, 1, true).rotateZ(Math.PI / 2);
  const uv = geo.attributes.uv;                                     // ribs run around the tube
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  const g = new THREE.Group(); g.name = 'hose';
  g.add(mesh(geo, toon('#ffffff', { map: tex }), [length / 2, radius, 0], 'tube'));
  return g;
}

/** Vertical orange bar on two wall mounts. Local origin: wall surface at the bottom of the bar; runs up +y. */
export function buildOrangeBar(length = 1.4, C = SMALL_COLORS) {
  const g = new THREE.Group(); g.name = 'orangeBar';
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, length, 8, 1), toon(C.orange), [0, length / 2, 0.05], 'bar'));
  const mount = new THREE.BoxGeometry(0.03, 0.03, 0.05);
  g.add(mesh(mount, toon(C.mount), [0, 0.1, 0.025], 'mount'), mesh(mount, toon(C.mount), [0, length - 0.1, 0.025], 'mount'));
  return g;
}

/** Blue cup with a red toothbrush. Local origin: centre of the cup's base. */
export function buildCup(C = SMALL_COLORS) {
  const g = new THREE.Group(); g.name = 'cup';
  g.add(mesh(lathe([[0, 0], [0.032, 0], [0.036, 0.085], [0.031, 0.085], [0.027, 0.01], [0, 0.01]], 14), toon(C.cup), [0, 0, 0], 'cup'));
  const brush = new THREE.Group();
  brush.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.19, 5, 1), toon(C.brush), [0, 0.095, 0], 'handle'));
  brush.add(mesh(new THREE.BoxGeometry(0.012, 0.03, 0.016), toon(C.paper), [0, 0.2, 0.004], 'head'));
  brush.position.set(0.008, 0.02, 0); brush.rotation.z = 0.55;
  g.add(brush);
  return g;
}

/** Toilet-paper rolls. Local origin: floor of the first roll; the second sits beside it along +x. */
export function buildPaperRolls(count = 2, C = SMALL_COLORS) {
  const g = new THREE.Group(); g.name = 'paperRolls';
  const roll = lathe([[0.02, 0.1], [0.055, 0.1], [0.058, 0.05], [0.055, 0], [0.02, 0], [0.02, 0.1]], 12);
  const core = new THREE.CircleGeometry(0.02, 10).rotateX(-Math.PI / 2);
  for (let i = 0; i < count; i++) {
    g.add(mesh(roll, toon(C.paper), [i * 0.118, 0, 0], 'roll'));
    g.add(mesh(core, toon(C.paperCore), [i * 0.118, 0.098, 0], 'core'));
  }
  return g;
}

/** Wall paper holder: chrome bar with a sheet hanging under it. Local origin: wall at the bar; faces +z. */
export function buildPaperHolder(C = SMALL_COLORS) {
  const g = new THREE.Group(); g.name = 'paperHolder';
  g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6, 1).rotateZ(Math.PI / 2), toon(C.chrome), [0, 0, 0.04], 'bar'));
  const arm = new THREE.BoxGeometry(0.012, 0.012, 0.04);
  g.add(mesh(arm, toon(C.chrome), [-0.075, 0, 0.02], 'arm'), mesh(arm, toon(C.chrome), [0.075, 0, 0.02], 'arm'));
  g.add(mesh(new THREE.BoxGeometry(0.11, 0.26, 0.012), toon(C.paper), [0, -0.1, 0.03], 'sheet'));
  return g;
}
