// Expressions for both characters, drawn in one shared "face space" so a single expression fits either head.
//
// Face space: origin = midpoint between the eyes, unit = half the eye gap.
//   left eye at (-1, 0), right eye at (+1, 0), x right, y down.
//   Officer: origin (220.25, 653.75), unit 15.25 px.  New Guy: origin (423.95, 672.5), unit 19.25 px.
//   Both source faces measure the same in this space: eyes rx .34, ry .47; mouth about 1.35 below the eyes.
// Brows and eye shapes are written for ONE eye in "eye space": x positive = toward the nose.
// The right eye gets the same points mirrored, unless the expression gives its own browR / eyeR.
//
// Style rules kept from the source: solid black features, no outline on eyes, thick round-ended
// tapered brows, mouths as one filled black shape (teeth white, tongue pink only when open).

const INK = '#050404';
const f = (n) => (Math.round(n * 1000) / 1000).toString();

// Catmull-Rom sample through points
function sample(pts, per = 10) {
  const p = [pts[0], ...pts, pts[pts.length - 1]], out = [];
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
// Ink stroke that is thick in the middle and thin at both ends, with round ends (the source brush look).
export function taper(pts, wMid, wEnd, fill = INK) {
  const s = sample(pts), n = s.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const w = (wEnd + (wMid - wEnd) * Math.sin((Math.PI * i) / (n - 1))) / 2;
    L.push([s[i][0] - ty * w, s[i][1] + tx * w]); R.push([s[i][0] + ty * w, s[i][1] - tx * w]);
  }
  const poly = [...L, ...R.reverse()].map((q) => `${f(q[0])},${f(q[1])}`).join(' ');
  const e0 = s[0], e1 = s[n - 1];
  return `<polygon points="${poly}" fill="${fill}"/><circle cx="${f(e0[0])}" cy="${f(e0[1])}" r="${f(wEnd / 2)}" fill="${fill}"/><circle cx="${f(e1[0])}" cy="${f(e1[1])}" r="${f(wEnd / 2)}" fill="${fill}"/>`;
}
// Teardrop, tip pointing up (rotate with ang), round end radius r at (x, y). Ink outline like the source sweat drop.
export function drop(x, y, r, ang = -25, sw = 0.12) {
  const d = `M0,${-2.1 * r} C${0.55 * r},${-1.35 * r} ${r},${-0.75 * r} ${r},0 A${r},${r} 0 0 1 ${-r},0 C${-r},${-0.75 * r} ${-0.55 * r},${-1.35 * r} 0,${-2.1 * r} Z`;
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${ang})"><path d="${d}" fill="#bfe8fc" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke"/><ellipse cx="${f(-0.35 * r)}" cy="${f(-0.25 * r)}" rx="${f(0.16 * r)}" ry="${f(0.32 * r)}" fill="#fff" opacity=".9"/></g>`;
}

// ---------- eyes ----------
function eye(e, side, id) {
  const m = side === 'L' ? 1 : -1, cx = side === 'L' ? -1 : 1; // m mirrors eye-space x
  const X = (x) => cx + m * x;
  const t = e.type || 'oval';
  const dx = e.dx || 0, dy = e.dy || 0; // look direction, in face space (not mirrored)
  if (t === 'oval') {
    const rx = e.rx ?? 0.34, ry = e.ry ?? 0.47;
    return `<ellipse id="${id}" cx="${f(cx + dx)}" cy="${f(dy)}" rx="${rx}" ry="${ry}" fill="${INK}"/>`;
  }
  if (t === 'wide') { // white eyeball with an ink ring and a black pupil
    const r = e.r ?? 0.52, ry = e.ry ?? r * 1.12, pr = e.pr ?? 0.17;
    return `<g id="${id}"><ellipse cx="${f(cx)}" cy="0" rx="${r}" ry="${f(ry)}" fill="#fff" stroke="${INK}" stroke-width=".13"/><ellipse cx="${f(cx + dx)}" cy="${f(dy)}" rx="${pr}" ry="${f(pr * 1.15)}" fill="${INK}"/></g>`;
  }
  if (t === 'happy') // closed, curved up: ∩
    return `<g id="${id}">${taper([[X(-0.38), 0.14], [X(0), -0.2], [X(0.38), 0.14]], 0.24, 0.13)}</g>`;
  if (t === 'laugh') // squeezed shut: > on the left eye, < on the right
    return `<g id="${id}">${taper([[X(-0.3), -0.3], [X(0.24), 0], [X(-0.3), 0.3]].map(([x, y], i) => [x, y]), 0.22, 0.14)}</g>`;
  if (t === 'half') { // flat upper lid cutting the oval: bored, suspicious, smug
    const rx = e.rx ?? 0.36, ry = e.ry ?? 0.47, lid = e.lid ?? -0.05, tilt = e.lidTilt ?? 0; // tilt >0 drops the inner end
    const pts = [];
    for (let a = 0; a <= 180; a += 10) {
      const r = (a * Math.PI) / 180; const y = ry * Math.sin(r);
      if (y >= lid) pts.push([cx + dx + rx * Math.cos(r), dy + y]);
    }
    const yl = (x) => dy + lid + tilt * m * (x - cx);
    const body = `<path d="M${f(cx + dx - rx)},${f(yl(cx + dx - rx))} L${f(cx + dx + rx)},${f(yl(cx + dx + rx))} ${pts.map((q) => `L${f(q[0])},${f(Math.max(q[1], yl(q[0])))}`).join(' ')} Z" fill="${INK}"/>`;
    const lidLine = taper([[cx + dx - rx * 1.35, yl(cx + dx - rx * 1.35)], [cx + dx + rx * 1.35, yl(cx + dx + rx * 1.35)]], 0.2, 0.14);
    return `<g id="${id}">${body}${lidLine}</g>`;
  }
  if (t === 'shut') // relaxed closed line, slightly down: ∪
    return `<g id="${id}">${taper([[X(-0.36), -0.05], [X(0), 0.14], [X(0.36), -0.05]], 0.2, 0.12)}</g>`;
  throw new Error('eye type ' + t);
}
function brow(pts, side, w = 0.27) {
  const m = side === 'L' ? 1 : -1, cx = side === 'L' ? -1 : 1;
  return taper(pts.map(([x, y]) => [cx + m * x, y]), w, 0.13);
}

// ---------- mouths (centred on the character's mouth point) ----------
const TONGUE = '#e0566a';
function mouth(mo, uid) {
  const t = mo.type;
  if (t === 'grin' || t === 'scream' || t === 'O') {
    let d;
    if (t === 'grin') { // D-shape: gently smiling top edge, deep round bottom
      const w = mo.w ?? 0.95, h = mo.h ?? 0.9, sag = mo.sag ?? 0.12;
      d = `M${-w},0 Q0,${f(sag * 2)} ${w},0 C${f(w * 0.95)},${f(h * 0.85)} ${f(w * 0.45)},${f(h)} 0,${f(h)} C${f(-w * 0.45)},${f(h)} ${f(-w * 0.95)},${f(h * 0.85)} ${-w},0 Z`;
    } else if (t === 'scream') { // tall rounded shape, wider at the top
      const w = mo.w ?? 0.6, h = mo.h ?? 1.25;
      d = `M${-w},0 C${-w},${f(-h * 0.22)} ${w},${f(-h * 0.22)} ${w},0 C${f(w * 1.02)},${f(h * 0.6)} ${f(w * 0.6)},${f(h)} 0,${f(h)} C${f(-w * 0.6)},${f(h)} ${f(-w * 1.02)},${f(h * 0.6)} ${-w},0 Z`;
    } else { // O: rounded oval, a little taller than wide
      const w = mo.w ?? 0.3, h = mo.h ?? 0.82;
      d = `M0,0 C${f(w * 0.56)},0 ${w},${f(h * 0.22)} ${w},${f(h * 0.5)} C${w},${f(h * 0.8)} ${f(w * 0.56)},${f(h)} 0,${f(h)} C${f(-w * 0.56)},${f(h)} ${-w},${f(h * 0.8)} ${-w},${f(h * 0.5)} C${-w},${f(h * 0.22)} ${f(-w * 0.56)},0 0,0 Z`;
    }
    const cid = `${uid}mclip`;
    let inner = '';
    const bot = t === 'grin' ? (mo.h ?? 0.9) : t === 'scream' ? (mo.h ?? 1.25) : (mo.h ?? 0.82);
    if (mo.tongue !== false && t !== 'O') inner += `<ellipse cx="${f(mo.tongueX ?? 0.08)}" cy="${f(bot * 1.0)}" rx="${f((mo.w ?? 0.8) * 0.62)}" ry="${f(bot * 0.42)}" fill="${TONGUE}"/>`;
    if (t === 'O') inner += `<ellipse cx="0" cy="${f(bot)}" rx="${f((mo.w ?? 0.3) * 0.75)}" ry="${f(bot * 0.3)}" fill="${TONGUE}"/>`;
    if (mo.teeth) { // a row of small white teeth along the top edge (source: 4 top teeth with ink gaps)
      const w = mo.w ?? 0.95, n = mo.teeth, tw = (1.5 * w) / n, ty = t === 'scream' ? -0.12 : 0.02;
      for (let i = 0; i < n; i++) inner += `<rect x="${f(-0.75 * w + i * tw + 0.025)}" y="${f(ty)}" width="${f(tw - 0.05)}" height="${f(mo.toothH ?? 0.2)}" rx=".04" fill="#fff"/>`;
    }
    return `<g id="mouth" transform="translate(${mo.dx ?? 0},${mo.dy ?? 0})"><clipPath id="${cid}"><path d="${d}"/></clipPath><path d="${d}" fill="${INK}"/><g clip-path="url(#${cid})">${inner}</g></g>`;
  }
  const g = (s) => `<g id="mouth" transform="translate(${mo.dx ?? 0},${mo.dy ?? 0})">${s}</g>`;
  if (t === 'frown') { const w = mo.w ?? 0.55, h = mo.h ?? 0.28; return g(taper([[-w, h], [-w * 0.45, 0.02], [0, -0.05], [w * 0.45, 0.02], [w, h]], 0.28, 0.14)); }
  if (t === 'smirk') { const w = mo.w ?? 0.62; return g(taper([[-w, 0.06], [-w * 0.2, 0.14], [w * 0.45, 0.04], [w, -0.22]], 0.3, 0.13)); }
  if (t === 'wobble') { const w = mo.w ?? 0.62; return g(taper([[-w, 0.05], [-w * 0.5, -0.08], [0, 0.06], [w * 0.5, -0.08], [w, 0.05]], 0.22, 0.12)); }
  if (t === 'flat') { const w = mo.w ?? 0.5; return g(taper([[-w, 0], [w, 0]], 0.26, 0.14)); }
  throw new Error('mouth type ' + t);
}

// ---------- extras ----------
function extras(list = [], face) {
  const [hl, hr] = face.head || [-3.5, 3.5]; // head edges left/right in face units
  let s = '';
  for (const x of list) {
    if (x.type === 'sweat') s += drop(x.x, x.y, x.r ?? 0.24, x.ang ?? -25);
    if (x.type === 'tear') s += drop(x.x, x.y, x.r ?? 0.2, x.ang ?? 0);
    if (x.type === 'laughTears') // little drops flying off the outer eye corners
      s += drop(-2.05, -0.35, 0.17, -70) + drop(-2.3, 0.15, 0.13, -100) + drop(2.05, -0.35, 0.17, 70) + drop(2.3, 0.15, 0.13, 100);
    if (x.type === 'blush')
      s += `<ellipse cx="-1.35" cy="${x.y ?? 0.72}" rx=".42" ry=".2" fill="#f28b8b" opacity=".55"/><ellipse cx="1.35" cy="${x.y ?? 0.72}" rx=".42" ry=".2" fill="#f28b8b" opacity=".55"/>`;
    if (x.type === 'shock') // short ink strokes off the side of the head
      s += [[hl - 0.25, -1.35, hl - 0.85, -1.85], [hl - 0.4, -0.35, hl - 1.05, -0.4], [hr + 0.25, -1.35, hr + 0.85, -1.85], [hr + 0.4, -0.35, hr + 1.05, -0.4]]
        .map(([a, b, c, d]) => `<path d="M${a},${b} L${c},${d}" stroke="${INK}" stroke-width=".16" stroke-linecap="round"/>`).join('');
    if (x.type === 'gloom') // three short blue lines hanging above the head (sad / dejected)
      s += [-0.7, 0, 0.7].map((u) => `<path d="M${u},${x.y ?? -4.5} L${u},${(x.y ?? -4.5) + 0.6}" stroke="#4f64a0" stroke-width=".14" stroke-linecap="round" opacity=".85"/>`).join('');
  }
  return s;
}

// ---------- the expressions ----------
// Brow points are eye space (x toward the nose). Eye centre is (0,0); source brows sit about 0.9-1.5 above.
export const EXPRESSIONS = {
  // Officer set
  suspicious: { // one brow pressed down, other cocked up, lids half shut, sideways smirk
    eyeL: { type: 'half', lid: -0.08, lidTilt: 0.18, dx: 0.1 }, eyeR: { type: 'oval', rx: 0.33, ry: 0.46, dx: 0.12 },
    browL: [[-0.55, -0.6], [0, -0.55], [0.48, -0.42]], browR: [[0.45, -0.88], [0, -1.12], [-0.55, -0.98]],
    mouth: { type: 'smirk', w: 0.62, dx: 0.1 },
  },
  shocked: { // eyes popped wide, brows shot up, jaw dropped
    eyeL: { type: 'wide', r: 0.5, pr: 0.17 }, eyeR: { type: 'wide', r: 0.5, pr: 0.17 },
    browL: [[0.45, -1.12], [0, -1.32], [-0.5, -1.2]],
    mouth: { type: 'O', w: 0.34, h: 0.82, dy: 0.05 },
    extras: [{ type: 'shock' }],
  },
  laughing: { // eyes squeezed > <, huge open grin, tears of laughter
    eyeL: { type: 'laugh' }, eyeR: { type: 'laugh' },
    browL: [[0.45, -0.72], [0, -0.92], [-0.5, -0.82]],
    mouth: { type: 'grin', w: 0.95, h: 1.0, sag: 0.1, teeth: 4, toothH: 0.18, dy: -0.05 },
    extras: [{ type: 'laughTears' }],
  },
  // New Guy set
  proud: { // eyes closed happy, brows lifted, big toothy grin, rosy cheeks
    eyeL: { type: 'happy' }, eyeR: { type: 'happy' },
    browL: [[0.48, -1.22], [0, -1.36], [-0.52, -1.24]],
    mouth: { type: 'grin', w: 1.0, h: 0.82, sag: 0.08, teeth: 5, toothH: 0.17, tongue: true },
    extras: [{ type: 'blush', y: 0.68 }],
  },
  terrified: { // tiny pupils in wide eyes, worried brows, screaming, sweat flying
    eyeL: { type: 'wide', r: 0.5, ry: 0.6, pr: 0.11 }, eyeR: { type: 'wide', r: 0.5, ry: 0.6, pr: 0.11 },
    browL: [[0.45, -1.55], [0, -1.38], [-0.55, -1.12]],
    mouth: { type: 'scream', w: 0.62, h: 1.2, teeth: 4, toothH: 0.18, dy: 0.08 },
    extras: [{ type: 'sweat', x: 2.15, y: -1.3, r: 0.26, ang: 30 }, { type: 'sweat', x: -2.2, y: -1.0, r: 0.22, ang: -30 }, { type: 'sweat', x: 2.55, y: -0.25, r: 0.18, ang: 45 }, { type: 'shock' }],
  },
  sad: { // brows tilted up in the middle, eyes looking down, small frown, one tear
    eyeL: { type: 'oval', rx: 0.31, ry: 0.42, dy: 0.12, dx: 0.02 }, eyeR: { type: 'oval', rx: 0.31, ry: 0.42, dy: 0.12, dx: -0.02 },
    browL: [[0.45, -1.2], [0, -1.0], [-0.55, -0.82]],
    mouth: { type: 'frown', w: 0.5, h: 0.24, dy: 0.2 },
    extras: [{ type: 'tear', x: -1.12, y: 0.95, r: 0.18 }, { type: 'gloom' }],
  },
};

// face = { c: [x, y], s: unit px, rot: deg, mouth: [x, y] and head: [left, right] edges, in face space }
export function drawFace(face, expr, uid = 'f') {
  const e = typeof expr === 'string' ? EXPRESSIONS[expr] : expr;
  if (!e) throw new Error('unknown expression ' + expr);
  const browR = e.browR || e.browL;
  const body = brow(e.browL, 'L') + brow(browR, 'R') + eye(e.eyeL, 'L', 'eye_L') + eye(e.eyeR || e.eyeL, 'R', 'eye_R') +
    `<g transform="translate(${face.mouth[0]},${face.mouth[1]})">${mouth(e.mouth, uid)}</g>` + extras(e.extras, face);
  return `<g transform="translate(${face.c[0]},${face.c[1]}) rotate(${face.rot}) scale(${face.s})">${body}</g>`;
}
