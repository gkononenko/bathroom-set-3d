// Stick characters kit: "Officer" (red shirt, navy cap) and "New Guy" (yellow shirt, brown hair).
// Pure SVG strings, no dependencies. Works in Node, the browser and Remotion (dangerouslySetInnerHTML or <g> via parser).
//
// Coordinates: every part is written in the reference frame (804 x 1434, 9:16) where the characters were measured.
// Each character is drawn around its HEAD CENTRE (centre of the white head fill), so
//   drawOfficer({ x, y })  puts the officer's head centre at (x, y).
// scale 1 = reference size (officer head 113 px wide). flip:true mirrors him to face the other way.
// Layer order inside each function is back -> front and is part of the design (see SPEC.md).

import { TRACED } from './traced.mjs';
import { drawFace } from './faces.mjs';
export { EXPRESSIONS } from './faces.mjs';

// Pose controls shared by both characters (all optional):
//   expr      'default' = the traced reference face; or a name from EXPRESSIONS (faces.mjs), or an expression object
//   lean      degrees, rotates body + arms + head around the hips (legs stay planted). + leans right on screen.
//   headTilt  degrees, rotates the head (with cap / hair / face) around the neck.
//   headDrop  px, sinks the head into the shoulders (sad, cowering).
//   pose      limb point lists; a null fingerTip removes the Officer's pointing finger.
//   front     New Guy only: list of 'L' / 'R' arms drawn in front of the head (salute, hand on face).
//   pose.bladeR  New Guy only: a flat hand (thick stroke) from handR to this point, e.g. a salute.
const rot = (deg, c) => (deg ? `rotate(${deg} ${c[0]} ${c[1]})` : '');

const INK = '#050404';

// ---------- helpers ----------
const f = (n) => (Math.round(n * 100) / 100).toString();
function crOpen(pts, move = true) { // Catmull-Rom spline through points -> cubic Bezier path
  const p = [pts[0], ...pts, pts[pts.length - 1]];
  let s = move ? `M${f(pts[0][0])},${f(pts[0][1])}` : `L${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    s += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return s;
}
const limb = (id, pts, w = 7) =>
  `<path id="${id}" d="${crOpen(pts)}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
function star(cx, cy, r, ri, fill) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? ri : r;
    pts.push(`${f(cx + rr * Math.cos(a))},${f(cy + rr * Math.sin(a))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}
function flagPatch(id, x0, y0, x1, y1) { // small US-flag patch: black border, 3 red stripes, blue canton
  const w = x1 - x0, h = y1 - y0, ix = x0 + 1.2, iy = y0 + 1.2, iw = w - 2.4, ih = h - 2.4;
  let s = `<g id="${id}"><rect x="${f(x0)}" y="${f(y0)}" width="${f(w)}" height="${f(h)}" rx="1" fill="#120a0a"/>`;
  s += `<rect x="${f(ix)}" y="${f(iy)}" width="${f(iw)}" height="${f(ih)}" fill="#f2eef0"/>`;
  for (let k = 0; k < 3; k++) s += `<rect x="${f(ix)}" y="${f(iy + (ih * (k * 2 + 1)) / 6.2)}" width="${f(iw)}" height="${f(ih / 6.5)}" fill="#c8424a"/>`;
  return s + `<rect x="${f(ix)}" y="${f(iy)}" width="${f(iw * 0.42)}" height="${f(ih * 0.5)}" fill="#33407a"/></g>`;
}
const button = (id, cx, cy, ro, ri) =>
  `<g id="${id}"><circle cx="${cx}" cy="${cy}" r="${ro}" fill="#0a0606"/><circle cx="${cx}" cy="${cy}" r="${ri}" fill="#f4f2f2"/><circle cx="${cx}" cy="${cy}" r="${f(ri * 0.35)}" fill="#b9b4b4"/></g>`;
// Variable-weight outline: a black copy of the shape, fattened by sw/2 and pushed down-right by (dx,dy),
// with the fill on top. Result: thin line on the lit left/top, thick on the shaded right/bottom.
const outlined = (id, d, fill, sw, dx, dy) =>
  `<g id="${id}"><path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" transform="translate(${dx},${dy})"/><path d="${d}" fill="${fill}"/></g>`;
const handDot = (id, cx, cy, r, sx, sy) => // round fist with a tiny specular dot
  `<g id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${INK}"/><ellipse cx="${sx}" cy="${sy}" rx="1.4" ry="1.2" fill="#e8e8e8"/></g>`;
function wrap(id, origin, { x, y, scale = 1, flip = false }, defs, body) {
  const sx = flip ? -scale : scale;
  return `<g id="${id}" transform="translate(${f(x)},${f(y)}) scale(${f(sx)},${f(scale)}) translate(${f(-origin[0])},${f(-origin[1])})">${defs}${body}</g>`;
}
let uid = 0;

// ---------- shared gradients (ids made unique per instance) ----------
function headGrad(id) {
  return `<radialGradient id="${id}" cx=".42" cy=".4" r=".62"><stop offset=".78" stop-color="#ffffff"/><stop offset="1" stop-color="#ece2ee"/></radialGradient>`;
}
function bottomShade(id) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".86" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>`;
}

// =====================================================================================
// OFFICER  (red polo, navy cap with gold-star badge, angry face, hand on hip, pointing)
// =====================================================================================
export const OFFICER_HEAD = [214.6, 661.9];
export const OFFICER_DEFAULT_POSE = {
  armHip:   [[179, 723], [166.5, 735], [156.5, 743], [151, 751], [149.5, 759], [152, 767], [156, 775], [161.5, 783], [167, 791], [171.5, 799]],
  handHip:  [171.5, 800.5],
  armPoint: [[249, 716], [256, 723.5], [262, 729.5], [268, 733.5], [274, 737], [280, 739.5], [286, 740], [292, 739.5], [298, 736.5], [304, 730.5], [310, 724.5], [316, 717.5], [321.5, 712]],
  handPoint: [321.5, 712], fingerTip: [333, 699.5],
  legFront: [[201, 804], [200.3, 830], [199, 850], [197, 870], [195, 890], [193.2, 910], [193, 934]],
  legBack:  [[233, 812], [233.5, 830], [236, 850], [238, 870], [237.5, 890], [238.5, 905], [241, 915], [245.5, 923]],
};
const OFFICER_FACE = { c: [220.25, 653.75], s: 15.25, rot: -3, mouth: [-0.05, 1.39], head: [-4.1, 3.3] };
const OFFICER_HIP = [217, 806], OFFICER_NECK = [216, 709];
const OFFICER_BODY = 'M182,707 C178,716 176,725 175,735 C173,750 172,765 172.5,780 C173,800 182,812 200,813 L228,813 C246,812 254,803 255.5,788 C257,770 256.5,750 255,735 C254,725 252,715 250,707 Z';

export function drawOfficer(opts = {}) {
  const P = { ...OFFICER_DEFAULT_POSE, ...(opts.pose || {}) };
  const u = `o${++uid}`;
  const defs = `<defs>
<linearGradient id="${u}shirt" gradientUnits="userSpaceOnUse" x1="172" y1="0" x2="258" y2="0">
 <stop offset="0" stop-color="#f17a60"/><stop offset=".09" stop-color="#fb6a52"/><stop offset=".16" stop-color="#e54633"/><stop offset=".21" stop-color="#df412b"/>
 <stop offset=".54" stop-color="#de442f"/><stop offset=".63" stop-color="#ca3b2c"/><stop offset=".72" stop-color="#aa2c20"/><stop offset=".79" stop-color="#9b271a"/><stop offset="1" stop-color="#952a1c"/></linearGradient>
<linearGradient id="${u}cap" gradientUnits="userSpaceOnUse" x1="164" y1="0" x2="263" y2="0">
 <stop offset="0" stop-color="#4168ab"/><stop offset=".08" stop-color="#7e9fe0"/><stop offset=".16" stop-color="#455e98"/><stop offset=".3" stop-color="#354777"/><stop offset=".4" stop-color="#2a3a6a"/><stop offset=".7" stop-color="#253260"/><stop offset="1" stop-color="#1a2340"/></linearGradient>
${headGrad(u + 'head')}${bottomShade(u + 'bs')}</defs>`;
  const lean = rot(opts.lean, OFFICER_HIP);
  const head = `translate(0,${opts.headDrop || 0}) ${rot(opts.headTilt, OFFICER_NECK)}`;
  const face = !opts.expr || opts.expr === 'default'
    ? `<path id="officer_brow_lid_eye_L" d="${TRACED.off_feat_L}" fill="${INK}"/>
  <path id="officer_brow_lid_eye_R" d="${TRACED.off_feat_R}" fill="${INK}"/>
  <path id="officer_mouth" d="${TRACED.off_mouth}" fill="${INK}"/>`
    : drawFace(OFFICER_FACE, opts.expr, u);
  const finger = P.fingerTip
    ? `<path d="M${P.handPoint[0] + 1.5},${P.handPoint[1] - 2} L${P.fingerTip[0]},${P.fingerTip[1]}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` : '';
  const body = `
 ${limb('officer_leg_back', P.legBack)}
 <g transform="${lean}">
 <g id="officer_body">${outlined('officer_shirt', OFFICER_BODY, `url(#${u}shirt)`, 8, 2, 3)}<path d="${OFFICER_BODY}" fill="url(#${u}bs)"/></g>
 <g id="officer_shirt_details">
  <path id="officer_neck_collar" d="M186,707 L250,707 L249,712 C241,712 234,713 229.5,716 L226.5,722.5 L223,715.5 L217.5,715 L214,715.8 L210.5,722.5 L206.5,714.5 C200,712.5 192,711.5 185,712 Z" fill="#0a0505"/>
  <path d="M181.5,716 L188,708.5" stroke="#f3866c" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M230,713.5 L234,707.5" stroke="#f3866c" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
  ${button('officer_button_1', 220, 719.8, 3.4, 2.2)}${button('officer_button_2', 220, 729.4, 3.4, 2.2)}
  ${flagPatch('officer_flag_patch', 190.3, 721.3, 201.1, 729.1)}
  <g id="officer_chest_badge"><circle cx="240" cy="735.3" r="8.9" fill="#0a0606"/><circle cx="240" cy="735.3" r="7.2" fill="#efe4c0"/><circle cx="240" cy="735.3" r="5.6" fill="#1c2742"/>
   <path d="M235.6,740.4 C238,739.6 241,738.4 243.6,736.4" stroke="#f6f3ee" stroke-width="1.9" fill="none" stroke-linecap="round"/>${star(241.6, 733.6, 1.9, 0.8, '#f3ecb4')}</g>
 </g>
 ${limb('officer_arm_hip', P.armHip)}
 ${limb('officer_arm_point', P.armPoint)}
 </g>
 ${limb('officer_leg_front', P.legFront)}
 <g transform="${lean}">
 <circle id="officer_hand_hip" cx="${P.handHip[0]}" cy="${P.handHip[1]}" r="7" fill="${INK}"/>
 <g id="officer_hand_point">${handDot('fist', P.handPoint[0], P.handPoint[1], 7.2, P.handPoint[0] + 0.5, P.handPoint[1] + 0.3)}${finger}</g>
 <g id="officer_head_group" transform="${head}">
 <g id="officer_head"><path d="${TRACED.off_head_ink}" fill="${INK}"/><path d="${TRACED.off_head_white}" fill="url(#${u}head)"/></g>
 <g id="officer_hair_tuft"><path d="M165.5,623.5 L183,623.5 C181,627 178.5,631 176,635 C174.5,638 173.5,641 172,643.5 C170,645 167,644.5 165.5,641.5 C163.8,638 162.8,633 163.2,628.5 Z" fill="#0b0a0e"/>
  <path d="M167,625.5 L179.5,625.5 C177.5,629 175,633 173.5,636 C172.5,638.5 171.5,640.5 170,641.5 C168.5,641.5 167.5,640 166.8,638 C165.5,634 165.3,629.5 167,625.5 Z" fill="#6e7079"/>
  <path d="M170.5,627 L168.5,639 M174,627 L170.5,637.5 M177,627 L172.5,634.5" stroke="#b9bcc6" stroke-width=".9" stroke-linecap="round" opacity=".85"/></g>
 <g id="officer_face">${face}</g>
 <g id="officer_cap"><path d="${TRACED.cap_outer}" fill="#06040c"/><path d="${TRACED.cap_crown}" fill="url(#${u}cap)"/>
  <path d="M167.5,600 C170,592 178,589 190,587.5 C200,586.4 210,586 216,586" stroke="#8aa4d6" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".9"/>
  <path d="M166,615.2 C196,613.8 230,612.4 261.5,611" stroke="#4a527c" stroke-width="2.6" fill="none" opacity=".85"/>
  <g id="officer_cap_badge"><circle cx="222.5" cy="600.3" r="10.8" fill="#070507"/><circle cx="222.5" cy="600.3" r="8.6" fill="#e2c77a"/><circle cx="222.5" cy="600.3" r="6.3" fill="#1c2036"/>${star(222.5, 600.6, 4.0, 1.7, '#f6f1c4')}</g>
 </g>
 </g>
 </g>`;
  return wrap('OFFICER', OFFICER_HEAD, { x: OFFICER_HEAD[0], y: OFFICER_HEAD[1], ...opts }, defs, body);
}

// =====================================================================================
// NEW GUY  (yellow polo with "NEW GUY" name tag, brown hair, nervous smile, sweat drop)
// =====================================================================================
export const NEWGUY_HEAD = [422.6, 682.7];
export const NEWGUY_DEFAULT_POSE = {
  armL: [[392, 747], [390, 751], [384, 760], [378, 769.5], [372, 778], [365, 786], [357, 793], [349, 799], [341, 804], [334, 806.5], [328, 807.5]],
  handL: [327.5, 807.5],
  armR: [[456, 746], [464, 758], [470, 767], [476, 775], [482, 783.5], [488, 791], [494, 796.5], [500, 799.5], [506, 801.5], [512, 802.5], [518, 804], [524, 805]],
  handR: [524, 805],
  legL: [[407, 856], [406.5, 880], [405, 900], [403, 920], [402, 940], [401, 960], [400, 980], [398.5, 1012]],
  legR: [[444, 856], [445, 880], [447, 900], [448.5, 920], [449.5, 940], [450.5, 960], [451.5, 980], [453, 1012]],
};
const NEWGUY_FACE = { c: [423.95, 672.5], s: 19.25, rot: 0, mouth: [0.02, 1.32], head: [-3.5, 3.45] };
const NEWGUY_HIP = [425, 852], NEWGUY_NECK = [424, 740];
const NEWGUY_BODY = 'M391,739 C389,748 387,758 385,770 C383,785 382.5,805 383,825 C383.5,845 390,860 410,861.5 L440,861.5 C458,860 465,848 466,830 C467,810 466,790 464,775 C462,760 459,748 457,739 Z';
// hand-lettered "NEW GUY", drawn in tag space (u along the tag, v down), 6.6 units tall
const LETTERS = {
  N: [[[0, 6.6], [0, 0], [3.6, 6.6], [3.6, 0]]],
  E: [[[3.2, 0], [0, 0], [0, 6.6], [3.2, 6.6]], [[0, 3.2], [2.6, 3.2]]],
  W: [[[0, 0], [1.1, 6.6], [2.4, 2.4], [3.7, 6.6], [4.8, 0]]],
  G: [[[3.6, 1.0], [2.4, 0], [1.0, 0.3], [0, 2.4], [0.3, 5.4], [1.8, 6.6], [3.4, 5.9], [3.8, 3.8], [2.2, 3.8]]],
  U: [[[0, 0], [0, 4.8], [1.2, 6.6], [2.6, 6.6], [3.6, 4.8], [3.6, 0]]],
  Y: [[[0, 0], [1.8, 3.2], [3.6, 0]], [[1.8, 3.2], [1.8, 6.6]]],
};
function lettering(text, u0, v0, gap) {
  let u = u0, d = '';
  for (const ch of text) {
    if (ch === ' ') { u += 2.6; continue; }
    const strokes = LETTERS[ch]; let w = 0;
    for (const s of strokes) { d += 'M' + s.map(([a, b]) => `${f(u + a)},${f(v0 + b)}`).join(' L'); w = Math.max(w, ...s.map((p) => p[0])); }
    u += w + gap;
  }
  return d;
}

export function drawNewGuy(opts = {}) {
  const P = { ...NEWGUY_DEFAULT_POSE, ...(opts.pose || {}) };
  const u = `n${++uid}`;
  const defs = `<defs>
<linearGradient id="${u}shirt" gradientUnits="userSpaceOnUse" x1="382" y1="0" x2="468" y2="0">
 <stop offset=".02" stop-color="#fff9a8"/><stop offset=".07" stop-color="#ffee70"/><stop offset=".12" stop-color="#ffe359"/><stop offset=".16" stop-color="#ffd33c"/><stop offset=".21" stop-color="#ffce31"/>
 <stop offset=".58" stop-color="#fdcb2f"/><stop offset=".63" stop-color="#ebb828"/><stop offset=".67" stop-color="#dca920"/><stop offset=".72" stop-color="#ca9b15"/><stop offset=".77" stop-color="#c39410"/><stop offset="1" stop-color="#c09412"/></linearGradient>
<linearGradient id="${u}hair" gradientUnits="userSpaceOnUse" x1="355" y1="0" x2="495" y2="0">
 <stop offset="0" stop-color="#b98a55"/><stop offset=".25" stop-color="#c58b4b"/><stop offset=".55" stop-color="#d39a5a"/><stop offset=".72" stop-color="#a26a32"/><stop offset="1" stop-color="#7f4f20"/></linearGradient>
<radialGradient id="${u}drop" cx=".4" cy=".6" r=".6"><stop offset="0" stop-color="#e6f6ff"/><stop offset=".5" stop-color="#bfe8fc"/><stop offset="1" stop-color="#8fc9ea"/></radialGradient>
${headGrad(u + 'head')}${bottomShade(u + 'bs')}</defs>`;
  const tagRot = -5.5, tagC = [441.8, 768.2];
  const lean = rot(opts.lean, NEWGUY_HIP);
  const head = `translate(0,${opts.headDrop || 0}) ${rot(opts.headTilt, NEWGUY_NECK)}`;
  const front = new Set(opts.front || []);
  const arm = (k) => limb('newguy_arm_' + k, P['arm' + k]);
  const hand = (k) => k === 'L'
    ? handDot('newguy_hand_L', P.handL[0], P.handL[1], 7.6, P.handL[0] + 1.5, P.handL[1] + 0.3)
    : handDot('newguy_hand_R', P.handR[0], P.handR[1], 7.8, P.handR[0] + 0.5, P.handR[1] + 0.2) +
      (P.bladeR ? `<path id="newguy_flat_hand_R" d="M${P.handR[0]},${P.handR[1]} L${P.bladeR[0]},${P.bladeR[1]}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>` : '');
  const isDefault = !opts.expr || opts.expr === 'default';
  const body = `
 ${limb('newguy_leg_L', P.legL, 6.6)}
 ${limb('newguy_leg_R', P.legR, 6.6)}
 <g transform="${lean}">
 <g id="newguy_body">${outlined('newguy_shirt', NEWGUY_BODY, `url(#${u}shirt)`, 9, 1.5, 3)}<path d="${NEWGUY_BODY}" fill="url(#${u}bs)"/></g>
 <g id="newguy_shirt_details">
  <path id="newguy_neck" d="M392,738.5 L457,738.5 L456.5,743 L392.5,743 Z" fill="#0a0505"/>
  <path id="newguy_collar_notch_L" d="M410.5,742 L419,742 L415.6,752.6 Z" fill="#0a0505" stroke="#0a0505" stroke-width="1" stroke-linejoin="round"/>
  <path id="newguy_collar_notch_R" d="M430.8,742 L438.6,742 L434.5,752.2 Z" fill="#0a0505" stroke="#0a0505" stroke-width="1" stroke-linejoin="round"/>
  ${button('newguy_button_1', 424.4, 749.6, 4, 2.6)}${button('newguy_button_2', 424.4, 759.2, 4, 2.6)}
  ${flagPatch('newguy_flag_patch', 395.6, 751.8, 407.8, 761.8)}
  <g id="newguy_name_tag" transform="${opts.flip ? `translate(${tagC[0]},0) scale(-1,1) translate(${-tagC[0]},0) ` : ''}rotate(${tagRot} ${tagC[0]} ${tagC[1]})">
   <rect x="${f(tagC[0] - 18.3)}" y="${f(tagC[1] - 5.6)}" width="36.6" height="11.2" rx="0.8" fill="#f3efda" stroke="#2a2010" stroke-width="1.3"/>
   <path id="newguy_tag_text" d="${lettering('NEW GUY', tagC[0] - 16.6, tagC[1] - 3.4, 0.9)}" fill="none" stroke="#0a0808" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
 </g>
 ${['L', 'R'].filter((k) => !front.has(k)).map(arm).join('')}
 ${['L', 'R'].filter((k) => !front.has(k)).map(hand).join('')}
 <g id="newguy_head_group" transform="${head}">
 <g id="newguy_head"><path d="${TRACED.ng_head_ink}" fill="${INK}"/><path d="${TRACED.ng_head_white}" fill="url(#${u}head)"/></g>
 <g id="newguy_hair"><path d="${TRACED.ng_hair}" fill="url(#${u}hair)" stroke="#120804" stroke-width="3.6" stroke-linejoin="round" paint-order="stroke"/>
  <path d="M381,627 C388,621 396,618 404,616 M414,616 C424,614.5 436,614.5 446,616 M454,624 C462,629 469,634 474,641 M370,642 C373,636 377,631 382,627" stroke="#e4b57a" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>
  <path d="M398,624 C404,621 410,620 416,621 M426,622 C434,620 442,621 450,624 M478,646 C482,653 485,660 487,668" stroke="#7a4a1c" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".7"/></g>
 <g id="newguy_face">${isDefault ? `
  <path id="newguy_brow_L" d="${TRACED.ng_brow_L}" fill="${INK}"/>
  <path id="newguy_brow_R" d="${TRACED.ng_brow_R}" fill="${INK}"/>
  <path id="newguy_eye_L" d="${TRACED.ng_eye_L}" fill="${INK}"/>
  <path id="newguy_eye_R" d="${TRACED.ng_eye_R}" fill="${INK}"/>
  <path id="newguy_mouth_teeth" d="${TRACED.ng_mouth}" fill="${INK}" fill-rule="evenodd"/>` : drawFace(NEWGUY_FACE, opts.expr, u)}
 </g>
 ${isDefault ? `<g id="newguy_sweat_drop"><path d="${TRACED.ng_drop}" fill="url(#${u}drop)" stroke="${INK}" stroke-width="4" stroke-linejoin="round" paint-order="stroke"/><ellipse cx="464" cy="652" rx="1.3" ry="2.6" fill="#fff" opacity=".9"/></g>` : ''}
 </g>
 ${['L', 'R'].filter((k) => front.has(k)).map(arm).join('')}
 ${['L', 'R'].filter((k) => front.has(k)).map(hand).join('')}
 </g>`;
  return wrap('NEWGUY', NEWGUY_HEAD, { x: NEWGUY_HEAD[0], y: NEWGUY_HEAD[1], ...opts }, defs, body);
}

export function svgDoc(inner, w = 804, h = 1434) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
}
