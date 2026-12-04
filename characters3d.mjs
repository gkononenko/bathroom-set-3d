// The two stick characters as upright planes textured with the kit's SVG (../characters.mjs, imported read-only).
// Each plane's origin is on the floor under the head, so position = (x, 0, z) stands the character there.
// Call faceCamera(camera) every frame: planes turn about Y to stay parallel to the image plane.
import * as THREE from 'three';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PAD = 8;                                   // px around the drawing (strokes, sweat drop)

/** Measure an SVG <g> string in the page, return its bounding box in kit pixels. */
function measure(gStr) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '804'); svg.setAttribute('height', '1434');
  svg.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden';
  svg.innerHTML = gStr;
  document.body.appendChild(svg);
  const b = svg.getBBox();
  svg.remove();
  return { x: b.x - PAD, y: b.y - PAD, w: b.width + 2 * PAD, h: b.height + 2 * PAD };
}

async function svgToTexture(gStr, box, scale) {
  const doc = `<svg xmlns="${SVG_NS}" width="${Math.round(box.w * scale)}" height="${Math.round(box.h * scale)}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}">${gStr}</svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(doc);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  c.getContext('2d').drawImage(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * Make one character plane.
 * @param gStr     SVG <g> from drawOfficer()/drawNewGuy() (any pose or expression)
 * @param headXY   the kit's head centre for that call (OFFICER_HEAD / NEWGUY_HEAD, or your own x, y)
 * @param pxToM    metres per kit pixel (Officer 0.00532 = 1.47 m to the feet)
 */
export async function characterPlane(gStr, headXY, pxToM, { texScale = 3, name = 'character' } = {}) {
  const box = measure(gStr);
  const tex = await svgToTexture(gStr, box, texScale);
  const feetY = box.y + box.h - PAD + 3;           // bottom of the drawing (round leg caps)
  const geo = new THREE.PlaneGeometry(box.w * pxToM, box.h * pxToM);
  // move so the origin is on the floor, straight under the head centre
  geo.translate((box.x + box.w / 2 - headXY[0]) * pxToM, (feetY - (box.y + box.h / 2)) * pxToM, 0);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.userData.billboard = true;
  m.userData.headHeight = (feetY - headXY[1]) * pxToM;
  return m;
}

/** Build both characters at their reference spots. kit = the imported characters.mjs module. */
export async function buildCharacters(kit, spots) {
  const g = new THREE.Group(); g.name = 'characters';
  const off = await characterPlane(kit.drawOfficer(), kit.OFFICER_HEAD, spots.officer.pxToM, { name: 'officer' });
  off.position.set(spots.officer.x, 0, spots.officer.z);
  const ng = await characterPlane(kit.drawNewGuy(), kit.NEWGUY_HEAD, spots.newGuy.pxToM, { name: 'newGuy' });
  ng.position.set(spots.newGuy.x, 0, spots.newGuy.z);
  g.add(off, ng);
  return g;
}

const dir = new THREE.Vector3();
/** Keep every billboard plane parallel to the camera's image plane (turning about Y only). */
export function faceCamera(root, camera) {
  camera.getWorldDirection(dir);
  const ry = Math.atan2(-dir.x, -dir.z);
  root.traverse((o) => { if (o.userData.billboard) o.rotation.y = ry; });
}
