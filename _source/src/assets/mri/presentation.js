{

/* ============================================================
   1. Small maths kit: vectors, matrices, splines, easing, noise
   ============================================================ */
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  mad: (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
};
const M4 = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  // sx, sy slide the finished picture sideways or up, so the subject can sit beside the text
  persp(fovy, asp, n, f, sx = 0, sy = 0) {
    const t = 1 / Math.tan(fovy / 2);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, -sx, -sy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
  },
  view(eye, fwd, up) {
    const z = V.mul(fwd, -1), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1]);
  },
  point(m, p) {
    const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w];
  }
};
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
  const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z);
  return mix(mix(mix(hash3(X, Y, Z), hash3(X + 1, Y, Z), u), mix(hash3(X, Y + 1, Z), hash3(X + 1, Y + 1, Z), u), v),
    mix(mix(hash3(X, Y, Z + 1), hash3(X + 1, Y, Z + 1), u), mix(hash3(X, Y + 1, Z + 1), hash3(X + 1, Y + 1, Z + 1), u), v), w);
}
/* A smooth spline through camera keys {s, p:[eye], t:[target], f:fov, sh:shift, r:roll}.
   s is the beat number, so s=2 is exactly the framing of the third beat. */
function spline(keys) {
  const flat = keys.map(k => [...k.p, ...k.t, k.f, k.sh ?? 1, k.r ?? 0]), S = keys.map(k => k.s), n = keys.length;
  const tan = flat.map((v, i) => v.map((_, j) => {
    if (i === 0) return (flat[1][j] - v[j]) / (S[1] - S[0]);
    if (i === n - 1) return (v[j] - flat[i - 1][j]) / (S[i] - S[i - 1]);
    const a = S[i] - S[i - 1], b = S[i + 1] - S[i];
    return ((v[j] - flat[i - 1][j]) / a * b + (flat[i + 1][j] - v[j]) / b * a) / (a + b);
  }));
  return s => {
    s = clamp(s, S[0], S[n - 1]);
    let i = 0; while (i < n - 2 && s > S[i + 1]) i++;
    const h = S[i + 1] - S[i], t = (s - S[i]) / h, t2 = t * t, t3 = t2 * t;
    const o = flat[i].map((a, j) => (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * h * tan[i][j] + (3 * t2 - 2 * t3) * flat[i + 1][j] + (t3 - t2) * h * tan[i + 1][j]);
    return { p: o.slice(0, 3), t: o.slice(3, 6), f: o[6], sh: o[7], r: o[8] };
  };
}
/* Moves s to a new beat. Starts from the current speed, so pressing a key
   in the middle of a move bends the path instead of jerking it. */
function glide(s0, v0, s1, T) {
  const d = s1 - s0, v = v0 * T;
  return time => {
    const t = clamp(time / T), t2 = t * t, t3 = t2 * t, t4 = t3 * t, t5 = t4 * t;
    const h = 10 * t3 - 15 * t4 + 6 * t5, k = t - 6 * t3 + 8 * t4 - 3 * t5;
    const dh = 30 * t2 - 60 * t3 + 30 * t4, dk = 1 - 18 * t2 + 32 * t3 - 15 * t4;
    return { s: s0 + d * h + v * k, v: t >= 1 ? 0 : (d * dh + v * dk) / T, done: t >= 1 };
  };
}

/* ============================================================
   2. The anatomy: a synthetic upper abdomen, computed here.
      No patient image is used anywhere in this file.
      Axes: x to the picture's right (patient's left), y to the front, z to the head.
   ============================================================ */
const VOL = { w: 160, h: 116, d: 96, ex: 1.05, ey: 0.76, ez: 0.8, data: null };
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, a, b, c) => { const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
function sdLiver(x, y, z) {
  const right = ell(x + .44, y + .03, z + .02, .45, .51, .62), left = ell(x - .08, y - .22, z - .22, .54, .21, .27);
  let d = smin(right, left, .17);
  d = smax(d, (0.10 + .62 * (x - .3) + .10 * Math.sin(3 * y) - z) / 1.18, .13);       // the slanted lower edge
  d = smax(d, -ell(x - .03, y + .43, z, .29, .37, 1.3), .10);                          // room for the spine
  d = smax(d, -ell(x + .17, y - .02, z + .34, .16, .22, .22), .09);                    // the hilum, where vessels enter
  d = smax(d, (Math.hypot(x / .87, y / .60) - 1) * .6, .06);                           // held by the ribs
  d += .024 * Math.exp(-Math.pow((x - .03) / .028, 2)) * smooth(.12, .34, y);           // the cleft between the lobes
  return d + .010 * Math.sin(5 * x + 1) * Math.sin(6 * y + 2) * Math.sin(5 * z);
}
const gradLiver = (p, e = .006) => V.norm([
  sdLiver(p[0] + e, p[1], p[2]) - sdLiver(p[0] - e, p[1], p[2]),
  sdLiver(p[0], p[1] + e, p[2]) - sdLiver(p[0], p[1] - e, p[2]),
  sdLiver(p[0], p[1], p[2] + e) - sdLiver(p[0], p[1], p[2] - e)]);

/* The lesion sits just under the liver's surface, on the upper outer side. */
const LESION = (() => {
  const dir = V.norm([-.50, .60, .42]); let p = [-.42, .02, .02];
  while (sdLiver(...p) < -.040) p = V.mad(p, dir, .004);
  return { p, r: .052 };
})();

/* Two vessel trees grown inside the liver: portal (from the hilum) and hepatic (from the top). */
function growVessels() {
  const R = rng(20820), lines = [];
  const grow = (p, dir, len, rad, depth, dist, kind) => {
    const pts = [[...p, rad, dist]], n = 7; let d = dir;
    for (let i = 1; i <= n; i++) {
      const inside = sdLiver(...p);
      if (i > 2 && inside > -.028) break;
      if (inside > -.12) d = V.norm(V.mad(d, gradLiver(p), -(.12 + inside) * 2.3));
      d = V.norm(V.add(d, [(R() - .5) * .30, (R() - .5) * .30, (R() - .5) * .30]));
      p = V.mad(p, d, len / n); dist += len / n;
      pts.push([...p, rad * mix(1, .74, i / n), dist]);
    }
    lines.push({ kind, pts });
    if (depth <= 0 || rad < .0022 || sdLiver(...p) > -.034) return;
    const kids = R() < .30 ? 3 : 2, a0 = R() * 6.283;
    const u = V.norm(V.cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), w = V.cross(d, u);
    for (let k = 0; k < kids; k++) {
      const a = a0 + k * 6.283 / kids, spread = .50 + R() * .40;
      const nd = V.norm(V.add(d, V.add(V.mul(u, Math.cos(a) * spread), V.mul(w, Math.sin(a) * spread))));
      grow(p, nd, len * (.72 + R() * .16), rad * (.60 + R() * .12), depth - 1, dist, kind);
    }
  };
  const hil = [-.15, .03, -.10];
  grow([-.02, -.05, -.42], V.norm([-.35, .22, .9]), .36, .036, 0, -.36, 0);
  grow(hil, V.norm([-1, .10, .16]), .25, .033, 6, 0, 0);
  grow(hil, V.norm([.62, .62, .55]), .22, .025, 5, 0, 0);
  const top = [-.13, -.05, .36];
  grow(top, V.norm([-1, .02, -.45]), .27, .027, 5, 0, 1);
  grow(top, V.norm([-.45, .80, -.42]), .25, .025, 5, 0, 1);
  grow(top, V.norm([.65, .68, -.12]), .24, .021, 4, 0, 1);
  return lines;
}

/* Fill the 3D texture. Channels: R plain tissue, G liver, B veins, A arteries and fast-enhancing organs. */
async function buildVolume(lines, tick) {
  const { w, h, d, ex, ey, ez } = VOL, data = new Uint8Array(w * h * d * 4), px = 2 * ex / w;
  const occ = sd => clamp(.5 - sd / (px * 1.5));
  let last = performance.now();
  for (let k = 0; k < d; k++) {
    const z = ((k + .5) / d * 2 - 1) * ez;
    for (let j = 0; j < h; j++) {
      const y = ((j + .5) / h * 2 - 1) * ey;
      for (let i = 0; i < w; i++) {
        const x = ((i + .5) / w * 2 - 1) * ex, o = (k * w * h + j * w + i) * 4;
        const taper = 1 - .05 * z * z;
        const b = Math.pow(Math.pow(Math.abs(x) / (.99 * taper), 2.35) + Math.pow(Math.abs(y + (y < 0 ? .015 : 0)) / (.70 * taper), 2.35), 1 / 2.35);
        if (b > 1.02) continue;
        let r = .15, g = 0, v = 0, a = 0;
        const put = (m, val) => { r = mix(r, val, m); };
        const n1 = noise3(x * 9 + 3, y * 9, z * 9), n2 = noise3(x * 26, y * 26, z * 14);
        // body wall: skin, fat, muscle, ribs
        r = .10 + .10 * n2 * n1;
        const wall = smooth(.80, .82, b);
        const ang = Math.atan2(y, x), rib = smooth(.35, .75, Math.cos(ang * 13 + z * 26 * (x < 0 ? -1 : 1)));
        if (wall > 0) {
          const muscle = smooth(.80, .82, b) * (1 - smooth(.875, .895, b));
          r = mix(r, .15 + .10 * n2, wall); r = mix(r, mix(.36 + .06 * n2, .17, rib), muscle);
          r = mix(r, .46, smooth(.965, .98, b)); r *= 1 - smooth(.995, 1.012, b);
        }
        const inside = 1 - smooth(.785, .805, b);
        // spine and back muscles
        const disc = smooth(.80, .95, Math.cos(z * 6.283 / .27) * .5 + .5);
        const vb = occ(ell(x, y + .345, 0, .155, .115, 9)); put(vb, mix(.30 + .05 * n2, .42, disc));
        put(occ(Math.hypot(x, y + .505) - .062), .10); put(occ(Math.hypot(x, y + .505) - .030), .34);
        put(occ(ell(x - .165, y + .515, 0, .125, .088, 9)), .36 + .07 * n2); put(occ(ell(x + .165, y + .515, 0, .125, .088, 9)), .36 + .07 * n2);
        const sl = sdLiver(x, y, z);
        if (inside > 0 && b < .82) {
          // lungs above the liver and the left dome
          const lungL = occ(ell(x - .46, y + .04, z - .86, .43, .52, .46) + .0), lungR = x < .05 ? occ(ell(x + .43, y + .03, z - .10, .46, .54, .70)) * smooth(.018, .035, sl) * smooth(.12, .30, z) : 0;
          put(Math.max(lungL, lungR) * inside, .02 + .025 * n2);
          // bowel, lower and in front
          const gut = smooth(.0, -.22, z) * smooth(.52, .60, noise3(x * 6.5 + 9, y * 6.5, z * 5)); put(gut * inside * (y > -.1 ? 1 : .2), .26 + .10 * n2);
          // stomach with an air level
          const st = ell(x - .43, y - .15, z - .12, .27, .26, .36);
          put(occ(st) * inside, .40); if (st < -.035) put(occ(st + .035), y > .22 ? .02 : .20 + .08 * n1);
          // spleen, striped the way it is in the first seconds of contrast
          const sp = smax(ell(x - .67, y + .25, z - .14, .175, .27, .36), -(st - .02), .04), so = occ(sp) * inside;
          put(so, .20); a = Math.max(a, so * (.52 + .30 * Math.sin(16 * x + 9 * n1 + 13 * y + 8 * z)));
          // kidneys: bright rim, darker centre
          for (const sx of [-1, 1]) {
            const kd = ell(x - sx * .37, y + .31, z + (sx < 0 ? .52 : .40), .125, .145, .27), ko = occ(kd) * inside;
            if (ko > 0) { put(ko, .22); a = Math.max(a, ko * mix(.30, .95, smooth(-.055, -.03, kd))); if (kd < -.075) { put(occ(kd + .075), .06); a *= 1 - occ(kd + .075); } }
          }
        }
        // the great vessels
        const ao = occ(Math.hypot(x - .075, y + .178) - .056), ivc = occ(ell(x + .125, y + .165, 0, .068, .050, 9));
        put(Math.max(ao, ivc), .10); a = Math.max(a * (1 - ivc), ao); v = Math.max(v, ivc);
        // the liver replaces whatever is under it
        const lo = occ(sl) * (1 - ivc * .9);
        if (lo > 0) { r *= 1 - lo; a *= 1 - lo; g = lo * (.93 + .12 * (n1 - .5) + .08 * (n2 - .5)); }
        data[o] = clamp(r) * 255; data[o + 1] = clamp(g) * 255; data[o + 2] = v * 255; data[o + 3] = clamp(a) * 255;
      }
    }
    if (performance.now() - last > 24) { tick(k / d); await new Promise(requestAnimationFrame); last = performance.now(); }
  }
  // draw the vessels into the volume, segment by segment
  const cell = [2 * ex / w, 2 * ey / h, 2 * ez / d], half = [ex, ey, ez], dim = [w, h, d];
  for (const { pts } of lines) for (let q = 1; q < pts.length; q++) {
    const A = pts[q - 1], B = pts[q], rad = Math.max(A[3], .006), lo = [], hi = [];
    for (let c = 0; c < 3; c++) {
      lo[c] = clamp(Math.floor((Math.min(A[c], B[c]) - rad * 2 + half[c]) / cell[c]), 0, dim[c] - 1);
      hi[c] = clamp(Math.ceil((Math.max(A[c], B[c]) + rad * 2 + half[c]) / cell[c]), 0, dim[c] - 1);
    }
    const ab = V.sub(B, A), L = V.dot(ab, ab);
    for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) {
      const p = [(i + .5) * cell[0] - ex, (j + .5) * cell[1] - ey, (k + .5) * cell[2] - ez], ap = V.sub(p, A);
      const t = clamp(V.dot(ap, ab) / L), m = occ(V.len(V.mad(ap, ab, -t)) - rad) * Math.min(1, .35 + rad * 40), o = (k * w * h + j * w + i) * 4;
      if (m * 255 > data[o + 2]) { data[o + 2] = m * 255; data[o] *= 1 - m; }
    }
  }
  VOL.data = data;
}

/* ============================================================
   3. Mesh builders
   ============================================================ */
/* Surface nets: turns the liver's distance function into a smooth mesh. */
function liverMesh() {
  const n = [74, 66, 66], lo = [-.95, -.62, -.72], hi = [.72, .62, .72], st = lo.map((l, c) => (hi[c] - l) / (n[c] - 1));
  const id = (i, j, k) => (k * n[1] + j) * n[0] + i, f = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) f[id(i, j, k)] = sdLiver(lo[0] + i * st[0], lo[1] + j * st[1], lo[2] + k * st[2]);
  const vert = [], idx = [], map = new Int32Array(f.length).fill(-1);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, s = [0, 0, 0]; const v = [];
    for (let q = 0; q < 8; q++) v[q] = f[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2 & 1))];
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b) && (v[q] < 0) !== (v[q | b] < 0)) {
      const t = v[q] / (v[q] - v[q | b]); c++;
      s[0] += (q & 1) + (b === 1 ? t : 0); s[1] += (q >> 1 & 1) + (b === 2 ? t : 0); s[2] += (q >> 2 & 1) + (b === 4 ? t : 0);
    }
    if (!c) continue;
    let p = [lo[0] + (i + s[0] / c) * st[0], lo[1] + (j + s[1] / c) * st[1], lo[2] + (k + s[2] / c) * st[2]];
    const g = gradLiver(p); p = V.mad(p, g, -sdLiver(...p));
    map[id(i, j, k)] = vert.length / 8; vert.push(...p, ...g, 0, 0);
  }
  const D = [1, n[0], n[0] * n[1]];
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const o = id(i, j, k);
    for (let ax = 0; ax < 3; ax++) if ((f[o] < 0) !== (f[o + D[ax]] < 0)) {
      const u = D[(ax + 1) % 3], w = D[(ax + 2) % 3], q = [map[o], map[o - u], map[o - u - w], map[o - w]];
      if (Math.min(...q) < 0) continue;
      const at = a => vert.slice(a * 8, a * 8 + 3), nrm = vert.slice(q[0] * 8 + 3, q[0] * 8 + 6), face = V.cross(V.sub(at(q[1]), at(q[0])), V.sub(at(q[2]), at(q[0])));
      if (V.dot(face, nrm) > 0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);   // always wound outwards
    }
  }
  return { vert, idx };
}
/* A surface given by f(u, v) -> [x, y, z], with normals from its slope. */
function surface(f, nu, nv, flip = 1) {
  const vert = [], idx = [], e = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = f(u, v);
    const n = V.norm(V.cross(V.sub(f(u + e, v), f(u - e, v)), V.sub(f(u, v + e), f(u, v - e))));
    vert.push(...p, ...V.mul(n, flip), u, v);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  return { vert, idx };
}
function roundedBox(c, h, r, seg = 10) {
  const vert = [], idx = [];
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
    const base = vert.length / 8, u = (ax + 1) % 3, w = (ax + 2) % 3;
    for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++) {
      const p = [0, 0, 0], q = [], edge = t => { const x = t * 2 - 1; return Math.sign(x) * (1 - Math.pow(1 - Math.abs(x), 2.4)); };
      p[ax] = s * h[ax]; p[u] = edge(i / seg) * h[u]; p[w] = edge(j / seg) * h[w];
      for (let k = 0; k < 3; k++) q[k] = clamp(p[k], -(h[k] - r), h[k] - r);
      const nn = V.norm(V.sub(p, q)); vert.push(...V.add(c, V.mad(q, nn, r)), ...nn, i / seg, j / seg);
    }
    for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  return { vert, idx };
}
/* Tubes along the vessel lines. Extra values: distance from the root (for the contrast pulse) and the tree. */
function tubes(lines, sides = 7) {
  const vert = [], idx = [];
  for (const { pts, kind } of lines) {
    let u = null; const base = vert.length / 8;
    pts.forEach((P, i) => {
      const d = V.norm(V.sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
      u = u ? V.norm(V.mad(u, d, -V.dot(u, d))) : V.norm(V.cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
      const w = V.cross(d, u);
      for (let k = 0; k <= sides; k++) { const a = k / sides * 6.28319, n = V.add(V.mul(u, Math.cos(a)), V.mul(w, Math.sin(a))); vert.push(...V.mad(P, n, P[3]), ...n, P[4], kind); }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) { const a = base + i * (sides + 1) + k, b = a + sides + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  return { vert, idx };
}
const merge = (...ms) => { const vert = [], idx = []; for (const m of ms) { const b = vert.length / 8; for (const x of m.vert) vert.push(x); for (const x of m.idx) idx.push(x + b); } return { vert, idx }; };

/* ============================================================
   4. WebGL2 plumbing: programs, meshes, render targets
   ============================================================ */
const canvas = document.getElementById('stage');
let gl = null, HDR = true, maxSamples = 0;
const GLSL_HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
float sat(float x){return clamp(x,0.,1.);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
const vec3 SILVER=vec3(.90,.965,1.0), AMBER=vec3(1.0,.285,.022), LAMP=vec3(1.0,.40,.085);
`;
class Program {
  constructor(name, vs, fs) {
    this.name = name; this.u = {}; this.p = gl.createProgram(); this.sh = [];
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, GLSL_HEAD + src); gl.compileShader(s); gl.attachShader(this.p, s); this.sh.push(s);
    }
    gl.linkProgram(this.p);
  }
  finish() {
    if (!gl.getProgramParameter(this.p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error('Shader "' + this.name + '": ' + (this.sh.map(s => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(this.p)));
    const n = gl.getProgramParameter(this.p, gl.ACTIVE_UNIFORMS); let unit = 0;
    gl.useProgram(this.p);
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(this.p, i), key = a.name.replace('[0]', ''), loc = gl.getUniformLocation(this.p, a.name), it = { loc, type: a.type, unit: -1 };
      if (a.type === gl.SAMPLER_2D || a.type === gl.SAMPLER_3D) { it.unit = unit++; gl.uniform1i(loc, it.unit); }
      this.u[key] = it;
    }
    this.sh.forEach(s => gl.deleteShader(s)); return this;
  }
  use(vals) { gl.useProgram(this.p); return this.set(vals); }
  set(vals) {
    for (const k in vals) {
      const it = this.u[k], v = vals[k]; if (!it) continue;
      switch (it.type) {
        case gl.FLOAT: gl.uniform1f(it.loc, v); break;
        case gl.INT: gl.uniform1i(it.loc, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(it.loc, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(it.loc, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(it.loc, v); break;      // also arrays of vec4
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(it.loc, false, v); break;
        case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + it.unit); gl.bindTexture(gl.TEXTURE_2D, v); break;
        case gl.SAMPLER_3D: gl.activeTexture(gl.TEXTURE0 + it.unit); gl.bindTexture(gl.TEXTURE_3D, v); break;
      }
    }
    return this;
  }
}
class Mesh {              // position 3, normal 3, extra 2; plus an optional per-instance buffer of vec4s
  constructor({ vert, idx }, instVec4 = 0) {
    this.vao = gl.createVertexArray(); this.n = idx.length; gl.bindVertexArray(this.vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vert), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 32, o); });
    if (instVec4) {
      this.inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
      for (let i = 0; i < instVec4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, instVec4 * 16, i * 16); gl.vertexAttribDivisor(3 + i, 1); }
    }
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }
  draw() { gl.bindVertexArray(this.vao); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_INT, 0); }
  drawMany(data, count) {
    if (!count) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(this.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.n, gl.UNSIGNED_INT, 0, count);
  }
}
let emptyVAO = null;
const fullscreen = () => { gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); };
const FS_VERT = `out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}`;

function makeTarget(w, h, hdr = HDR) {
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, hdr ? gl.RGBA16F : gl.RGBA8, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { w, h, tex, fb, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); } };
}
function makeSceneTarget(w, h, samples) {      // multisampled colour and depth, resolved into a texture
  const out = makeTarget(w, h), fb = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, HDR ? gl.RGBA16F : gl.RGBA8, w, h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
  gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
  return {
    w, h, tex: out.tex,
    begin() { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); },
    end() {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, out.fb);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    },
    free() { out.free(); gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); }
  };
}

/* ============================================================
   5. Film: transitions, bloom, vignette, grain
   ============================================================ */
const FILM = {
  // Transition 1, "slices": the picture is cut into scan slices that slide out one after another.
  slices: [FS_VERT, `in vec2 uv;out vec4 o;uniform sampler2D uA,uB;uniform float uT,uAsp;
   void main(){float n=floor(14.*max(uAsp,.7)/1.78);float x=uv.x*n,id=floor(x),f=fract(x);
    float d=mix(id/n,h21(vec2(id,3.)),.35);float k=smoothstep(0.,1.,sat((uT-d*.55)/.45));k=k*k;
    vec2 q=uv;q.y=(q.y-.5)*(1.+k*.35)+.5+k*1.25;q.x+=(f-.5)/n*k*.4;
    vec3 b=texture(uB,uv).rgb*smoothstep(.15,.9,uT);
    float in_=step(q.y,1.)*step(0.,q.y);
    float edge=(smoothstep(.08,.0,f)+smoothstep(.92,1.,f))*smoothstep(0.,.12,k)*(1.-k);
    float lip=smoothstep(.012,.0,abs(q.y-1.))*smoothstep(.02,.1,k);
    vec3 a=texture(uA,q).rgb*(1.-.75*k);
    o=vec4(mix(b,a,in_)+SILVER*(edge*.10*in_+lip*.5),1);}`],
  // 2, "embers": the picture burns through from many small holes.
  embers: [FS_VERT, `in vec2 uv;out vec4 o;uniform sampler2D uA,uB;uniform float uT,uAsp;
   void main(){vec2 p=uv*vec2(uAsp,1.);float n=vnoise(vec3(p*3.2,1.))*.52+vnoise(vec3(p*8.,4.))*.28+vnoise(vec3(p*21.,7.))*.20;n=sat((n-.22)*1.75)*.8+.2*(1.-uv.y);float k=uT*1.25-.12;
    float gone=smoothstep(n-.004,n+.012,k);float e=smoothstep(.13,.0,n-k)*(1.-gone);vec3 a=texture(uA,uv+vec2(0.,e*.012)).rgb*(1.-.85*smoothstep(.22,.0,n-k));vec3 b=texture(uB,uv).rgb*smoothstep(.0,.8,uT);
    float sp=step(.994,h21(floor((p+vec2(0.,-uT*.5))*190.)))*smoothstep(.25,.0,abs(n-k-.02));o=vec4(mix(a,b,gone)+AMBER*(pow(e,3.)*1.3+pow(e,12.)*3.6+sp*1.6),1);}`],
  // 3, "lid": a heavy lid drops shut, then lifts on the next room.
  lid: [FS_VERT, `in vec2 uv;out vec4 o;uniform sampler2D uA,uB;uniform float uT,uAsp;
   void main(){float shut=smoothstep(0.,.44,uT);shut*=shut;float lift=smoothstep(.56,1.,uT);float y;vec3 c;float lipA=1.-shut*1.02;
    if(uT<.5){y=uv.y;float in_=step(y,lipA);vec2 q=vec2(uv.x,uv.y);c=texture(uA,q).rgb*(1.-.8*shut*smoothstep(lipA-.6,lipA,y));float d=y-lipA;float pl=exp(-max(d,0.)*3.);vec3 lid=SILVER*(.010+.020*pl*(.6+.4*vnoise(vec3(uv.x*uAsp*60.,uv.y*3.,1.))));
     lid+=SILVER*.55*smoothstep(.006,.0,abs(d-.003));lid+=SILVER*.05*smoothstep(.002,.0,abs(d-.045));c=mix(lid,c,in_);}
    else{float lp=lift*lift*1.04;float d=uv.y-lp;c=texture(uB,uv).rgb*mix(.35,1.,lift);float pl=exp(-max(d,0.)*3.);vec3 lid=SILVER*(.010+.020*pl*(.6+.4*vnoise(vec3(uv.x*uAsp*60.,uv.y*3.,1.))));lid+=SILVER*(.55+.8*(1.-lift))*smoothstep(.006,.0,abs(d-.003));lid+=SILVER*.05*smoothstep(.002,.0,abs(d-.045));c=mix(c,lid,step(0.,d));}
    o=vec4(c,1);}`],
  // 4, "iris": the ring of the scanner opens on the next scene.
  iris: [FS_VERT, `in vec2 uv;out vec4 o;uniform sampler2D uA,uB;uniform float uT,uAsp;
   void main(){vec2 p=(uv-.5)*vec2(uAsp,1.);float r=length(p),a=atan(p.y,p.x);float k=uT*uT*(3.-2.*uT);float R=k*k*1.35*max(uAsp,1.)*.75;float bl=R*(1.+.05*cos(a*9.+k*5.)*(1.-k));float in_=smoothstep(bl+.003,bl-.003,r);
    float z=1.+.35*k;vec3 A=texture(uA,(uv-.5)/z+.5).rgb*(1.-.7*k);vec3 B=texture(uB,(uv-.5)*(1.25-.25*k)+.5).rgb*smoothstep(0.,.7,uT);
    vec3 c=mix(A,B,in_);float g=0.;for(int i=0;i<3;i++){float Ri=bl+.055*float(i)*(.4+k);g+=smoothstep(.005,.0,abs(r-Ri))*(1.-.33*float(i));}c+=SILVER*(g*1.6+exp(-abs(r-bl)*26.)*.20)*step(.001,uT)*(1.-smoothstep(.85,1.,uT));o=vec4(c,1);}`],
  // 5, "crack": the stone splits into shards and falls away.
  crack: [FS_VERT, `in vec2 uv;out vec4 o;uniform sampler2D uA,uB;uniform float uT,uAsp;
   vec2 hh(vec2 p){return vec2(h21(p),h21(p+17.3));}
   void main(){vec2 p=uv*vec2(uAsp,1.)*4.2;vec2 g=floor(p),f=fract(p);float d1=9.,d2=9.;vec2 id=vec2(0),ce=vec2(0);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 q=vec2(i,j),c=q+hh(g+q)*.9+.05-f;float d=dot(c,c);if(d<d1){d2=d1;d1=d;id=g+q;ce=(p+c)/4.2;}else if(d<d2)d2=d;}
    float e=sqrt(d2)-sqrt(d1);vec2 cu=ce/vec2(uAsp,1.);float dl=length((cu-.5)*vec2(uAsp,1.))*.55+h21(id)*.25;float split=smoothstep(dl*.5,dl*.5+.12,uT);float k=smoothstep(0.,1.,sat((uT-.20-dl*.55)/.42));k*=k;
    float sz=1.+k*2.2;vec2 q=cu+(uv-cu)*sz+vec2((h21(id+3.)-.5)*.25*k,k*1.1);float th=.035*split+k*.9;float vis=step(th,e)*step(k,.97);
    vec3 a=texture(uA,uv+(uv-cu)*k*.4+vec2(0.,k*.25)).rgb*(1.-k*.8);vec3 b=texture(uB,uv).rgb*smoothstep(.2,.95,uT);float rim=smoothstep(th+.05,th,e)*split*vis;o=vec4(mix(b,a,vis)+SILVER*rim*.20*(1.-k),1);}`],
  // 6, "light": a wipe of white light, the first of the morning.
  light: [FS_VERT, `in vec2 uv;out vec4 o;uniform sampler2D uA,uB;uniform float uT,uAsp;
   void main(){float x=1.-uv.x+(uv.y-.5)*.28;float k=uT*1.9-.45;float d=x-k;float n=vnoise(vec3(uv*vec2(uAsp,1.)*2.6,uT*2.))-.5;d+=n*.10;float m=smoothstep(.05,-.05,d);vec3 a=texture(uA,uv).rgb,b=texture(uB,uv).rgb;
    float gl=exp(-abs(d)*5.2),co=exp(-abs(d)*26.);vec3 w=mix(vec3(1.,.80,.58),SILVER,.35);o=vec4(mix(a,b,m)+w*(gl*.46+co*2.8)*sin(3.1416*sat(uT)),1);}`],
  down: [FS_VERT, `in vec2 uv;out vec4 o;uniform sampler2D uS;uniform vec2 uPx;uniform float uFirst;
   vec3 s(float x,float y){vec3 c=texture(uS,uv+vec2(x,y)*uPx).rgb;if(uFirst>.5){c=min(c,vec3(24.));c/=1.+.18*max(c.r,max(c.g,c.b));}return c;}
   void main(){vec3 c=s(0.,0.)*.125;c+=(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125;
    c+=(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.03125;c+=(s(0.,-2.)+s(0.,2.)+s(-2.,0.)+s(2.,0.))*.0625;o=vec4(c,1);}`],
  up: [FS_VERT, `in vec2 uv;out vec4 o;uniform sampler2D uS;uniform vec2 uPx;uniform float uK;
   vec3 s(float x,float y){return texture(uS,uv+vec2(x,y)*uPx).rgb;}
   void main(){vec3 c=s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.);o=vec4(c/16.*uK,1);}`],
  final: [FS_VERT, `in vec2 uv;out vec4 o;uniform sampler2D uS,uBloom;uniform vec2 uRes;uniform float uTime,uFade,uShade,uPort,uGrain;
   vec3 film(vec3 x){x*=.82;return (x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);}
   void main(){vec2 c=uv-.5;float r2=dot(c,c);
    vec2 ca=c*r2*.0075;vec3 col=vec3(texture(uS,uv+ca).r,texture(uS,uv).g,texture(uS,uv-ca).b);
    vec3 b=texture(uBloom,uv).rgb;col=mix(col,b,.09)+b*.055;
    // a soft dark corner behind the words
    float land=smoothstep(.86,.0,length((uv-vec2(.0,.10))*vec2(1.15,1.25)));float port=smoothstep(.52,.12,uv.y);
    col*=1.-min(uShade*.80,.94)*mix(land,port,uPort);
    float asp=uRes.x/uRes.y;vec2 v=c*vec2(mix(1.,asp,.35),1.);col*=mix(1.,.16,smoothstep(.22,1.02,length(v)*1.28));
    col=clamp(film(col*uFade),0.,1.);col=pow(col,vec3(1./2.2));
    float l=dot(col,vec3(.3,.6,.1));vec2 px=floor(gl_FragCoord.xy);float t=floor(uTime*24.);
    float g=h21(px+t*17.13)+h21(px*1.31+t*7.7+91.)-1.;float g2=h21(floor(px*.5)+t*5.1)-.5;
    col+=(g*.7+g2*.6)*uGrain*(.45+.55*sqrt(l))*(1.-.55*l)*uFade;
    o=vec4(col,1);}`]
};

/* ============================================================
   6. Shared kit for the scenes: boxes, lights, text, terrain helpers
   ============================================================ */
const KIT_SHADERS = {
  // instanced boxes. iA: centre + tilt, iB: half size + random, iC: glow, amber, ghost (outline only), kind
  box: [`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aE;layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;layout(location=5)in vec4 iC;
   uniform mat4 uVP;uniform float uMirror;out vec3 W,N,L,M;flat out vec3 H;flat out vec4 K;flat out float R;out float X;
   void main(){float c=cos(iA.w),s=sin(iA.w);mat3 T=mat3(1,0,0,0,c,s,0,-s,c);L=aP*iB.xyz;W=iA.xyz+T*L;N=T*aN;M=aN;H=iB.xyz;R=iB.w;K=iC;X=aE.x;
    vec3 w=W;if(uMirror>.5)w.y=-w.y;gl_Position=uVP*vec4(w,1);}`,
  `in vec3 W,N,L,M;flat in vec3 H;flat in vec4 K;flat in float R;in float X;out vec4 o;uniform vec3 uCam;uniform vec4 uQ,uQ2;uniform float uTime,uMirror,uFade;uniform int uMode;
   float edge(){vec3 d=H-abs(L),m=abs(M);return m.x>.5?min(d.y,d.z):m.y>.5?min(d.x,d.z):min(d.x,d.y);}
   float line(float w){float e=edge(),f=fwidth(e);return smoothstep(w+f*1.2,w*.4,e);}
   vec3 archive(vec3 n){                                   // strip lights that switch on one after another down the aisle
    vec3 c=vec3(0);float k0=floor((-W.z-1.2)/2.4+.5);
    for(float j=-1.;j<2.;j++){float k=k0+j;if(k<-1.)continue;float on=smoothstep(0.,.18,uQ.x-k*.16-.25*h21(vec2(k,2.)));float fl=on<.98?step(.35,h21(vec2(k,floor(uTime*18.)))):1.;
     vec3 l=vec3(0.,2.95,-1.2-2.4*k)-W;float d2=dot(l,l);c+=vec3(1.)*max(dot(n,l/sqrt(d2)),0.)*on*fl/(.55+d2*.55);}
    float base=.035,sp=.0;
    if(K.w>.5&&K.w<1.5){base=mix(.12,.40,R*R);float face=step(.5,abs(M.x));float ly=L.y/H.y,lz=L.z/H.z;
     float lab=face*step(abs(ly-.45),.22)*step(abs(lz),.62);base=mix(base,.62,lab);base*=1.-lab*.5*step(.5,fract(ly*14.))*step(abs(lz),.42);base*=mix(.45,1.,smoothstep(0.,.012,edge()));}
    else base=.05+.05*smoothstep(.01,.0,edge());
    vec3 r=SILVER*c*base*1.9;
    if(K.w>2.5){float ly=L.y/H.y,lx=L.x/H.x;float pg=step(.5,M.z);float ln=pg*step(abs(lx),.72)*step(ly,.42)*step(-.78,ly)*step(.5,fract(ly*9.+.2))*step(lx,.72-1.1*h21(vec2(floor(ly*9.+.2),R*50.)));float hd=pg*step(abs(lx+.18),.54)*step(abs(ly-.66),.055);
     r=SILVER*(.20+.5*c)*mix(.62,.10,max(ln*.75,hd))*(.5+.5*max(n.z,0.));}
    return K.w>2.5?r:r*mix(1.,.38,uQ.y);}
   vec3 stone(vec3 n){
    vec3 q=W*vec3(1.,1.,1.);float g=vnoise(q*1.7+R*9.)*.55+vnoise(q*6.)*.3+vnoise(q*23.)*.15;float joint=smoothstep(.0,.012+fwidth(W.y),abs(fract(W.y/1.15+.03)-.5)*1.15-.0)*1.;
    float e=smoothstep(0.,.05,edge());float base=.16*(.55+.9*g);if(K.w<.5){float s=abs(fract(W.y/1.15)-.5)*1.15;base*=mix(.55,1.,smoothstep(.0,.018+fwidth(W.y),.575-s));}
    if(K.w>.5&&K.w<1.5)base*=1.15;
    float gz=W.z>-6.?0.:uQ2.y;vec2 sp=vec2(W.x-.2,W.y-4.4);vec3 c=SILVER*(max(dot(n,normalize(vec3(-.35,.8,.55))),0.)*.050+max(n.z,0.)*(.018+.105*exp(-dot(sp,sp)*.085))+.005);
    // light falling through an open first gate
    vec3 a=vec3(0,1.5,.2+uQ2.x)-W;float da=dot(a,a);c+=SILVER*uQ.x*max(dot(n,normalize(a)),0.)/(da*.26+.55)*.42;
    // amber leaking round the shut second gate
    vec3 b=vec3(0,clamp(W.y,.1,3.3),uQ2.y+.35)-W;float db=dot(b,b);c+=AMBER*uQ.y*max(dot(n,normalize(b)),0.)/(db*1.6+.10)*.30;
    vec3 b2=vec3(clamp(W.x,-1.1,1.1),.03,uQ2.y+.30)-W;c+=AMBER*uQ.y*.10/(dot(b2,b2)*2.+.12)*max(n.y,.25);
    // the small side door
    vec3 s=vec3(3.,1.05,uQ2.y+.35)-W;float ds=dot(s,s);c+=SILVER*uQ.z*max(dot(n,normalize(s)),0.)/(ds*.55+.18)*.75;
    float d=length(W-uCam);return c*base*5.2*mix(.7,1.,e)*exp(-d*d*.0016);}
   vec3 night(vec3 n){vec3 V=normalize(uCam-W);float m=max(dot(n,normalize(vec3(-.45,.75,-.35))),0.),f=pow(1.-max(dot(n,V),0.),3.);
    float g=vnoise(vec3(W.x*4.,W.y*9.,W.z*22.+R*30.));float d=length(W-uCam);return SILVER*(m*.46*(.55+.6*g)+f*.20+.018)*exp(-d*d*.0011);}
   void main(){vec3 n=normalize(N);vec3 c;float a=1.;
    if(K.z>.5){float l=line(.004+.0006*length(W-uCam));if(l<.02)discard;c=mix(SILVER*.55,AMBER*.95,K.y)*l*K.x;o=vec4(c*uFade,l*K.x*uFade);return;}
    if(uMode==1)c=archive(n);else if(uMode==2)c=stone(n);else if(uMode==3)c=night(n);
    else if(uMode==4){float l=line(.006);vec3 V=normalize(uCam-W);float f=pow(1.-abs(dot(n,V)),2.);float am=K.y;if(am>.25&&am<.75)am=step(L.x,0.);
     c=mix(SILVER*(.020+.050*f+l*.10),AMBER*(.62+.30*f+l*.6),am);c*=exp(-pow(length(W-uCam),2.)*.0012);}
    else if(uMode==5){float roof=X;vec3 V=normalize(uCam-W);float m=max(dot(n,normalize(vec3(-.5,.7,.3))),0.);c=SILVER*(.010+.055*m*(roof>.5?1.4:1.))*mix(1.,.5+.5*step(.5,fract(L.y*90.)),roof*.6);
     if(roof<.5&&M.z>.5){vec2 q=L.xy/H.xy;float wn=step(abs(abs(q.x)-.42),.20)*step(abs(q.y+.05),.42);float bar=step(.03,abs(abs(q.x)-.42))*step(.05,abs(q.y+.05));c=mix(c,LAMP*(1.7*K.x)+SILVER*.012,wn*bar);}
     c+=LAMP*K.x*.05*max(n.z,0.);c*=exp(-pow(length(W-uCam),2.)*.0011);}
    else{float l=line(.005);c=mix(SILVER,AMBER,K.y)*(K.x*(.10+l*.9))+SILVER*.008;}
    if(K.w>1.5&&K.w<2.5&&uMode==1){float k=floor((-W.z-1.2)/2.4+.5);float on=smoothstep(0.,.18,uQ.x-k*.16-.25*h21(vec2(k,2.)));c=SILVER*3.2*on;}
    o=vec4(c*mix(1.,.45,uMirror)*uFade,1.);}`],
  // camera-facing light. iA: position + size, iB: amber, strength, core
  glow: [`layout(location=0)in vec3 aP;layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;uniform mat4 uVP;uniform vec3 uX,uY;out vec2 q;flat out vec4 B;
   void main(){q=aP.xy;B=iB;gl_Position=uVP*vec4(iA.xyz+(uX*aP.x+uY*aP.y)*iA.w,1);}`,
   `in vec2 q;flat in vec4 B;out vec4 o;void main(){float r=length(q);if(r>1.)discard;float h=pow(1.-r,3.2)*.42,c=smoothstep(B.z,B.z*.3,r);o=vec4(mix(SILVER,mix(LAMP,AMBER,.45),B.x)*(h+c*1.8)*B.y,0);}`],
  // words drawn on a surface: mask in the red channel
  text: [`uniform mat4 uVP;uniform vec3 uP,uX,uY;out vec2 v;out vec3 W;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);v=vec2(q.x,1.-q.y);W=uP+uX*(q.x*2.-1.)+uY*(q.y*2.-1.);gl_Position=uVP*vec4(W,1);}`,
   `in vec2 v;in vec3 W;out vec4 o;uniform sampler2D uS;uniform float uK,uEng,uAmb;uniform vec2 uPx;
    void main(){float m=texture(uS,v).r;if(uEng>.5){float hi=texture(uS,v-uPx*1.6).r,lo=texture(uS,v+uPx*1.6).r;float a=max(m,max(hi,lo));vec3 c=SILVER*(.16*max(lo-m,0.)*2.+.012*m)+SILVER*m*.05*uK+mix(SILVER,AMBER,uAmb)*m*uK*.42;o=vec4(c*a,a*.92);}
     else o=vec4(mix(SILVER,AMBER,uAmb)*m*uK,m*uK);}`],
  lines: [`layout(location=0)in vec4 aP;uniform mat4 uVP;out float T;out float D;void main(){T=aP.w;gl_Position=uVP*vec4(aP.xyz,1);D=gl_Position.w;}`,
   `in float T,D;out vec4 o;uniform float uTime,uK,uAmb;void main(){float id=floor(T),f=T-id;float p=pow(.5+.5*cos(6.2832*(f*.8-uTime*.35+h21(vec2(id,1.)))),18.);o=vec4(mix(SILVER,AMBER,uAmb)*(.028+.30*p)*uK*exp(-D*D*.004),0);}`],
  // slow banks of mist, stacked as flat sheets
  mist: [`layout(location=0)in vec3 aP;uniform mat4 uVP;uniform vec4 uAt;uniform vec2 uSz;out vec3 P;void main(){P=vec3(uAt.x+aP.x*uSz.x,uAt.y,uAt.z-aP.y*uSz.y);gl_Position=uVP*vec4(P,1);}`,
   `in vec3 P;out vec4 o;uniform vec3 uCam,uTint;uniform vec4 uAt;uniform float uTime,uK,uSc;void main(){vec3 q=vec3(P.xz*uSc,uAt.w+uTime*.03);q.x+=uTime*.02;float n=vnoise(q)*.5+vnoise(q*2.1+3.)*.3+vnoise(q*4.7)*.2;
    float d=length(P-uCam);float a=smoothstep(.34,.72,n)*uK*smoothstep(.6,3.5,d)*exp(-d*d*.0012);o=vec4(uTint*a,a*.75);}`]
};
const Kit = {
  upload() {
    const cube = { vert: [], idx: [] };
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const b = cube.vert.length / 8; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = s; n[a] = s; p[(a + 1) % 3] = i; p[(a + 2) % 3] = j; cube.vert.push(...p, ...n, 0, 0); } cube.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    this.cube = new Mesh(cube, 3); this.quad = new Mesh({ vert: [-1, -1, 0, 0, 0, 1, 0, 0, 1, -1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, -1, 1, 0, 0, 0, 1, 0, 0], idx: [0, 1, 2, 0, 2, 3] }, 2);
  },
  /* instance list -> Float32Array: [x,y,z,tilt, hx,hy,hz,rand, glow,amber,ghost,kind] */
  pack: list => { const o = new Float32Array(list.length * list[0].length); list.forEach((a, i) => o.set(a, i * a.length)); return o; },
  boxes(P, cam, list, mode, u = {}) { const d = list instanceof Float32Array ? list : list.length ? this.pack(list) : null; if (!d) return; P.box.use({ uVP: cam.vp, uCam: cam.eye, uMode: mode, uMirror: 0, uFade: 1, uQ: [0, 0, 0, 0], uQ2: [0, 0, 0, 0], ...u }); this.cube.drawMany(d, d.length / 12); },
  glows(P, cam, list) { if (!list.length) return; const d = list instanceof Float32Array ? list : this.pack(list); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); P.glow.use({ uVP: cam.vp, uX: cam.right, uY: cam.up }); this.quad.drawMany(d, d.length / 8); gl.depthMask(true); gl.disable(gl.BLEND); },
  words(P, cam, tx, at, x, y, k, eng = 0, amb = 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); P.text.use({ uVP: cam.vp, uP: at, uX: x, uY: y, uS: tx.tex, uPx: [1 / tx.w, 1 / tx.h], uK: k, uEng: eng, uAmb: amb }); gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.disable(gl.BLEND); },
  mark(P, cam, at, size, k, shape = 0) { if (k < .01) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); P.marker.use({ uVP: cam.vp, uP: at, uX: cam.right, uY: cam.up, uSz: size, uK: k, uShape: shape }); gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); },
  back(P, cam, glow, t) { gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); P.backdrop.use({ uGlow: glow, uAsp: cam.asp, uTime: t }); fullscreen(); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); },
  dust(P, cam, t, k, box = [7, 5, 9]) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); P.dust.use({ uVP: cam.vp, uCam: cam.eye, uBox: box, uTime: t, uFocus: V.len(V.sub(cam.target, cam.eye)), uH: cam.h, uK: k }); gl.bindVertexArray(Scene1.g.dust); gl.drawArrays(gl.POINTS, 0, 700); gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND); },
  mist(P, cam, at, size, k, t, tint = [.5, .54, .56], sc = .22) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); P.mist.use({ uVP: cam.vp, uCam: cam.eye, uAt: at, uSz: size, uK: k, uTime: t, uTint: tint, uSc: sc }); this.quad.drawMany(new Float32Array(8), 1); gl.depthMask(true); gl.disable(gl.BLEND); },
  textTexture(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x, w, h);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { tex, w, h };
  },
  /* a landscape from a height function. f(x,z) -> [height, extra1, extra2] */
  terrain(f, x0, x1, z0, z1, nx, nz, warp = (u => u)) {
    const vert = [], idx = [], P3 = [], at = (i, j) => [mix(x0, x1, i / nx), mix(z0, z1, warp(j / nz))];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const [x, z] = at(i, j), h = f(x, z); P3.push([x, h[0], z, h[1] || 0, h[2] || 0]); }
    const g = (i, j) => P3[clamp(j, 0, nz) * (nx + 1) + clamp(i, 0, nx)];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const p = g(i, j), a = g(i - 1, j), b = g(i + 1, j), c = g(i, j - 1), d = g(i, j + 1); let n = V.norm(V.cross(V.sub(d, c), V.sub(b, a))); if (n[1] < 0) n = V.mul(n, -1); vert.push(p[0], p[1], p[2], ...n, p[3], p[4]); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    return { vert, idx };
  }
};
const fbm = (x, y, z, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); x = x * 2.03 + 7; y = y * 2.03 + 3; z = z * 2.03 + 11; a *= .5; } return s; };
const ridged = (x, z, o = 5) => { let a = .5, s = 0, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise3(x, 4.7 + i, z) * 2 - 1); n = n * n * w; w = clamp(n * 1.8); s += a * n; x = x * 2.07 + 5; z = z * 2.07 + 9; a *= .5; } return s; };
const pause = () => new Promise(requestAnimationFrame);

/* ============================================================
   6. Scene 1: The scan
      A scanner room, a flight down the bore, and the exam laid out in the dark beyond it.
      Amber is used for one thing only: the lesion.
   ============================================================ */
const C = [0, 0, -14], S = 2;                                  // where the anatomy floats, and its size
const world = p => [C[0] + p[0] * S, C[1] + p[1] * S, C[2] + p[2] * S];
const LES_W = world(LESION.p);
const FLOOR = -1.12;

const S1_SHADERS = {
  backdrop: [FS_VERT, `in vec2 uv;out vec4 o;uniform vec4 uGlow;uniform float uAsp,uTime;
   void main(){vec2 d=(uv-uGlow.xy)*vec2(uAsp,1.);float g=exp(-dot(d,d)*uGlow.w)*uGlow.z;
    float n=vnoise(vec3(uv*vec2(uAsp,1.)*3.,uTime*.05))*.6+vnoise(vec3(uv*vec2(uAsp,1.)*7.,uTime*.08))*.4;
    o=vec4(vec3(.0030,.0036,.0044)*(.6+.8*uv.y)+SILVER*g*(.55+.9*n),1);}`],
  // scanner housing and table: lit by the ring at the mouth of the bore and by two soft ceiling panels
  shell: [`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aE;uniform mat4 uVP;uniform float uMirror;out vec3 P,N;out vec2 E;
   void main(){P=aP;N=aN;E=aE;vec3 w=aP;if(uMirror>.5)w.y=2.*(${FLOOR.toFixed(2)})-w.y;gl_Position=uVP*vec4(w,1);}`,
  `in vec3 P,N;in vec2 E;out vec4 o;uniform vec3 uCam;uniform float uOn,uKind,uMirror;
   float band(float v,float c,float w,float s){return smoothstep(c-w-s,c-w+s,v)*(1.-smoothstep(c+w-s,c+w+s,v));}
   vec3 panels(vec3 p,vec3 d,float r){vec3 c=vec3(0);
    if(d.y>.02){vec2 q=p.xz+d.xz*(3.2-p.y)/d.y;c+=vec3(1.7)*band(q.x,-1.5,.34,.08+r)*band(q.y,.4,2.1,.3+r);c+=vec3(.42)*band(q.x,1.9,.16,.08+r)*band(q.y,.0,2.6,.3+r);}
    if(d.x<-.02){vec2 q=p.yz+d.yz*(-4.2-p.x)/d.x;c+=vec3(.55)*band(q.y,2.4,.5,.25+r)*band(q.x,.6,1.5,.3+r);}
    return c+vec3(.012)*(.5+.5*d.y);}
   void main(){vec3 cam=uCam;vec3 V=normalize(cam-P),n=normalize(N);if(dot(n,V)<0.)n=-n;
    float f=pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);
    float rough=uKind>.5?.55:.22;
    vec3 base=uKind>.5?vec3(.060,.063,.068):vec3(.30,.31,.325);
    vec3 spec=panels(P,R,rough)*(.05+.95*f)*1.05+panels(P,R,.03)*(.035+.5*f);
    vec3 dif=base*(max(n.y,0.)*.26+max(-n.x,0.)*.075+max(n.z,0.)*.016+.008)*(.4+.6*uOn);
    // light from the ring around the bore
    float rr=length(P.xy);vec3 ringP=vec3(P.xy/max(rr,1e-3)*.505,.665);vec3 L=ringP-P;float d2=dot(L,L);
    float ring=max(dot(n,normalize(L)),0.)*(.030/(d2*2.4+.030)+.035/(d2*1.2+.25));
    vec3 inside=vec3(0,0,-.1)-P;float in2=dot(inside,inside);float bore=max(dot(n,normalize(inside)),0.)*smoothstep(.56,.40,rr)/(in2*6.+.4);
    vec3 c=dif+spec*(.35+.65*uOn)+SILVER*(ring*.62+bore*.40)*uOn*(uKind>.5?.75:1.);
    // panel seams on the housing
    if(uKind<.5&&rr>.62){float seam=min(abs(P.z-.36),abs(P.z+.30));c*=mix(.18,1.,smoothstep(.002,.008,seam));}
    o=vec4(c*mix(1.,.55,uMirror),1);}`],
  ring: [`layout(location=0)in vec3 aP;uniform mat4 uVP;uniform float uMirror;out vec3 P;void main(){P=aP;vec3 w=aP;if(uMirror>.5)w.y=2.*(${FLOOR.toFixed(2)})-w.y;gl_Position=uVP*vec4(w,1);}`,
   `in vec3 P;out vec4 o;uniform float uOn,uTime,uMirror;void main(){float a=atan(P.x,-P.y)/3.14159;float lit=smoothstep(abs(a)-.10,abs(a)+.02,uOn*1.15);
    float w=.90+.10*sin(uTime*1.3);o=vec4(SILVER*(3.6*w*lit)*mix(1.,.4,uMirror),1);}`],
  // the wall the scanner is built into, washed by light hidden behind the housing
  wall: [`layout(location=0)in vec3 aP;uniform mat4 uVP;uniform float uMirror;out vec3 P;void main(){P=aP;vec3 w=aP;if(uMirror>.5)w.y=2.*(${FLOOR.toFixed(2)})-w.y;gl_Position=uVP*vec4(w,1);}`,
   `in vec3 P;out vec4 o;uniform float uOn,uMirror;void main(){if(P.y<${FLOOR.toFixed(2)})discard;float m=pow(pow(abs(P.x)/1.16,3.6)+pow(abs(P.y)/1.115,3.6),1./3.6)-1.;m=max(m,0.);
    float g=.115*exp(-m*3.4)+.030*exp(-m*.95);float seam=smoothstep(.0,.007+fwidth(P.x),abs(fract(P.x/1.25+.5)-.5)*1.25);g*=mix(.45,1.,seam);
    g*=smoothstep(4.,1.2,P.y+.4)*(.86+.14*vnoise(P*5.));o=vec4(SILVER*g*uOn*mix(1.,.5,uMirror),1);}`],
  floor: [`layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 P;void main(){P=aP;gl_Position=uVP*vec4(aP,1);}`,
   `in vec3 P;out vec4 o;uniform vec3 uCam;uniform float uOn;void main(){vec3 V=normalize(uCam-P);float f=pow(1.-V.y,4.);
    float d=length(P.xz-vec2(0.,.9));float pool=.020/(d*d*.8+.35)+.030*exp(-abs(P.z+.42)*2.6)*exp(-max(abs(P.x)-1.1,0.)*1.2);
    vec2 g=abs(fract(P.xz/1.2+.5)-.5)*1.2;float j=smoothstep(.0035+fwidth(P.x)*.6,.0,min(g.x,g.y));
    vec3 c=SILVER*pool*uOn*(.7+.3*vnoise(P*9.))*(1.-.6*j);
    float far=smoothstep(3.,9.,length(P.xz*vec2(1.,.8)));
    float cover=mix(.86,.30,f)+.10*vnoise(vec3(P.xz*3.,1.));o=vec4(mix(c,vec3(.003),far),sat(mix(cover,1.,far)));}`],
  tunnel: [`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;uniform mat4 uVP;out vec3 P,N;void main(){P=aP;N=aN;gl_Position=uVP*vec4(aP,1);}`,
   `in vec3 P,N;out vec4 o;uniform vec3 uCam;uniform float uOn,uTime;
    void main(){float k=(-P.z-.55)/.62,id=floor(k+.5),dz=(k-id)*.62;
     float pulse=.30+1.4*pow(.5+.5*cos(id*.62-uTime*2.6),7.);
     float line=smoothstep(.016+fwidth(dz)*.7,.010,abs(dz))*step(-.5,id);
     float glow=exp(-abs(dz)*8.5)*.055+.012;
     vec3 V=normalize(uCam-P),n=-normalize(vec3(P.xy,0.));float f=pow(1.-max(dot(n,V),0.),3.);
     float strip=smoothstep(.030,.018,abs(P.x))*step(0.,P.y);
     float cells=.75+.25*smoothstep(.02,.05,abs(fract(atan(P.y,P.x)*3.8197)-.5));
     vec3 c=SILVER*(line*pulse*1.5+glow*pulse*(1.+3.*f)*cells+strip*.55+.004);
     float end=smoothstep(-7.4,-5.4,P.z);float mouth=smoothstep(1.4,-.4,P.z+.4);
     o=vec4(c*end*uOn*mix(1.,.8,mouth),1);}`],
  // one image from the exam, cut out of the 3D volume. Contrast phase 0 arterial, 1 portal venous, 2 delayed.
  slice: [`layout(location=0)in vec3 aP;layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;uniform mat4 uVP;uniform float uS;out vec3 Q;out vec3 W;flat out vec4 B;
   void main(){Q=vec3(aP.xy,iA.w);W=iA.xyz+vec3(aP.xy*uS,0);B=iB;gl_Position=uVP*vec4(W,1);}`,
  `in vec3 Q,W;flat in vec4 B;out vec4 o;uniform sampler3D uVol;uniform vec3 uE,uLes,uCam;uniform float uLesR,uTime,uFog,uGhost;
   void main(){vec4 t=texture(uVol,Q/(2.*uE)+.5);float body=smoothstep(.03,.13,t.r+t.g+t.b+t.a);if(body<.01)discard;
    float ph=B.x;vec4 w0=vec4(1.0,.40,.34,1.0),w1=vec4(1.0,.60,.96,.70),w2=vec4(1.02,.56,.68,.54);
    vec4 w=ph<1.?mix(w0,w1,ph):mix(w1,w2,ph-1.);
    vec3 d3=Q-uLes;float wob=(vnoise(Q*34.)-.5)*.018;float dl=length(d3)+wob;float les=smoothstep(uLesR+.008,uLesR-.008,dl);
    float shape=t.g;t.gb*=1.-les;float I=dot(t,w);float lv=ph<1.?mix(.62,.50,ph):mix(.50,.40,ph-1.);I=mix(I,lv,les);
    float cap=smoothstep(.012,.0,abs(dl-uLesR-.004))*smoothstep(1.,2.,ph)*.22;I+=cap*step(.05,t.g);
    float px=fwidth(Q.x)*95.;float n=vnoise(vec3(Q.xy*95.,B.x*9.+Q.z*40.))-.5;I+=n*.11*sat(1.6-px)*(.35+I);
    I=pow(sat(I*1.04),1.55);
    vec3 c=SILVER*I*1.12*B.z;
    float gw=fwidth(shape)+.05;c=c*mix(1.,.72,uGhost*step(.5,t.g))+SILVER*uGhost*.34*(B.z+.25)*smoothstep(gw*1.5,.0,abs(shape-.42))*step(.02,shape);
    // the lesion, once it is found
    float lit=B.w;float r=dl/uLesR;vec3 am=AMBER*(les*(.46+.50*vnoise(Q*46.))+.20*exp(-max(r-1.,0.)*1.5)*(1.-les)*(.25+I));
    c=mix(c,c*(1.-les),lit)+am*lit;
    float dist=length(W-uCam);float fog=exp(-dist*dist*uFog);
    float organ=sat(t.g*1.05+t.b*.9+t.a*.8+les);
    float a=body*B.y*mix(1.,.085+.86*organ,uGhost);o=vec4(c*a*fog,a);}`],
  // the liver: a glass shell, with one fine line for every slice that crosses it
  liver: [`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;uniform mat4 uVP;uniform vec3 uC;uniform float uS;out vec3 Q,N,W;void main(){Q=aP;N=aN;W=uC+aP*uS;gl_Position=uVP*vec4(W,1);}`,
  `in vec3 Q,N,W;out vec4 o;uniform vec3 uCam,uLes;uniform float uA,uCut,uFront,uLit,uBack,uTime,uScan,uSide;
   void main(){if((Q.z-uCut)*uSide<0.)discard;vec3 V=normalize(uCam-W),n=normalize(N);float nv=abs(dot(n,V));float f=pow(1.-nv,2.6);
    float keep=uSide>0.?uFront:1.;
    float zc=Q.z*30.,fw=fwidth(zc);float l=smoothstep(1.4*fw+.012,.4*fw,abs(fract(zc)-.5))*sat(1.35-fw*2.2);
    float key=pow(max(dot(n,normalize(vec3(-.5,.75,.45))),0.),2.);vec3 H=normalize(V+normalize(vec3(-.35,.9,.3)));float sp=pow(max(dot(n,H),0.),60.);
    vec3 c=SILVER*(f*.62+l*(.05+.30*f+.12*key)+key*.010+sp*.16*(1.-uBack));
    float near=exp(-abs(Q.z-uCut)*26.)*uScan;c+=SILVER*near*(.08+.30*f);
    float dl=length(Q-uLes);c+=AMBER*uLit*(.0030/(dl*dl+.006))*(.35+.65*l+f);
    float k=keep*uA*mix(1.,.45,uBack);o=vec4(c*k,sat(.05+.42*f)*k);}`],
  vessel: [`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aE;uniform mat4 uVP;uniform vec3 uC;uniform float uS;out vec3 Q,N,W;out vec2 E;void main(){Q=aP;N=aN;E=aE;W=uC+aP*uS;gl_Position=uVP*vec4(W,1);}`,
  `in vec3 Q,N,W;in vec2 E;out vec4 o;uniform vec3 uCam,uLes;uniform float uA,uCut,uFront,uLit,uTime,uSide;
   void main(){if((Q.z-uCut)*uSide<0.)discard;float al=uA*(uSide>0.?uFront:1.);
    vec3 V=normalize(uCam-W),n=normalize(N);float f=pow(1.-max(dot(n,V),0.),2.2);float key=max(dot(n,normalize(vec3(-.4,.8,.45))),0.);
    float t=uTime*.16-E.x*.55-E.y*.35;float wave=pow(.5+.5*cos(6.2832*t),10.);
    vec3 c=SILVER*(.05+.20*key+.30*f+wave*(.75+.4*f));float dl=length(Q-uLes);c+=AMBER*uLit*.006/(dl*dl+.012)*(.3+key);
    o=vec4(c*al,al);}`],
  lesion: [`layout(location=0)in vec3 aP;uniform mat4 uVP;uniform vec3 uC,uLes;uniform float uS,uR;out vec3 Q,N;void main(){N=aP;float b=vnoise(aP*2.3+4.)-.5;Q=uLes+aP*uR*(1.+.28*b);gl_Position=uVP*vec4(uC+Q*uS,1);}`,
  `in vec3 Q,N;out vec4 o;uniform vec3 uCam,uC;uniform float uS,uA,uCut,uLit,uTime;
   void main(){if(Q.z>uCut)discard;if(h21(gl_FragCoord.xy+7.)>uA)discard;vec3 V=normalize(uCam-(uC+Q*uS)),n=normalize(N);float f=pow(1.-max(dot(n,V),0.),2.);
    float key=max(dot(n,normalize(vec3(-.4,.8,.45))),0.);vec3 g=SILVER*(.05+.10*key+.10*f);
    vec3 a=AMBER*(.50+.45*vnoise(Q*40.)+.5*f);o=vec4(mix(g,a,uLit),1);}`],
  // a thin target ring that always faces the camera
  marker: [`uniform mat4 uVP;uniform vec3 uP,uX,uY;uniform float uSz;out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=uVP*vec4(uP+(uX*q.x+uY*q.y)*uSz,1);}`,
  `in vec2 q;out vec4 o;uniform float uK,uTime,uShape;void main(){float r=length(q),w=fwidth(r);
    if(uShape>.5){vec2 a=abs(q);float S=mix(1.,.80,smoothstep(0.,1.,uK));float bx=max(a.x,a.y);float l=smoothstep(1.6*fwidth(bx),.5*fwidth(bx),abs(bx-S))*step(S*.66,min(a.x,a.y));o=vec4(AMBER*l*.8*uK,0);return;}float R=mix(.96,.60,smoothstep(0.,1.,uK));
    float c=smoothstep(1.6*w,.5*w,abs(r-R));float a=atan(q.y,q.x)/6.2832+.5;c*=step(a,uK*1.02);
    float tick=smoothstep(1.6*w,.5*w,min(abs(q.x),abs(q.y)))*step(R,r)*step(r,R+.14);
    float g=exp(-r*r*7.)*.10;o=vec4(AMBER*((c+tick)*.52+g*.35)*smoothstep(0.,.25,uK),0);}`],
  // dust with lens blur: far from the focus, a mote becomes a wide soft disc
  dust: [`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;uniform mat4 uVP;uniform vec3 uCam,uBox;uniform float uTime,uFocus,uH,uK;out float A;
   void main(){vec3 b=aP*uBox;b+=vec3(sin(uTime*.11+aN.x*6.),sin(uTime*.09+aN.y*6.)+uTime*.012*aN.z,cos(uTime*.10+aN.z*6.))*.16;
    vec3 p=mod(b-uCam+uBox*.5,uBox)-uBox*.5+uCam;gl_Position=uVP*vec4(p,1);float d=max(gl_Position.w,.05);
    float coc=abs(1./d-1./uFocus)*.022;float r=(.0016+.002*aN.x)/d+coc*.55;float px=clamp(r*uH,1.1,uH*.05);gl_PointSize=px;
    float edge=smoothstep(.5,.40,abs(p.x-uCam.x)/uBox.x)*smoothstep(.5,.40,abs(p.y-uCam.y)/uBox.y)*smoothstep(.5,.40,abs(p.z-uCam.z)/uBox.z);
    A=edge*smoothstep(.15,.6,d)*uK*(.35+.65*aN.y)*(1.6+.02*uH)/(px*px*.35+1.2);}`,
   `in float A;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float d=smoothstep(1.,.78,r)*(.75+.35*smoothstep(.55,.95,r));o=vec4(SILVER*d*A*.34,0);}`]
};

const BEATS1 = [
  { title: true, h: 'Can AI researchers collect MRI\u00a0data in Nepal?', p: 'Yalamber Ingnam\nDevelopment Policy coursework, 2026', move: 0,
    note: 'My question is short: can AI researchers collect MRI data in Nepal? I will start with the problem my research addresses, and then look at what our policy allows.' },
  { h: 'One exam.\nEach phase of contrast adds a stack to read.', move: 8,
    note: 'This is a multiphasic MRI. The same liver is scanned again as contrast passes through it, and every phase adds another stack of images. Reading all of them is complex and slow. The anatomy here is synthetic. No patient data was used.' },
  { h: 'There is a small lesion in this liver.', move: 6,
    note: 'There is a small lesion in this liver. Take a few seconds and try to find it.', wait: 4 },
  { h: 'It sits at the edge, where small lesions can be overlooked.', move: 5.5,
    note: 'Here it is, close to the boundary of the liver. Small lesions like this are hard to identify, and a radiologist may overlook them.' },
  { h: 'AI could help find it, but only by learning from other patients\u2019 scans.', move: 7.5,
    note: 'AI could help find it. But a model learns from many scans, of many patients. So a computer vision problem becomes a policy problem. First, why it matters.' }
];

const Scene1 = {
  name: 'The scan', beats: BEATS1, exit: 'slices', sound: 'scanner', shade: s => .55 + .35 * smooth(.5, 1, s) + .10 * smooth(3.3, 4, s),
  camera: spline([
    { s: 0, p: [-2.15, .30, 5.3], t: [0, -.10, 0], f: 34, sh: 1 },
    { s: .22, p: [-1.25, .20, 3.5], t: [0, -.04, -.3], f: 36, sh: .55 },
    { s: .42, p: [-.02, .04, 1.05], t: [0, 0, -3], f: 46, sh: .08 },
    { s: .60, p: [0, .02, -2.4], t: [0, 0, -8], f: 58, sh: 0 },
    { s: .76, p: [-.30, .18, -6.0], t: [-.05, 0, -13], f: 52, sh: .10 },
    { s: 1, p: [-8.6, 3.3, -6.6], t: [.1, -1.25, -17.0], f: 37, sh: .02, r: .02 },
    { s: 1.5, p: [-6.0, 2.4, -8.2], t: [-.4, -.2, -14.8], f: 34, sh: .55 },
    { s: 2, p: [-4.3, 1.75, -9.5], t: [-.45, -.08, -14], f: 34, sh: .74 },
    { s: 2.5, p: [-2.9, 1.6, -9.6], t: [-.9, .25, -13.7], f: 32, sh: .85 },
    { s: 3, p: V.add(LES_W, [-.30, .42, 3.05]), t: V.add(LES_W, [.34, -.10, 0]), f: 32, sh: .75, r: .015 },
    { s: 3.45, p: [-1.4, 1.6, -7.5], t: [-.7, .15, -14], f: 34, sh: .65 },
    { s: 4, p: [2.1, 2.7, 2.6], t: [-.55, -.35, -14], f: 34, sh: .55, r: -.01 }
  ]),
  g: null, cpu: null,
  /* everything that does not depend on the graphics card */
  async prepare(tick) {
    const lines = growVessels(); tick(.04);
    await buildVolume(lines, k => tick(.04 + k * .76)); tick(.82); await new Promise(requestAnimationFrame);
    const liver = liverMesh(); tick(.94); await new Promise(requestAnimationFrame);
    const TAU = 6.283185, se = (t, n) => { const c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.pow(Math.abs(c), 2 / n), Math.sign(s) * Math.pow(Math.abs(s), 2 / n)]; };
    const housing = surface((u, v) => {
      const a = u * TAU, t = v * TAU, q = se(t, Math.cos(t) < 0 ? 2.5 : 5.5), k = .5 + .5 * q[0];
      const R = Math.pow(Math.pow(Math.abs(Math.cos(a)) / 1.16, 3.6) + Math.pow(Math.abs(Math.sin(a)) / 1.115, 3.6), -1 / 3.6), r = mix(.375, R, k);
      return [Math.cos(a) * r, Math.sin(a) * r, .66 * q[1]];
    }, 128, 72);
    const led = surface((u, v) => { const a = u * TAU, t = v * TAU, r = .505 + .0065 * Math.cos(t); return [Math.cos(a) * r, Math.sin(a) * r, .668 + .0065 * Math.sin(t)]; }, 128, 8);
    const table = merge(roundedBox([0, -.262, 1.05], [.235, .030, 2.25], .028), roundedBox([0, -.312, 1.55], [.16, .030, 1.55], .02), roundedBox([0, -.74, 1.50], [.13, .39, .34], .05));
    const tunnel = surface((u, v) => { const a = u * TAU, z = mix(.30, -7.4, v), r = .372 + .55 * Math.pow(clamp((-z - 5.2) / 2.2), 2); return [Math.cos(a) * r, Math.sin(a) * r, z]; }, 72, 60);
    const disc = (() => { const vert = [0, 0, 0, 0, 0, 1, 0, 0], idx = [], n = 44; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = se(a, 2.35); vert.push(q[0] * 1.03, q[1] * .735, 0, 0, 0, 1, 0, 0); idx.push(0, i + 1, (i + 1) % n + 1); } return { vert, idx }; })();
    const ball = surface((u, v) => { const a = u * TAU, b = clamp(v, .001, .999) * Math.PI; return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; }, 40, 24);
    const wall = surface((u, v) => { const a = u * TAU, r = .43 + 13 * v * v; return [Math.cos(a) * r, Math.sin(a) * r, -.42]; }, 96, 24);
    const floor = { vert: [], idx: [0, 1, 2, 1, 3, 2] }; for (const [x, z] of [[-14, 9], [14, 9], [-14, -.42], [14, -.42]]) floor.vert.push(x, FLOOR, z, 0, 1, 0, 0, 0);
    const R = rng(7), dust = []; for (let i = 0; i < 700; i++) dust.push(R(), R(), R(), R(), R(), R());
    // the field of other scans around ours
    const cards = [], RC = rng(2082);
    for (let k = 0; k < 7; k++) for (let j = -4; j <= 4; j++) for (let i = -7; i <= 7; i++) {
      const x = (i + (k % 2) * .5) * 4.7 + (RC() - .5) * .5, y = (j + (k % 2) * .5) * 3.5 + (RC() - .5) * .4, z = C[2] + 1.5 - k * 5.2 + (RC() - .5) * 1.6;
      if (Math.hypot(x, y) < 3.3 && k < 3) continue;
      const spark = RC() < .24;
      cards.push({ p: [x, y, z], z: spark ? LESION.p[2] + (RC() - .5) * .04 : mix(-.55, .55, RC()), ph: Math.floor(RC() * 3), spark: spark ? 1 : 0, d: Math.hypot(x + 1, y - .6, (z - C[2]) * .6) });
    }
    this.cpu = { liver, vessels: tubes(lines), housing, led, table, tunnel, disc, ball, floor, wall, dust: new Float32Array(dust), cards }; tick(1);
  },
  programs() { return S1_SHADERS; },
  /* send it to the graphics card (again, if the driver resets) */
  upload(P) {
    const c = this.cpu, vol = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, vol); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, VOL.w, VOL.h, VOL.d, 0, gl.RGBA, gl.UNSIGNED_BYTE, VOL.data); gl.generateMipmap(gl.TEXTURE_3D);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const dust = gl.createVertexArray(), db = gl.createBuffer(); gl.bindVertexArray(dust); gl.bindBuffer(gl.ARRAY_BUFFER, db); gl.bufferData(gl.ARRAY_BUFFER, c.dust, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindVertexArray(null);
    this.g = { P, vol, dust, liver: new Mesh(c.liver), vessels: new Mesh(c.vessels), housing: new Mesh(c.housing), led: new Mesh(c.led), table: new Mesh(c.table), tunnel: new Mesh(c.tunnel), slice: new Mesh(c.disc, 2), ball: new Mesh(c.ball), floor: new Mesh(c.floor), wall: new Mesh(c.wall), buf: new Float32Array(1400 * 8) };
  },
  /* the scan plane: sweeps while the room is searching, then stops on the lesion */
  plane(s, t) { const w = .5 - .5 * Math.cos(t * .42); return mix(mix(-.52, .56, w), LESION.p[2], smooth(2.25, 2.85, s)); },
  images(s, t, cam) {
    const L = [], stack = smooth(.60, .74, s) * (1 - smooth(1.22, 1.62, s)), fan = smooth(.70, 1, s) * (1 - smooth(1.05, 1.6, s));
    if (stack > .002) for (let ph = 0; ph < 3; ph++) for (let i = 0; i < 9; i++) {
      const z = mix(.40, -.44, i / 8), born = smooth(0, 1, (s - .70 - ph * .085 - i * .007) / .07);
      const wz = C[2] + z * S * mix(1, 3.1, fan) - ph * 6.9 * fan, read = Math.pow(.5 + .5 * Math.cos((i + ph * 11) * .21 - t * 1.25), 10);
      const a = stack * (ph === 0 ? 1 : born); if (a > .004) L.push([0, 0, wz, z, ph, a * .94, .50 + .85 * read, 0]);
    }
    const pl = smooth(1.45, 1.9, s);
    if (pl > .002) { const z = this.plane(s, t), lit = smooth(2.70, 2.96, s); L.push([C[0], C[1], C[2] + z * S, z, mix(1, 0, smooth(2.2, 2.8, s)), pl * mix(.80, .94, smooth(2.4, 2.9, s)) * mix(1, 1.06, smooth(3.1, 3.8, s)), mix(.34, .50, smooth(2.3, 2.8, s)), lit]); }
    if (s > 3.15) for (const c of this.cpu.cards) {
      const on = smooth(0, 1, (s - 3.22 - c.d * .016) / .18), lit = c.spark * smooth(0, 1, (s - 3.42 - c.d * .016) / .12) * (.72 + .28 * Math.sin(t * .7 + c.d));
      if (on > .004) L.push([...c.p, c.z, c.ph, on * .97, .36, lit]);
    }
    const f = cam.fwd; for (const a of L) a.push((a[0] - cam.eye[0]) * f[0] + (a[1] - cam.eye[1]) * f[1] + (a[2] - cam.eye[2]) * f[2]);
    L.sort((a, b) => b[8] - a[8]); let n = 0; const B = this.g.buf; for (const a of L) if (a[8] > .02) { for (let q = 0; q < 8; q++) B[n * 8 + q] = a[q]; n++; }
    return n;
  },
  draw(s, t, cam, intro) {
    const { P, ...g } = this.g, room = s < 1.05, uVP = cam.vp, uCam = cam.eye, uTime = t, on = clamp(intro);
    const gp = M4.point(uVP, room ? [0, 0, .7] : C);
    gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    P.backdrop.use({ uGlow: [gp[0] * .5 + .5, gp[1] * .5 + .5, gp[2] > 0 ? mix(.020, .010, smooth(.3, 1, s)) * on : 0, mix(3.2, 2.2, s / 4)], uAsp: cam.asp, uTime }); fullscreen();
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    if (room) {
      const inRoom = uCam[2] > .2;
      if (inRoom) {
        const mir = [uCam[0], 2 * FLOOR - uCam[1], uCam[2]], low = { uVP, uCam: mir, uOn: on, uMirror: 1, uTime };
        P.wall.use(low); g.wall.draw(); P.shell.use({ ...low, uKind: 0 }); g.housing.draw(); P.shell.set({ uKind: 1 }); g.table.draw(); P.ring.use(low); g.led.draw();
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); P.floor.use({ uVP, uCam, uOn: on }); g.floor.draw(); gl.disable(gl.BLEND);
      }
      const top = { uVP, uCam, uOn: on, uMirror: 0, uTime };
      if (inRoom) { P.wall.use(top); g.wall.draw(); }
      P.tunnel.use({ uVP, uCam, uTime, uOn: smooth(.25, 1, on) }); g.tunnel.draw();
      P.shell.use({ ...top, uKind: 0 }); g.housing.draw(); P.shell.set({ uKind: 1 }); g.table.draw(); P.ring.use(top); g.led.draw();
    }
    if (s > .55) {
      const liver = smooth(1.35, 1.85, s), cut = this.plane(s, t), lit = smooth(2.70, 2.96, s), uFront = mix(.62, .02, smooth(2.35, 2.85, s)) + .5 * smooth(3.2, 3.8, s);
      const org = { uVP, uCam, uC: C, uS: S, uLes: LESION.p, uA: liver, uCut: cut, uFront: clamp(uFront), uLit: lit, uTime, uScan: 1 };
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // the part of the liver behind the scan plane, then the images, then the part in front of it
      const shell = (back, side) => { gl.enable(gl.CULL_FACE); gl.cullFace(back ? gl.FRONT : gl.BACK); P.liver.use({ ...org, uBack: back, uSide: side }); g.liver.draw(); gl.disable(gl.CULL_FACE); };
      if (liver > .003) {
        P.vessel.use({ ...org, uSide: -1 }); g.vessels.draw(); if (liver > .5) { P.lesion.use({ ...org, uR: LESION.r * .96 }); g.ball.draw(); }
        gl.depthMask(false); shell(1, -1); shell(0, -1);
      }
      gl.depthMask(false); const n = this.images(s, t, cam);
      P.slice.use({ uVP, uCam, uS: S, uVol: g.vol, uE: [VOL.ex, VOL.ey, VOL.ez], uLes: LESION.p, uLesR: LESION.r, uTime, uFog: mix(.0016, .0011, smooth(3, 4, s)), uGhost: 1 - smooth(1.3, 1.75, s) + .55 * smooth(1.55, 1.9, s) * (1 - smooth(2.3, 2.75, s)) }); g.slice.drawMany(g.buf, n);
      if (liver > .003) { shell(1, 1); P.vessel.use({ ...org, uSide: 1 }); g.vessels.draw(); shell(0, 1); }
      gl.depthMask(false); const mk = smooth(2.78, 3.02, s);
      if (mk > .01) { gl.disable(gl.DEPTH_TEST); P.marker.use({ uVP, uP: V.add(world(LESION.p), [0, 0, .02]), uX: cam.right, uY: cam.up, uSz: LESION.r * S * mix(3.3, 4.6, smooth(3.2, 4, s)), uK: mk, uTime, uShape: 0 }); gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); }
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    const focus = V.len(V.sub(cam.target, cam.eye));
    P.dust.use({ uVP, uCam, uBox: [7, 5, 9], uTime, uFocus: focus, uH: cam.h, uK: on * mix(1, .30, smooth(.35, .5, s) * (1 - smooth(.75, .9, s))) }); gl.bindVertexArray(g.dust); gl.drawArrays(gl.POINTS, 0, 700); gl.bindVertexArray(null);
    gl.depthMask(true); gl.disable(gl.BLEND);
  },
  /* small words pinned to things in the scene */
  labels(s, t) {
    const st = smooth(.93, 1, s) * (1 - smooth(1.02, 1.2, s)), y = 1.66, z = ph => C[2] - ph * 6.9 + 2.4;
    const cut = this.plane(s, t), sl = Math.round((cut / VOL.ez * .5 + .5) * 95) + 1, pl = smooth(1.85, 2, s) * (1 - smooth(3.05, 3.25, s));
    return [
      { id: 'a', text: 'Arterial', pos: [0, y, z(0)], a: st }, { id: 'b', text: 'Portal venous', pos: [0, y, z(1)], a: st }, { id: 'c', text: 'Delayed', pos: [0, y, z(2)], a: st },
      { id: 'd', text: `Slice ${sl} of 96`, pos: [C[0] + .12 * S, C[1] - .80 * S, C[2] + cut * S], a: pl * (1 - smooth(2.3, 2.7, s)) },
      { id: 'e', text: 'Lesion', pos: V.add(LES_W, [-.45, .27, 0]), a: smooth(2.96, 3, s) * (1 - smooth(3.03, 3.2, s)), amber: true, left: true }
    ];
  }
};

/* ============================================================
   Scene 2: The cost
      A terraced valley at night. 843 homes, each window standing for 1,000 people.
   ============================================================ */
const VALLEY = {
  xc: z => 1.2 * Math.sin(z * .16 + .4), step: .34,
  base(x, z) { const d = Math.abs(x - this.xc(z)), k = 1 - Math.exp(-Math.pow(d / 5.4, 2)); return 6.2 * k + (fbm(x * .22, 1.3, z * .22, 4) - .45) * 3.4 * smooth(.6, 4, d) + .10 * noise3(x * 1.4, 2, z * 1.4); },
  h(x, z) { const b = this.base(x, z), q = this.step, t = b / q, f = t - Math.floor(t); return mix(b, q * (Math.floor(t) + smooth(.66, 1, f)), .82 * smooth(.25, .8, b)); },
  when: (x, z) => .75 * clamp((z + 26) / 34) + .25 * (Math.sin(x * 1.7) * Math.sin(z * 1.3) * .5 + .5)      // the order in which windows go dark
};
const TOWER = [VALLEY.xc(-15) - .1, 0, -15];
const Scene2 = {
  name: 'The cost', exit: 'embers', sound: 'valley', shade: () => .92,
  beats: [
    { h: '843,000 people were diagnosed with liver cancer in 2024.', p: 'Each window is 1,000 people.', src: 'Sung et al., 2026 (GLOBOCAN 2024)', move: 0,
      note: 'Each window in this valley stands for one thousand people. In 2024, about 843,000 people around the world were diagnosed with liver cancer.' },
    { h: '732,000 people died of it.', p: 'It is the third leading cause of cancer death.', src: 'Sung et al., 2026 (GLOBOCAN 2024)', move: 8,
      note: 'In the same year, 732,000 people died of it. It is the third leading cause of cancer death. These are not the same people, but the ratio shows how deadly this disease is.' },
    { h: 'By 2050 it will cost the world I$1.7 trillion.', p: 'That is 6.5% of the total for 29 cancers, 2020 to 2050.', src: 'Chen et al., 2023', move: 7,
      note: 'It is also an economic problem. Chen and colleagues estimate that liver cancer will cost the world about 1.7 trillion international dollars between 2020 and 2050. That is 6.5 percent of the cost of 29 cancers. Families lose income, and economies lose workers.' },
    { h: 'Found early, the first year of care costs about half.', p: 'Extra US Medicare payments: $28,207 for early-stage patients, $59,509 for those with larger tumours.', src: 'Karim et al., 2023', move: 7,
      note: 'Late detection makes this worse. In a United States study, patients who were found early cost Medicare about half as much in the first year as patients with larger tumours. So finding it early matters for health, and for the economy.' }
  ],
  camera: null, g: null, cpu: null,
  async prepare(tick) {
    const R = rng(843), homes = [], vil = []; while (vil.length < 34) { const z = mix(-24, 4, R()), side = R() < .5 ? -1 : 1, d = mix(1.6, 6.4, R()); vil.push([VALLEY.xc(z) + side * d, z, mix(.5, 1.5, R())]); }
    let guard = 0; while (homes.length < 843 && guard++ < 90000) {
      const v = vil[Math.floor(R() * vil.length)], a = R() * 6.283, r = Math.sqrt(-2 * Math.log(1 - R() * .98)) * v[2] * .62, x = v[0] + Math.cos(a) * r, z = v[1] + Math.sin(a) * r * 1.15, d = Math.abs(x - VALLEY.xc(z));
      if (d < .95 || d > 8.4 || z > 5.2 || z < -26 || (z > 2.4 && d < 2)) continue; const gap = guard > 45000 ? .17 : .24; if (homes.some(h => Math.abs(h.x - x) < gap && Math.abs(h.z - z) < gap)) continue;
      const y = Math.max(...[[0, 0], [.08, .08], [-.08, .08], [.08, -.06], [-.08, -.06]].map(q => VALLEY.h(x + q[0], z + q[1]))); homes.push({ x, z, y, r: R(), w: VALLEY.when(x, z), open: Math.max(VALLEY.h(x + .05, z + .35), VALLEY.h(x + .2, z + .5), VALLEY.h(x - .1, z + .3), VALLEY.h(x + .3, z + .8)) < y - .01 });
    }
    const order = homes.map((_, i) => i).sort((a, b) => hash3(a, 7, 1) - hash3(b, 7, 1)); order.slice(0, 732).forEach(i => homes[i].out = 1);      // 732 go dark, 111 stay lit
    const hero = homes.filter(h => !h.out && h.open).sort((a, b) => Math.hypot(a.x + 2.7, a.z + 3.2) - Math.hypot(b.x + 2.7, b.z + 3.2))[0]; this.hero = hero; tick(.3); await pause();
    // light the windows throw on the ground: red channel goes dark, green stays
    const N = 768, map = new Float32Array(N * N * 2); for (const h of homes) { const cx = (h.x + 13) / 26 * N, cy = (h.z + 0.10 + 30) / 40 * N, rx = 26, ry = 18; for (let j = Math.max(0, cy - ry | 0); j < Math.min(N, cy + ry); j++) for (let i = Math.max(0, cx - rx | 0); i < Math.min(N, cx + rx); i++) { const dx = (i - cx) / 6.5, dy = (j - cy) / 4.4, g = Math.exp(-(dx * dx + dy * dy) * .5) * .55; map[(j * N + i) * 2 + (h.out ? 0 : 1)] += g; } }
    const light = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { light[i * 4] = Math.min(255, map[i * 2] * 150); light[i * 4 + 1] = Math.min(255, map[i * 2 + 1] * 150); } tick(.5); await pause();
    const land = Kit.terrain((x, z) => [VALLEY.h(x, z), VALLEY.base(x, z)], -13, 13, -30, 10, 230, 270); tick(.95);
    const house = { vert: [], idx: [] }, face = (pts, n, roof) => { const b = house.vert.length / 8; pts.forEach(p => house.vert.push(...p, ...n, roof, 0)); for (let i = 1; i < pts.length - 1; i++) house.idx.push(b, b + i, b + i + 1); };
    face([[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [0, 0, 1], 0); face([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]], [0, 0, -1], 0); face([[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1.9, 0], [1, 1, 1]], [1, 0, 0], 0); face([[-1, -1, 1], [-1, -1, -1], [-1, 1, -1], [-1, 1.9, 0], [-1, 1, 1]], [-1, 0, 0], 0);
    face([[-1.16, .86, 1.16], [1.16, .86, 1.16], [1.16, 1.95, 0], [-1.16, 1.95, 0]], V.norm([0, 1, .9]), 1); face([[-1.16, .86, -1.16], [1.16, .86, -1.16], [1.16, 1.95, 0], [-1.16, 1.95, 0]], V.norm([0, 1, -.9]), 1);
    TOWER[1] = VALLEY.h(TOWER[0], TOWER[2]) - .05; this.cpu = { homes, light, N, land, house };
    const H = [hero.x, hero.y + .10, hero.z];
    this.camera = spline([
      { s: 0, p: [.6, 4.6, 9.2], t: [-.2, .9, -7], f: 38, sh: .30 }, { s: .5, p: [.35, 3.9, 6.6], t: [0, .8, -9], f: 38, sh: .32 }, { s: 1, p: [.1, 3.3, 3.6], t: [.2, 1.0, -11], f: 38, sh: .34 },
      { s: 1.5, p: [-.3, 2.6, -.2], t: [TOWER[0], 2.3, -15], f: 38, sh: .50 }, { s: 2, p: [-.7, 2.1, -4.2], t: [TOWER[0], 3.05, -15], f: 45, sh: .55, r: -.01 },
      { s: 2.45, p: V.add(H, [-.2, 2.1, 3.4]), t: V.add(H, [.1, .5, -1.6]), f: 38, sh: .5 }, { s: 2.75, p: V.add(H, [.15, .85, 1.95]), t: V.add(H, [.02, .08, -.1]), f: 34, sh: .66 }, { s: 3, p: V.add(H, [.42, .20, .98]), t: V.add(H, [.0, .03, 0]), f: 32, sh: .72, r: .01 }]);
    tick(1);
  },
  programs: () => ({
    valley: [`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aE;uniform mat4 uVP;out vec3 P,N;out float B;void main(){P=aP;N=aN;B=aE.x;gl_Position=uVP*vec4(aP,1);}`,
     `in vec3 P,N;in float B;out vec4 o;uniform sampler2D uS;uniform vec3 uCam;uniform float uDark,uLit,uTime;uniform vec3 uTow;uniform float uRise;
      void main(){float t=B/${VALLEY.step.toFixed(2)},f=fract(t),w=fwidth(t);float ris=smoothstep(.62,.72,f)*(1.-smoothstep(.97,1.,f));float lip=smoothstep(min(w*1.6+.004,.06),.0,abs(f-.64))*smoothstep(.004,.03,w);float far=smoothstep(.9,.25,w);
       vec3 n=normalize(N);float moon=max(dot(n,normalize(vec3(-.55,.62,.35))),0.);
       vec2 u=vec2((P.x+13.)/26.,(P.z+30.)/40.);vec4 L=texture(uS,u);float wh=.75*clamp((P.z+26.)/34.,0.,1.)+.25*(sin(P.x*1.7)*sin(P.z*1.3)*.5+.5);
       float on=smoothstep(0.,.15,uLit-(1.-wh)*.8);float out_=1.-smoothstep(wh,wh+.12,uDark);
       vec3 c=SILVER*(.006+.034*moon*(.7+.5*vnoise(P*3.))+lip*far*.040)*mix(1.,.45,ris*far);
       float tx=.55+.6*vnoise(P*vec3(9.,3.,9.));c+=LAMP*(L.r*out_+L.g)*on*.27*tx*mix(1.,.55,ris*far);
       vec3 T=uTow+vec3(0,.4,0)-P;c+=AMBER*uRise*.10*max(dot(n,normalize(T)),0.)/(dot(T,T)*.35+.4);
       float d=length(P-uCam);float fog=exp(-d*d*.0019);o=vec4(mix(vec3(.0042,.0050,.0062),c,fog),1);}`]
  }),
  upload(P) {
    const c = this.cpu, tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, c.N, c.N, 0, gl.RGBA, gl.UNSIGNED_BYTE, c.light); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.g = { P, tex, land: new Mesh(c.land), house: new Mesh(c.house, 3), hb: new Float32Array(843 * 12), gb: new Float32Array(843 * 8) };
  },
  draw(s, t, cam, intro, enter) {
    const { P, ...g } = this.g, lit = clamp(enter / 3.2, 0, 1.2), dark = smooth(.12, .98, s) * 1.2, rise = smooth(1.15, 1.92, s) * (1 - smooth(2.15, 2.75, s)), close = smooth(2.4, 2.95, s);
    Kit.back(P, cam, [.5, .74, .010, 2.2], t);
    P.valley.use({ uVP: cam.vp, uCam: cam.eye, uS: g.tex, uDark: dark, uLit: lit * 1.6, uTime: t, uTow: TOWER, uRise: rise }); g.land.draw();
    const { homes } = this.cpu; homes.forEach((h, i) => {
      const on = smooth(0, .15, lit * 1.6 - (1 - h.w) * .8), l = on * (h.out ? 1 - smooth(h.w, h.w + .12, dark) : 1) * (.86 + .14 * Math.sin(t * (1.1 + h.r) + h.r * 40)) * (h === this.hero ? 1 + .15 * close : 1), z = .062 + .022 * h.r;
      g.hb.set([h.x, h.y + z * .92, h.z, 0, z * 1.25, z, z * .9, h.r, l, 0, 0, 0], i * 12); g.gb.set([h.x, h.y + z, h.z + z * 1.05, .30 + .12 * h.r, 1, l * .20, .10, 0], i * 8);
    });
    P.box.use({ uVP: cam.vp, uCam: cam.eye, uMode: 5, uMirror: 0, uFade: 1, uTime: t, uQ: [0, 0, 0, 0], uQ2: [0, 0, 0, 0] }); g.house.drawMany(g.hb, homes.length);
    if (rise > .002) { const L = []; for (let i = 0; i < 100; i++) { const y = TOWER[1] + .10 + i * .068 - (1 - rise) * 7.2; if (y > TOWER[1] - .1) L.push([TOWER[0], y, TOWER[2], 0, .62, .027, .62, 0, 1, i < 6 ? 1 : i === 6 ? .5 : 0, 0, 0]); } Kit.boxes(P, cam, L, 4); }
    Kit.glows(P, cam, g.gb); if (rise > .1) Kit.glows(P, cam, [[TOWER[0], TOWER[1] + .3, TOWER[2] + .8, 2.2, 1, .45 * rise, .01, 0]]);
    for (let k = 0; k < 3; k++) Kit.mist(P, cam, [0, .55 + k * .5, -14 - k * 3, k * 5], [15, 13], .16, t, [.10, .115, .13], .30);
    Kit.dust(P, cam, t, .30);
  },
  labels(s) { const a = smooth(1.93, 2, s) * (1 - smooth(2.03, 2.2, s)), T = TOWER; return [{ id: 'k', text: 'Liver cancer, I$1.7 trillion', pos: [T[0] + .72, T[1] + .30, T[2] + .62], a, amber: true }, { id: 'l', text: 'All 29 cancers, I$25.2 trillion', pos: [T[0] + .72, T[1] + 6.3, T[2] + .62], a }]; }
};

/* ============================================================
   Scene 3: The reader
      One scan passes three safeguards, then travels through a network shaped like the U-Net in the literature.
   ============================================================ */
const NET = [[1, 1, 1.0, 128], [4, 3, .50, 44], [6, 4, .34, 22], [8, 6, .245, 11], [8, 6, .245, 9], [6, 4, .34, 20], [4, 3, .50, 40]].map(([c, r, h, res], k) => ({ c, r, h, res, z: -9 - k * 2.3, k }));
const OUT = [0, 0, -9 - 7 * 2.3], OUT_S = 1.15, OUT_L = [OUT[0] + LESION.p[0] * OUT_S, OUT[1] + LESION.p[1] * OUT_S, OUT[2]];
const Scene3 = {
  name: 'The reader', exit: 'lid', sound: 'network', shade: s => .70 + .2 * smooth(.4, 1, s) + .12 * smooth(2.4, 3, s),
  beats: [
    { h: 'Three measures already help.', p: 'Prevent it, look for it regularly, and read every scan to one standard.', src: 'Singal et al., 2022; Singal et al., 2023', move: 0,
      note: 'What is being done? Hepatitis B vaccination prevents cases. Regular surveillance of high-risk patients is associated with earlier detection and better survival. And LI-RADS gives radiologists one standard for reading the scans.' },
    { h: 'AI can now find liver tumours on MRI, and tell them apart.', p: 'In tests, 75% of tumours found and 92% of lesions classified correctly.', src: 'Bousabarah et al., 2021; Hamm et al., 2019', move: 8.5,
      note: 'AI is the newest measure. Bousabarah and colleagues trained a network that found 75 percent of the tumours in its test set. Hamm and colleagues classified lesion types with 92 percent accuracy.' },
    { h: 'Our research will detect, localise and classify liver lesions.', move: 7.5,
      note: 'Our research follows this work. We want to detect, localise and classify liver lesions on MRI, to support the radiologist. More confidence could mean fewer unnecessary biopsies, fewer repeat scans, and lower costs.' },
    { h: 'But those early studies learned from 174 patients and 494 lesions. We need more.', src: 'Bousabarah et al., 2021; Hamm et al., 2019', move: 7.5,
      note: 'But look at the data. One study had 174 patients. The other had 494 lesions. To do better, we need many more scans. And that brings us to Nepal.' }
  ],
  camera: spline([
    { s: 0, p: [3.2, 1.45, 5.7], t: [-.1, -.22, -2.4], f: 38, sh: .92 }, { s: .35, p: [1.0, .5, .8], t: [0, 0, -6], f: 44, sh: .25 }, { s: .65, p: [-2.6, 1.3, -6.0], t: [0, 0, -12.5], f: 44, sh: .45 },
    { s: 1, p: [-4.9, 2.1, -8.4], t: [.3, -.15, -15.2], f: 42, sh: .42, r: .015 }, { s: 1.4, p: [-3.2, .9, -15.4], t: [0, 0, -21], f: 42, sh: .4 }, { s: 1.75, p: [.4, .3, -20.2], t: [-.2, 0, -25], f: 36, sh: .5 },
    { s: 2, p: V.add(OUT_L, [.55, .10, 2.55]), t: V.add(OUT_L, [.42, -.22, 0]), f: 32, sh: .62 }, { s: 2.5, p: [-4.6, 2.8, -14], t: [.3, 0, -17], f: 42, sh: .4 }, { s: 3, p: [-8.0, 5.2, 3.2], t: [.9, -1.1, -7.6], f: 40, sh: .20, r: .012 }]),
  g: null, cpu: null,
  async prepare() {
    const tiles = [], R = rng(31); for (const L of NET.slice(1)) for (let j = 0; j < L.r; j++) for (let i = 0; i < L.c; i++) tiles.push({ p: [(i - (L.c - 1) / 2) * L.h * 2.26, (j - (L.r - 1) / 2) * L.h * 2.26, L.z], h: L.h, k: L.k, res: L.res, id: Math.floor(R() * 997) });
    const by = k => k === 0 ? [{ p: [0, 0, NET[0].z] }] : k === 7 ? [{ p: OUT }] : tiles.filter(q => q.k === k), seg = []; let id = 0;
    for (let k = 0; k < 7; k++) { const A = by(k), B = by(k + 1), n = Math.min(110, A.length * B.length); for (let q = 0; q < n; q++) { const a = A[Math.floor(R() * A.length)].p, b = B[Math.floor(R() * B.length)].p; const h = (k + q * .013) % 1; seg.push(...a, id, ...b, id + .999); id++; } }
    this.cpu = { tiles, seg: new Float32Array(seg) };
  },
  programs: () => ({
    // a feature map: the same scan, filtered and at the layer's own resolution
    tile: [`layout(location=0)in vec3 aP;layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;uniform mat4 uVP;out vec2 q;out vec3 W;flat out vec4 B;void main(){q=aP.xy;B=iB;W=iA.xyz+vec3(aP.xy*iA.w,0);gl_Position=uVP*vec4(W,1);}`,
     `in vec2 q;in vec3 W;flat in vec4 B;out vec4 o;uniform sampler3D uVol;uniform vec3 uE,uLes,uCam;uniform float uTime,uK;
      float f(vec2 p){vec4 t=texture(uVol,vec3(p*1.02,uLes.z)/(2.*uE)+.5);return t.r+t.g*.55+t.b*.9+t.a*.7;}
      void main(){float n=B.z;vec2 u=(floor((q*.5+.5)*n)+.5)/n*2.-1.;float e=2./n;float h=h21(vec2(B.y,B.x));float a;
       if(h<.22)a=abs(f(u+vec2(e,0))-f(u-vec2(e,0)))*2.2;else if(h<.44)a=abs(f(u+vec2(0,e))-f(u-vec2(0,e)))*2.2;else if(h<.6)a=abs(4.*f(u)-f(u+vec2(e,0))-f(u-vec2(e,0))-f(u+vec2(0,e))-f(u-vec2(0,e)))*1.4;
       else if(h<.75){vec4 t=texture(uVol,vec3(u*1.02,uLes.z)/(2.*uE)+.5);a=smoothstep(.35,.6,t.g)*.85;}else if(h<.88)a=smoothstep(.45,.8,f(u));else a=.30*(1.-smoothstep(.1,.5,f(u)))*step(length(u*vec2(1.,1.35)),1.);
       float dl=length(u*1.02-uLes.xy);float hot=smoothstep(.10+e,.02,dl)*step(.5,fract(h*7.3))*smoothstep(1.5,4.,B.x);
       float wave=pow(.5+.5*cos(6.2832*(B.x*.14-uTime*.16)+h*1.2),5.);vec2 b=1.-abs(q);float bd=min(b.x,b.y),w=fwidth(q.x);float l=smoothstep(w*2.,w*.6,bd);
       vec2 g=abs(fract((q*.5+.5)*n)-.5);float cell=mix(1.,smoothstep(.5,.40,max(g.x,g.y)),sat(1.4-n*w*.9));
       vec3 c=SILVER*(sat(a)*(.10+.34*wave)*cell+l*(.10+.12*wave)+.006)+AMBER*hot*(.45+.7*wave)*cell;float d=length(W-uCam);float fog=exp(-d*d*.0030);o=vec4(c*uK*fog,.80*uK);}`]
  }),
  upload(P) { const va = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, this.cpu.seg, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.bindVertexArray(null); this.g = { P, va, n: this.cpu.seg.length / 4 }; },
  draw(s, t, cam, intro, enter) {
    const { P, va, n } = this.g, on = smooth(0, 2.2, enter), net = smooth(.12, .6, s), gates = 1 - smooth(.45, .75, s), wait = smooth(2.55, 3, s), vol = { uVol: Scene1.g.vol, uE: [VOL.ex, VOL.ey, VOL.ez], uLes: LESION.p, uLesR: LESION.r, uTime: t, uVP: cam.vp, uCam: cam.eye };
    Kit.back(P, cam, [.62, .55, .008 * on, 2.4], t); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const items = [];
    this.cpu.tiles.forEach(q => items.push({ z: q.p[2], tile: [...q.p, q.h, q.k, q.id, q.res, 0] }));
    const run = ((t * .55) % 9.2), zs = mix(1.9 - run, NET[0].z, smooth(.08, .55, s)), fade = s < .1 ? smooth(0, .9, run) * (1 - smooth(7.9, 9.2, run)) : 1;
    items.push({ z: zs, slice: [0, 0, zs, LESION.p[2], .9, .95 * on * fade, .85, 0] });
    const lit = smooth(1.72, 1.96, s); if (s > .3) items.push({ z: OUT[2], slice: [...OUT, LESION.p[2], 0, .96 * net, mix(.45, .78, lit), Math.max(lit, .35 * net)] });
    if (wait > .01) for (let i = 0; i < 4; i++) items.push({ z: -7.7 + i * 1.3, slice: [0, 0, -7.7 + i * 1.3, mix(-.3, .4, i / 3), i % 3, .9 * wait, .55, 0] });
    items.sort((a, b) => (Math.abs(b.z - cam.eye[2]) - Math.abs(a.z - cam.eye[2]))); let k = 0;
    while (k < items.length) { const kind = items[k].tile ? 'tile' : 'slice', L = []; while (k < items.length && !!items[k][kind]) L.push(items[k++][kind]); const d = Kit.pack(L);
      if (kind === 'tile') { P.tile.use({ ...vol, uK: net }); Kit.quad.drawMany(d, L.length); } else { P.slice.use({ ...vol, uS: OUT_S, uFog: .0016, uGhost: 0 }); Scene1.g.slice.drawMany(d, L.length); } }
    gl.blendFunc(gl.ONE, gl.ONE); P.lines.use({ uVP: cam.vp, uTime: t, uK: net * .62 * (1 - smooth(1.4, 1.72, s) * (1 - smooth(2.2, 2.6, s))), uAmb: 0 }); gl.bindVertexArray(va); gl.drawArrays(gl.LINES, 0, n); gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
    const F = [], frame = (z, w, h, glow, ghost, amb) => { const q = .012; if (ghost) F.push([0, 0, z, 0, w, h, .02, 0, glow, amb, 1, 0]); else F.push([0, h, z, 0, w, q, q, 0, glow, amb, 0, 0], [0, -h, z, 0, w, q, q, 0, glow, amb, 0, 0], [w, 0, z, 0, q, h, q, 0, glow, amb, 0, 0], [-w, 0, z, 0, q, h, q, 0, glow, amb, 0, 0]); };
    if (gates > .01) for (let i = 0; i < 3; i++) { const z = .2 - i * 2.5, near = Math.exp(-Math.pow((zs - z) * 1.6, 2)); frame(z, 1.55, 1.12, (.42 + 1.6 * near) * gates * smooth(.1 + i * .25, 1 + i * .25, enter * .6), 0, 0); }
    if (F.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); Kit.boxes(P, cam, F, 0); gl.disable(gl.BLEND); }
    if (wait > .01) { F.length = 0; for (let i = 4; i < 26; i++) frame(-7.7 + i * 1.3, 1.2, .86, .5 * wait * smooth(26, 8, i), 1, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); Kit.boxes(P, cam, F, 0); gl.depthMask(true); gl.disable(gl.BLEND); }
    const m = 1 - smooth(2.1, 2.35, s); if (lit > .01 && m > .01) Kit.glows(P, cam, [[OUT_L[0], OUT_L[1], OUT_L[2] + .01, .17, 1, .75 * lit * m, .42, 0]]); Kit.mark(P, cam, V.add(OUT_L, [0, 0, .02]), LESION.r * OUT_S * 3.2, smooth(1.80, 1.93, s) * m); Kit.mark(P, cam, V.add(OUT_L, [0, 0, .02]), LESION.r * OUT_S * 4.4, smooth(1.88, 1.99, s) * m, 1);
    Kit.dust(P, cam, t, .45);
  },
  labels(s, t, enter) {
    const a = (1 - smooth(.04, .2, s)) * smooth(1.2, 2.4, enter), b = k => smooth(1.90 + k * .03, 1.94 + k * .03, s) * (1 - smooth(2.03, 2.2, s)), L = ['Vaccination', 'Surveillance', 'LI-RADS'];
    return [...L.map((x, i) => ({ id: 'g' + i, text: x, pos: [-1.55, 1.30, .2 - i * 2.5], a })), ...['Detect', 'Localise', 'Classify'].map((x, i) => ({ id: 'q' + i, text: x, pos: V.add(OUT_L, [.36, .22 - i * .135, 0]), a: b(i), amber: true }))];
  }
};

/* ============================================================
   Scene 4: The archive
      A hospital film store at night. The lights come on aisle by aisle.
   ============================================================ */
const FILM_AT = [.12, 1.52, -7.4], DOCS = [
  { x: -.69, z: -13.30, solid: 1, a: 'Privacy Act, 2075', b: 'in force since 2018', c: 'Privacy\nAct\nin force' }, { x: -.23, z: -13.42, solid: 1, a: 'AI Policy, 2082', b: 'approved in 2025', c: 'AI\nPolicy\napproved' },
  { x: .23, z: -13.42, solid: 0, amber: 1, a: 'Data protection law', b: 'only a draft policy', c: 'Data\nlaw\ndraft only' }, { x: .69, z: -13.30, solid: 0, a: 'Health data law', b: 'still a roadmap', c: 'Health\ndata law\nroadmap' }];
const Scene4 = {
  name: 'The archive', wide: s => 1.45 + .15 * smooth(1.6, 1.95, s), exit: 'iris', sound: 'archive', shade: () => 1.12,
  beats: [
    { h: 'The scans already exist. Hospitals hold them.', move: 0, note: 'The scans we need already exist. They sit in hospital archives.' },
    { h: 'Can a researcher lawfully collect them to build an AI model?', p: 'Reviewed with the health policy triangle and six OECD elements for health data.', src: 'Walt and Gilson, 1994; OECD, 2016', move: 7,
      note: 'So my policy review asks one practical question: can a researcher lawfully collect patients\u2019 MRI scans to build an AI model? I used the health policy triangle, and judged the gaps against six elements from the OECD.' },
    { h: 'The AI policy is approved. The data protection law is still a promise.', src: 'MoCIT, 2025; Dhital, 2026; Asia eHealth Information Network, 2026', move: 7,
      note: 'The policy environment is unfinished. We have a Privacy Act from 2018, and an AI policy approved in August 2025. But the data protection policy is only a draft, and the rules for health data are still being developed.' }
  ],
  camera: spline([{ s: 0, p: [.05, 1.62, 3.4], t: [0, 1.34, -9], f: 44, sh: .12 }, { s: .5, p: [-.22, 1.56, -1.2], t: [.05, 1.42, -9], f: 42, sh: .4 }, { s: 1, p: [-.42, 1.50, -4.7], t: V.add(FILM_AT, [0, -.06, 0]), f: 36, sh: .62, r: .01 }, { s: 1.45, p: [-.12, 1.58, -8.0], t: [0, 1.5, -14], f: 42, sh: .4 }, { s: 2, p: [.0, 1.56, -10.55], t: [.0, 1.38, -13.4], f: 42, sh: .30 }]),
  g: null, cpu: null,
  async prepare() {
    const R = rng(4), B = [], bays = 24; const add = (x, y, z, hx, hy, hz, kind, r = R()) => B.push([x, y, z, 0, hx, hy, hz, r, 0, 0, 0, kind]);
    for (const side of [-1, 1]) for (let b = 0; b < bays; b++) {
      const z0 = 2.4 - b * 1.2; add(side * 1.36, 1.30, z0, .24, 1.32, .016, 0); if (b < bays - 1) for (let k = 0; k < 7; k++) add(side * 1.36, .10 + k * .41, z0 - .6, .24, .012, .6, 0);
      if (b < bays - 1) for (let k = 0; k < 6; k++) { let z = z0 - .03; const far = b > 13; while (z > z0 - 1.17) { const w = (far ? .040 : .018) + R() * (far ? .03 : .022), h = .130 + R() * .042; if (R() < .045) { z -= w * 3; continue; } add(side * (1.24 + R() * .035), .115 + k * .41 + h, z - w, .15, h, w * .92, 1); z -= w * 2; } }
    }
    for (let k = 0; k < 13; k++) add(0, 2.97, -1.2 - 2.4 * k + 2.4 * 0, .055, .012, .78, 2);
    add(0, 3.10, -12, 3, .05, 17, 0, .5); this.cpu = Kit.pack(B);
  },
  programs: () => ({ gloss: [`layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 P;void main(){P=vec3(aP.x*3.,0.,-12.-aP.y*17.);gl_Position=uVP*vec4(P,1);}`,
     `in vec3 P;out vec4 o;uniform vec3 uCam;uniform float uOn;void main(){vec3 V=normalize(uCam-P);float f=pow(1.-V.y,3.);float k0=floor((-P.z-1.2)/2.4+.5);float l=0.;for(float j=-1.;j<2.;j++){float k=k0+j;if(k<0.)continue;float on=smoothstep(0.,.18,uOn-k*.16-.25*h21(vec2(k,2.)));vec3 d=vec3(0.,2.95,-1.2-2.4*k)-P;l+=on/(1.+dot(d,d)*.5);}
      float g=.7+.4*vnoise(P*vec3(14.,1.,3.));float jn=smoothstep(.0,.006+fwidth(P.x),abs(fract(P.z/.6)-.5)*.6);o=vec4(SILVER*l*.055*g*mix(1.,.6,1.-jn),mix(.88,.45,f));}`] }),
  upload(P) { this.g = { P }; },
  draw(s, t, cam, intro, enter) {
    const { P } = this.g, u = { uTime: t, uQ: [enter * .55, .35 * smooth(.3, .9, s) + .45 * smooth(1.4, 1.95, s), 0, 0] }; Kit.back(P, cam, [.5, .5, 0, 3], t);
    Kit.boxes(P, cam, this.cpu, 1, { ...u, uMirror: 1 }); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); P.gloss.use({ uVP: cam.vp, uCam: cam.eye, uOn: enter * .55 }); Kit.quad.drawMany(new Float32Array(8), 1); gl.disable(gl.BLEND);
    Kit.boxes(P, cam, this.cpu, 1, u);
    const out = smooth(.35, .8, s), gone = 1 - smooth(1.12, 1.4, s);
    if (out * gone > .01) {
      const x = mix(1.3, FILM_AT[0], out), at = [x, FILM_AT[1] + .03 * Math.sin(t * .6), FILM_AT[2]], S4 = .40;
      Kit.glows(P, cam, [[at[0], at[1], at[2] - .05, 1.15, 0, .16 * out * gone, .01, 0]]);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); P.slice.use({ uVol: Scene1.g.vol, uE: [VOL.ex, VOL.ey, VOL.ez], uLes: LESION.p, uLesR: LESION.r, uTime: t, uVP: cam.vp, uCam: cam.eye, uS: S4, uFog: .001, uGhost: 0 });
      Scene1.g.slice.drawMany(new Float32Array([...at, LESION.p[2], .2, .97 * out * gone, .95, smooth(.8, 1, s) * .9]), 1); gl.blendFunc(gl.ONE, gl.ONE); Kit.boxes(P, cam, [[...at, 0, .47, .35, .004, 0, .85 * out * gone, 1, 1, 0]], 0); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    const d = smooth(1.4, 1.95, s); if (d > .01) {
      const solid = [], ghost = []; DOCS.forEach((q, i) => { const k = smooth(i * .13, i * .13 + .5, d), at = [mix(Math.sign(q.x) * 1.25, q.x, k), 1.62 + .012 * Math.sin(t * .7 + i * 2), q.z, 0, .175, .245, .008, .13 + i * .21]; (q.solid ? solid : ghost).push([...at, q.solid ? 1 : .95 * k, q.amber || 0, q.solid ? 0 : 1, 3]); });
      Kit.boxes(P, cam, solid, 1, u); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); Kit.boxes(P, cam, ghost, 0); gl.depthMask(true); gl.disable(gl.BLEND);
      Kit.glows(P, cam, DOCS.filter(q => q.solid).map(q => [q.x, 1.62, q.z - .05, .55, 0, .10 * d, .01, 0]));
    }
    Kit.dust(P, cam, t, .8, [4, 3, 7]);
  },
  labels(s) { const a = smooth(1.93, 2, s); return DOCS.map((q, i) => ({ id: 'd' + i, text: innerWidth < 620 ? q.c : q.a + '\n' + q.b, pos: [q.x, 1.62 - .315, q.z], a, mid: true, amber: !!q.amber, plain: true })); }
};

/* ============================================================
   Scene 5: The law
      A stone hall. Each gate carries the section of the Privacy Act that guards it.
   ============================================================ */
const G2 = -11.5;
const Scene5 = {
  name: 'The law', exit: 'crack', sound: 'hall', shade: () => .98,
  beats: [
    { h: 'The Privacy Act, 2075 makes a person\u2019s health private.', src: 'Privacy Act, 2075, ss. 3(1), 11(2)(b)', move: 0,
      note: 'The law here is the Privacy Act, 2075. It makes a person\u2019s physical and mental condition private, and it treats medical reports as personal documents.' },
    { h: 'Research is allowed, with each patient\u2019s consent.', p: 'The patient must be told the purpose, the method and the protection.', src: 'Privacy Act, 2075, ss. 12(2), 23(2) to (4)', move: 7,
      note: 'Section 12 requires consent to collect personal data. Section 23 allows collection for research, but only with consent, and only after the person is told the purpose, the method and the protection.' },
    { h: 'Public bodies may not process health data. Research is no exception.', p: 'The exceptions are health care, public health, and what people publish themselves.', src: 'Privacy Act, 2075, ss. 27(1) to (3)', move: 7,
      note: 'Section 27 is harder. A public body may not process sensitive information, and health is on that list. The exceptions cover health care and public health. Research is not there. So a public hospital or university may be blocked.' },
    { h: 'There is one way around: a consent waiver from an ethics committee.', src: 'NHRC, National Ethical Guidelines, 2022, Sec. 5.8', move: 6,
      note: 'There is one way around. The Nepal Health Research Council\u2019s guidelines let an ethics committee waive consent, for example for anonymised, retrospective scans.' },
    { h: 'So the answer is yes, with consent. Without it, only through a guideline.', move: 6.5,
      note: 'So the answer is yes, with each patient\u2019s consent. Without consent, only through a waiver. And that waiver rests on guidelines, not on the Act.' }
  ],
  camera: spline([{ s: 0, p: [-1.7, 1.25, 9.2], t: [.1, 3.15, 0], f: 46, sh: .40 }, { s: .55, p: [-1.1, 1.3, 7.4], t: [.1, 2.7, 0], f: 45, sh: .58 }, { s: 1, p: [-.75, 1.4, 6.3], t: [.15, 2.35, 0], f: 45, sh: .74 }, { s: 1.4, p: [0, 1.4, .2], t: [0, 1.9, -6], f: 50, sh: .1 },
    { s: 2, p: [-1.0, 1.15, -4.9], t: [.1, 2.62, G2], f: 49, sh: .56, r: .01 }, { s: 2.6, p: [.6, 1.3, -6.6], t: [2.2, 1.5, G2], f: 40, sh: .4 }, { s: 3, p: [1.1, 1.35, -7.3], t: [3.0, 1.32, G2], f: 38, sh: .56 }, { s: 3.5, p: [.2, 3.2, -4.8], t: [1.0, 1.2, G2], f: 42, sh: .5 }, { s: 4, p: [-1.3, 4.6, -2.7], t: [1.0, .55, G2], f: 42, sh: .46, r: -.012 }]),
  g: null, cpu: null,
  async prepare() {
    const B = [], R = rng(5), add = (x, y, z, hx, hy, hz, kind = 0) => B.push([x, y, z, 0, hx, hy, hz, R(), 0, 0, 0, kind]);
    for (const [z, side] of [[0, 0], [G2, 1]]) {
      add(-4.1, 4.5, z, 3, 4.5, .55); if (side) { add(1.85, 4.5, z, .75, 4.5, .55); add(5.25, 4.5, z, 1.85, 4.5, .55); add(3.0, 5.45, z, .40, 3.55, .55); } else add(4.1, 4.5, z, 3, 4.5, .55);
      add(0, 6.3, z, 1.1, 2.7, .55); for (const sx of [-1, 1]) add(sx * 1.24, 1.86, z + .58, .15, 1.86, .10, 1); add(0, 3.86, z + .60, 1.52, .16, .14, 1); add(0, .05, z + .85, 1.6, .05, .34, 1);
      if (side) { for (const x of [2.55, 3.45]) add(x, .98, z + .57, .055, .98, .06, 1); add(3, 2.0, z + .57, .52, .055, .07, 1); }
    }
    for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) { const z = 7.2 - i * 2.35; if (Math.abs(z) < 1 || Math.abs(z - G2) < 1) continue; add(sx * 4.5, 4.5, z, .40, 4.5, .40, 1); add(sx * 4.5, .22, z, .56, .22, .56, 1); add(sx * 4.5, 8.2, z, .60, .25, .60, 1); }
    for (const sx of [-1, 1]) add(sx * 7.2, 4.5, -4, .3, 4.5, 14); add(0, 4.5, G2 - 6, 7, 4.5, .3); add(0, 9.1, -4, 7.4, .2, 14);
    this.cpu = B;
  },
  programs: () => ({ slab: [`layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 P;void main(){P=vec3(aP.x*7.2,0.,-4.-aP.y*14.);gl_Position=uVP*vec4(P,1);}`,
    `in vec3 P;out vec4 o;uniform vec3 uCam;uniform vec4 uQ,uQ2;void main(){vec3 V=normalize(uCam-P);float f=pow(1.-V.y,3.5);float g=.62+.5*vnoise(P*vec3(2.3,1.,2.3))+.2*vnoise(P*11.);vec2 j=abs(fract(P.xz/vec2(1.6,1.6)+.5)-.5)*1.6;float jn=smoothstep(.0,.010+fwidth(P.x),min(j.x,j.y));
     vec3 c=SILVER*.0045;float in_=smoothstep(-.4,.5,P.z);                                             // light through gate one falls outwards as a wedge
     float w=uQ.x*(1.08+max(P.z,0.)*.34);float wedge=smoothstep(w+.10+P.z*.05,w-.05,abs(P.x))*in_*exp(-max(P.z,0.)*.30);c+=SILVER*uQ.x*wedge*.16;
     float z2=P.z-uQ2.y-.55;float sd=smoothstep(.40+z2*.24,.28+z2*.22,abs(P.x-3.))*step(0.,z2)*exp(-z2*.55);c+=SILVER*uQ.z*sd*.22;
     float am=step(0.,z2)*exp(-z2*2.3)*smoothstep(1.25,.95,abs(P.x))+step(0.,z2)*smoothstep(.10+z2*.09,.0,abs(P.x))*exp(-z2*.9)*.6;c+=AMBER*uQ.y*am*.20;
     float d=length(P-uCam);o=vec4(c*g*mix(.4,1.,jn)*exp(-d*d*.0014),mix(.90,.42,f));}`] }),
  upload(P) {
    const say = (w, h, d) => Kit.textTexture(w, h, d);
    this.g = { P, title: say(2048, 512, (x, w, h) => { x.font = '400 190px "Deck Devanagari","Kohinoor Devanagari","Noto Sans Devanagari",serif'; x.fillText('\u0935\u0948\u092f\u0915\u094d\u0924\u093f\u0915 \u0917\u094b\u092a\u0928\u0940\u092f\u0924\u093e \u0938\u092e\u094d\u092c\u0928\u094d\u0927\u0940 \u0910\u0928, \u0968\u0966\u096d\u096b', w / 2, 170, w - 60); x.font = '300 118px "Deck Serif",Georgia,serif'; x.fillText('The Privacy Act, 2075', w / 2, 390); }),
      a: say(512, 256, (x, w, h) => { x.font = '300 170px "Deck Serif",Georgia,serif'; x.fillText('12(2)', w / 2, h / 2 + 6); }), b: say(512, 256, (x, w, h) => { x.font = '300 170px "Deck Serif",Georgia,serif'; x.fillText('27(1)', w / 2, h / 2 + 6); }) };
  },
  draw(s, t, cam, intro, enter) {
    const { P, title, a, b } = this.g, e = smooth(0, 3, enter), open = smooth(.42, .98, s), seam = smooth(1.45, 1.9, s) * (1 - .35 * smooth(2.4, 3, s)) * (.88 + .12 * Math.sin(t * .9)), side = smooth(2.35, 2.85, s);
    const L = this.cpu.slice(), R0 = .5; for (const sx of [-1, 1]) { L.push([sx * (.555 + 1.06 * open), 1.85, -.05, 0, .55, 1.85, .07, R0, 0, 0, 0, 2], [sx * .555, 1.85, G2 - .05, 0, .546, 1.84, .07, R0 + sx * .1, 0, 0, 0, 2]); }
    const u = { uTime: t, uQ: [open * e, seam, side, 0], uQ2: [.55, G2 + .10, 0, 0] }; Kit.back(P, cam, [.5, .5, 0, 3], t); const D = Kit.pack(L);
    Kit.boxes(P, cam, D, 2, { ...u, uMirror: 1, uFade: .15 + .85 * e }); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); P.slab.use({ uVP: cam.vp, uCam: cam.eye, ...u }); Kit.quad.drawMany(new Float32Array(8), 1); gl.disable(gl.BLEND);
    Kit.boxes(P, cam, D, 2, { ...u, uFade: .15 + .85 * e });
    // what lies behind the gates
    if (cam.eye[2] > .2) { const k = open * e; Kit.glows(P, cam, [[0, 1.75, -1.6, 2.5, 0, .55 * k, .01, 0]]); }
    const sl = []; if (seam > .01) { for (let i = 0; i < 9; i++) sl.push([0, .2 + i * .42, G2 + .03, .42, 1, .17 * seam, .05, 0]); } if (side > .01) sl.push([3, 1.0, G2 - .5, 1.5, 0, .85 * side, .01, 0], [3, 1.0, G2 + .1, 1.0, 0, .12 * side, .01, 0]); Kit.glows(P, cam, sl);
    if (seam > .01) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); Kit.boxes(P, cam, [[0, 1.85, G2 + .03, 0, .010, 1.84, .004, 0, .85 * seam, 1, 0, 0]], 0); gl.disable(gl.BLEND); }
    Kit.words(P, cam, title, [0, 5.42, .565], [2.75, 0, 0], [0, .6875, 0], 1.5 * e * (1 - .45 * smooth(.5, 1, s)), 1); Kit.words(P, cam, a, [0, 4.40, .565], [.74, 0, 0], [0, .37, 0], 1.6 * smooth(.25, .85, s), 1); Kit.words(P, cam, b, [0, 4.62, G2 + .565], [1.02, 0, 0], [0, .51, 0], seam, 1, 1);
    Kit.dust(P, cam, t, .75);
  },
  labels(s) { const a = smooth(2.92, 3, s); return [{ id: 'w', text: 'Consent waiver', pos: [3.0, 2.28, G2 + .6], a: a, mid: true }, { id: 'x', text: 'Section 27(1)', pos: [0, 4.16, G2 + .6], a: smooth(3.92, 4, s) * 0, amber: true }]; }
};

/* ============================================================
   Scene 6: The gap
      A Nepali suspension bridge over a gorge. The cables are guidelines. Six stretches of deck are missing.
   ============================================================ */
const BR = { z0: 8.4, z1: -12.4, n: 122, y: z => { const u = (z + 2) / 10.4; return -1.15 * (1 - u * u); }, sway: (z, t) => { const u = Math.cos((z + 2) / 10.4 * 1.5708); return u * (.07 * Math.sin(t * .55) + .03 * Math.sin(t * 1.13 + z * .3)); } };
const GAPS = [[12, 'Legal basis'], [31, 'Ethics review'], [50, 'De-identification'], [69, 'Accountability'], [88, 'Reuse for AI'], [107, 'Coordination']];
const BODIES = [{ p: [3.0, 9.9], a: 'MoCIT', b: 'AI policy' }, { p: [-5.0, 10.9], a: 'MoHP', b: 'digital health' }, { p: [3.0, -14.1], a: 'NHRC', b: 'research ethics' }, { p: [-5.0, -15.1], a: 'District Courts', b: 'complaints' }];
const GORGE = { h(x, z) {
  const e1 = 8.9 + (noise3(x * .55, 3, 1) - .5) * 2.0 * smooth(.6, 3, Math.abs(x)), e2 = -12.9 - (noise3(x * .55, 8, 1) - .5) * 2.0 * smooth(.6, 3, Math.abs(x)), d = Math.min(e1 - z, z - e2);          // how far out over the gorge
  const rock = fbm(x * .5, z * .3, 2, 4) - .45; if (d > 0) return -.10 - 13 * smooth(0, 3.4, d + rock * .8) - rock * 1.6 * smooth(.1, 1.5, d);
  const back = -d; return -.10 + (z < 0 ? .52 : .30) * Math.max(0, back - 2.2) * (1 + ridged(x * .16 + 3, z * .16, 4) * 1.5) + rock * .8 * smooth(.8, 3, back) + .30 * smooth(1.5, 6, Math.abs(x)) * back * .35; } };
const Scene6 = {
  name: 'The gap', wide: s => 1.45 + .33 * smooth(1.5, 1.95, s), exit: 'light', sound: 'gorge', shade: s => .90,
  beats: [
    { h: 'That waiver rests on guidelines, not on law.', p: 'The Act never mentions anonymised data.', src: 'Privacy Act, 2075; NHRC, 2022', move: 0,
      note: 'And that is the gap. We are crossing on guidelines. The Act never mentions anonymised data, so the waiver has no footing in the law.' },
    { h: 'Six OECD elements.\nSix gaps.', src: 'OECD, 2016', move: 8,
      note: 'I checked six OECD elements, and each one has a gap. Consent is the only legal basis. Ethics review exists only in guidelines. Anonymised data is not defined. Some breaches are not listed as offences. No rules cover AI models. And there is no single process for health data.' },
    { h: 'Four bodies share the field. No regulator connects them.', src: 'Privacy Act, 2075; MoCIT, 2025; NHRC, 2022', move: 7,
      note: 'Responsibility is also split. One ministry owns AI policy, another leads digital health, the NHRC controls ethics, and the courts hear complaints. There is no regulator, so no single body can say how health data may be used for research.' }
  ],
  camera: spline([{ s: 0, p: [.05, 1.30, 8.1], t: [-.05, -.70, -3.2], f: 46, sh: .34 }, { s: .4, p: [1.9, 2.3, 9.4], t: [-.1, -1.0, -2.4], f: 42, sh: .36 }, { s: 1, p: [6.3, 4.9, 13.8], t: [-.2, -2.35, -1.9], f: 36, sh: .72, r: -.012 }, { s: 1.5, p: [16.2, 5.6, 8.4], t: [0, -2.6, -1.7], f: 40, sh: .15 }, { s: 2, p: [21.4, 3.4, -2.2], t: [0, -2.9, -2.1], f: 47, sh: 0, r: .006 }]),
  g: null, cpu: null,
  async prepare(tick) {
    const land = Kit.terrain((x, z) => [GORGE.h(x, z), 0], -26, 26, -36, 20, 210, 230); tick(.8); const cable = [];
    for (const [x, y] of [[-.46, .02], [.46, .02], [-.52, .86], [.52, .86]]) { const pts = []; for (let i = 0; i <= 60; i++) { const z = mix(BR.z0 + .5, BR.z1 - .5, i / 60); pts.push([x, BR.y(clamp(z, BR.z1, BR.z0)) + y, z, y > .5 ? .022 : .017, 0]); } cable.push({ kind: 0, pts }); }
    this.cpu = { land, cable: tubes(cable, 6) };
  },
  programs: () => ({
    gorge: [`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;uniform mat4 uVP;out vec3 P,N;void main(){P=aP;N=aN;gl_Position=uVP*vec4(aP,1);}`,
     `in vec3 P,N;out vec4 o;uniform vec3 uCam,uB0,uB1,uB2,uB3;uniform float uLamp;void main(){vec3 n=normalize(N+vec3(vnoise(P*5.)-.5,0.,vnoise(P*5.+9.)-.5)*.55);float m=max(dot(n,normalize(vec3(-.45,.75,-.35))),0.);
      float y=P.y*2.6,w=fwidth(y);float l=smoothstep(w*1.4+.01,w*.4,abs(fract(y)-.5))*sat(1.2-w*2.);float g=vnoise(P*vec3(1.6,4.,1.6))*.6+vnoise(P*9.)*.4;
      vec3 c=SILVER*(m*.20*(.4+g)+l*.045*(.4+n.y)+.008);vec3 B[4]=vec3[4](uB0,uB1,uB2,uB3);for(int i=0;i<4;i++){vec3 d=B[i]-P;float q=dot(d,d);c+=SILVER*uLamp*max(dot(n,normalize(d)),0.)*.16/(q*.5+.25);}
      float d=length(P-uCam);float fog=exp(-d*d*.0006);float deep=smoothstep(-1.5,-9.,P.y);o=vec4(mix(vec3(.0085,.0098,.0118),c,fog*(1.-deep*.85)),1);}`],
    rope: [`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;uniform mat4 uVP;uniform float uTime;out vec3 P,N;void main(){P=aP;N=aN;float u=cos((aP.z+2.)/10.4*1.5708);u=max(u,0.);P.x+=u*(.07*sin(uTime*.55)+.03*sin(uTime*1.13+aP.z*.3));gl_Position=uVP*vec4(P,1);}`,
     `in vec3 P,N;out vec4 o;uniform vec3 uCam;void main(){vec3 n=normalize(N);float m=max(dot(n,normalize(vec3(-.45,.75,-.35))),0.);float d=length(P-uCam);o=vec4(SILVER*(.05+.42*m)*exp(-d*d*.0022),1);}`]
  }),
  upload(P) { this.g = { P, land: new Mesh(this.cpu.land), rope: new Mesh(this.cpu.cable) }; },
  lamp: b => [b.p[0], GORGE.h(...b.p) + 1.55, b.p[1]],
  draw(s, t, cam, intro, enter) {
    const { P, land, rope } = this.g, fall = smooth(.18, .92, s), lamp = smooth(1.35, 1.9, s), Lp = BODIES.map(this.lamp);
    Kit.back(P, cam, [.34, .86, .034, 1.6], t); P.gorge.use({ uVP: cam.vp, uCam: cam.eye, uB0: Lp[0], uB1: Lp[1], uB2: Lp[2], uB3: Lp[3], uLamp: lamp }); land.draw(); P.rope.use({ uVP: cam.vp, uCam: cam.eye, uTime: t }); rope.draw();
    const solid = [], ghost = [];
    for (let i = 0; i < BR.n; i++) {
      const z = mix(BR.z0, BR.z1, (i + .5) / BR.n), y = BR.y(z), x = BR.sway(z, t), g = GAPS.findIndex(q => Math.abs(q[0] - i) <= 3), r = hash3(i, 3, 3), tilt = Math.atan(2 * 1.15 * (z + 2) / (10.4 * 10.4)) * -1;
      if (g < 0) { solid.push([x + (r - .5) * .03, y, z, tilt, .43, .016, .073, r, 0, 0, 0, 0]); continue; }
      const k = clamp((fall - g * .13 - Math.abs(GAPS[g][0] - i) * .012) / .24); if (k < 1) solid.push([x, y - 7 * k * k, z, tilt + k * (r - .5) * 9, .43, .016, .073, r, 0, 0, 0, 0]);
      const on = smooth(.35, .9, k); if (on > .01) ghost.push([x, y, z, tilt, .43, .016, .073, r, on * (s > 1.05 ? 1 - .55 * smooth(1.1, 1.6, s) : 1), 1, 1, 0]);
    }
    for (let i = 0; i <= 40; i++) { const z = mix(BR.z0, BR.z1, i / 40), y = BR.y(z), x = BR.sway(z, t); for (const sx of [-1, 1]) solid.push([x + sx * .49, y + .44, z, 0, .006, .42, .006, .3, 0, 0, 0, 0]); }
    for (const z of [BR.z0 + .25, BR.z1 - .25]) for (const sx of [-1, 1]) solid.push([sx * .60, .62, z, 0, .085, .92, .085, .4, 0, 0, 0, 0]); for (const z of [BR.z0 + .25, BR.z1 - .25]) solid.push([0, 1.56, z, 0, .74, .055, .07, .2, 0, 0, 0, 0]);
    Lp.forEach((p, i) => solid.push([p[0], p[1] - .85, p[2], 0, .04, .85, .04, i * .2, 0, 0, 0, 0]));
    Kit.boxes(P, cam, solid, 3, { uTime: t }); if (ghost.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); Kit.boxes(P, cam, ghost, 0); gl.depthMask(true); gl.disable(gl.BLEND); }
    for (let k = 0; k < 5; k++) Kit.mist(P, cam, [0, -8.2 + k * 1.15, -3, k * 7], [26, 24], .34 - k * .035, t, [.115, .130, .145], .16 + k * .02);
    if (lamp > .01) Kit.glows(P, cam, Lp.map(p => [...p, 1.5, 0, .85 * lamp, .07, 0]));
    Kit.mark(P, cam, [0, 1.9, -2.2], 1.7, lamp > .5 ? smooth(.5, 1, lamp) : 0);
    Kit.dust(P, cam, t, .5);
  },
  labels(s, t) {
    const a = smooth(.95, 1, s) * (1 - smooth(1.04, 1.2, s)), b = smooth(1.93, 2, s);
    return [...GAPS.map(([i, x], k) => { const z = mix(BR.z0, BR.z1, (i + .5) / BR.n); return { id: 'g' + k, text: x, pos: [.62, BR.y(z) - .10, z], a, amber: true }; }), ...BODIES.map((q, k) => ({ id: 'b' + k, text: q.a + '\n' + q.b, pos: V.add(this.lamp(q), [0, .62, 0]), a: b, mid: true, plain: true })), { id: 'r', text: 'No regulator', pos: [0, 3.75, -2.2], a: b, amber: true, mid: true }];
  }
};

/* ============================================================
   Scene 7: The pass
      A stone path up a Himalayan ridge at first light. Silver lanterns mark today's route, amber ones what should change.
   ============================================================ */
const RIDGE = {
  xc: z => 1.5 * Math.sin(z * .17 + .6) + .5 * Math.sin(z * .41), top: z => .15 + 4.6 * smooth(12, -27, z) - 1.4 * smooth(-27, -34, z) + .12 * Math.sin(z * .9),
  peaks: [[-15, -46, 15, 17], [8, -50, 14, 15], [22, -43, 11, 14], [-30, -54, 14, 18], [-3, -66, 19, 21], [34, -60, 15, 18], [16, -68, 16, 17], [-22, -36, 7.5, 12]],
  near(x, z) { const r = Math.abs(x - this.xc(z)), rk = fbm(x * .7, 2, z * .7, 4) - .45; return this.top(z) - .55 * Math.max(0, r - .32) - .85 * Math.pow(Math.max(0, r - .9), 1.15) + rk * 1.1 * smooth(.35, 2.2, r) + ridged(x * .35, z * .35, 3) * .9 * smooth(.7, 3, r); },
  h(x, z) { let m = -9; for (const [px, pz, ph, pr] of this.peaks) { const d = Math.sqrt(Math.pow(x - px, 2) + Math.pow((z - pz) * .9, 2) + .9) / pr; if (d < 1.25) m = Math.max(m, -5 + (ph + 5) * Math.pow(Math.max(0, 1 - d * .8), 1.35) * (.60 + .75 * ridged(x * .11 + px, z * .11, 5))); } const n = this.near(x, z); return smax(n, m, .5); }
};
const spot = z => [RIDGE.xc(z), RIDGE.near(RIDGE.xc(z), z), z];
const TODAY = [[5.3, 'Ethics approval'], [3.1, 'Hospital permission'], [.7, 'Consent or a waiver'], [-2.0, 'GPUs inside Nepal'], [-5.0, 'Five years of secure storage']];
const FIXES = [[-9.0, 'A data protection act'], [-12.6, 'Research in s. 27(3)'], [-16.4, 'Anonymised data defined'], [-20.4, 'AI rules in NHRC guidelines'], [-24.8, 'One national imaging repository']];
const Scene7 = {
  name: 'The pass', sound: 'dawn', shade: s => .86 + .1 * smooth(1.2, 2, s), dim: s => 1 - .70 * smooth(2.35, 3, s),
  beats: [
    { h: 'Today there is a safe path.', src: 'NHRC, 2022, Secs. 3 to 6', move: 0,
      note: 'Until this changes, there is still a safe path for my thesis. Ethics approval. Written permission from the hospital. Consent, or an approved waiver. Training on university GPUs inside Nepal, so no scan leaves the country. And secure storage for at least five years.' },
    { h: 'Five changes would make it a road.', move: 7.5,
      note: 'And five changes would turn this path into a road. A data protection act with an independent authority. Research added to section 27. A legal definition of anonymised data. An AI annex to the NHRC guidelines. And one national imaging repository.' },
    { h: 'Nepal does not forbid this research. No single law clearly permits it.', move: 8,
      note: 'To conclude: Nepal does not forbid AI research on MRI data, but no single law clearly permits it. Close these gaps, and the next small lesion has a better chance of being found in time.' },
    { h: 'Thank you.', refs: true, move: 5, note: 'Thank you for watching. The slides and the sources are on the project page.' }
  ],
  camera: null, g: null, cpu: null,
  async prepare(tick) {
    const land = Kit.terrain((x, z) => [RIDGE.h(x, z), 0], -44, 44, -74, 13, 270, 300, u => 1 - Math.pow(1 - u, 1.75)); tick(.9); const st = [], R = rng(77);
    for (let i = 0; i < 96; i++) { const z = 9.6 - i * .385, p = spot(z); st.push([p[0] + (R() - .5) * .10, p[1] + .012, z, (R() - .5) * .08, .20 + R() * .08, .028, .125 + R() * .03, R(), 0, 0, 0, 0]); }
    this.cpu = { land, st }; const S0 = spot(8.6), S1 = spot(-3.4);
    this.camera = spline([{ s: 0, p: [S0[0] + 1.35, S0[1] + 1.75, 10.2], t: V.add(spot(-1.2), [-.15, .25, 0]), f: 42, sh: .30 }, { s: .5, p: [S1[0] + 1.6, S1[1] + 2.0, 1.2], t: V.add(spot(-12), [.0, .5, 0]), f: 42, sh: .3 }, { s: 1, p: V.add(S1, [2.5, 2.1, 0]), t: V.add(spot(-16.5), [.2, .35, 0]), f: 40, sh: .46, r: .01 },
      { s: 1.5, p: V.add(spot(-8), [2.0, 4.2, 0]), t: [-1, 6.0, -40], f: 44, sh: .2 }, { s: 2, p: V.add(spot(-14), [1.2, 5.2, 0]), t: [-1.5, 7.4, -48], f: 46, sh: .12, r: -.01 }, { s: 3, p: V.add(spot(-17), [.6, 6.4, 0]), t: [-1.0, 8.6, -50], f: 46, sh: .05 }]); tick(1);
  },
  programs: () => ({
    sky: [FS_VERT, `in vec2 uv;out vec4 o;uniform vec3 uX,uY,uF;uniform vec4 uRay;uniform float uDawn,uTime;uniform vec3 uSun;
     void main(){vec2 n=uv*2.-1.-uRay.zw;vec3 d=normalize(uF+uX*n.x*uRay.x+uY*n.y*uRay.y);float h=max(d.y,0.);float s=max(dot(d,uSun),0.);
      vec3 c=mix(vec3(.030,.037,.046),vec3(.0030,.0038,.0055),smoothstep(0.,.42,h))*(1.+1.6*uDawn);c+=mix(AMBER,vec3(1.,.62,.32),.45)*uDawn*(.36*exp(-h*7.5)*(.35+.65*pow(s,2.))+.20*pow(s,10.));c+=vec3(.30,.36,.42)*uDawn*uDawn*.10*exp(-h*2.2);
      vec3 q=floor(d*230.);float r=h31(q);vec3 f=fract(d*230.)-.5;c+=SILVER*step(.9975,r)*smoothstep(.42,.0,length(f))*(.35+.65*fract(r*913.))*.55*(1.-uDawn)*smoothstep(.02,.2,h);o=vec4(c,1);}`],
    himal: [`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;uniform mat4 uVP;out vec3 P,N;void main(){P=aP;N=aN;gl_Position=uVP*vec4(aP,1);}`,
     `in vec3 P,N;out vec4 o;uniform vec3 uCam,uSun;uniform float uDawn,uTerm,uTime;uniform vec4 uA[5],uB[5];
      void main(){vec3 n=normalize(N+vec3(vnoise(P*3.1)-.5,0.,vnoise(P*3.1+9.)-.5)*.42+vec3(vnoise(P*11.)-.5,0.,vnoise(P*11.+4.)-.5)*.22);float snow=smoothstep(.42,.70,n.y+(vnoise(P*1.3)-.5)*.35+smoothstep(3.,9.,P.y)*.22);
       float alb=mix(.10+.10*vnoise(P*7.),.78,snow);float amb=.028+.030*max(n.y,0.);float moon=max(dot(n,normalize(vec3(-.5,.7,.25))),0.)*.055;
       float sun=max(dot(n,uSun),0.)*smoothstep(uTerm-1.6,uTerm+1.6,P.y);vec3 warm=mix(AMBER,vec3(1.,.66,.40),.30+.35*uDawn);
       vec3 c=alb*(SILVER*(amb+moon)*(1.+.9*uDawn)+warm*sun*1.25);
       for(int i=0;i<5;i++){vec3 d=uA[i].xyz-P;c+=SILVER*uA[i].w*alb*max(dot(n,normalize(d)),0.)*.085/(dot(d,d)*1.1+.07);d=uB[i].xyz-P;c+=AMBER*uB[i].w*alb*max(dot(n,normalize(d)),0.)*.16/(dot(d,d)*.8+.10);}
       float d=length(P-uCam);float sea=smoothstep(1.2,-3.2,P.y+(vnoise(vec3(P.xz*.25,uTime*.05))-.5)*1.6);float fog=1.-exp(-d*.0105-d*d*.00006);vec3 fc=mix(vec3(.018,.022,.028),mix(vec3(.10,.115,.135),warm*.24,.42),uDawn);
       c=mix(c,fc*(.8+.4*vnoise(P*.4)),max(fog*.80,sea*.96));o=vec4(c,1);}`]
  }),
  upload(P) { this.g = { P, land: new Mesh(this.cpu.land) }; },
  draw(s, t, cam, intro, enter) {
    const { P, land } = this.g, dawn = smooth(.35, 2.4, s), sun = V.norm([.78, .20 + .10 * dawn, -.30]), term = mix(17, 1.2, smooth(.15, 2.2, s)), e = clamp(enter / 3.4, 0, 1.2), up = smooth(.35, .95, s);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); P.sky.use({ uX: cam.right, uY: cam.up, uF: cam.fwd, uRay: cam.ray, uDawn: dawn, uTime: t, uSun: sun }); fullscreen(); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    const fade = 1 - .75 * smooth(1.3, 2, s), A = TODAY.map(([z], i) => [...V.add(spot(z), [.42, .34, 0]), smooth(i * .17, i * .17 + .2, e) * fade]), B = FIXES.map(([z], i) => [...V.add(spot(z), [.42, .40, 0]), smooth(i * .14, i * .14 + .4, up) * fade]);
    P.himal.use({ uVP: cam.vp, uCam: cam.eye, uSun: sun, uDawn: dawn, uTerm: term, uTime: t, uA: A.flat(), uB: B.flat() }); land.draw();
    const box = this.cpu.st.slice(); for (const q of [...A, ...B]) box.push([q[0], q[1] - .19, q[2], 0, .055, .19, .055, .4, 0, 0, 0, 0], [q[0], q[1] - .02, q[2], 0, .085, .012, .085, .6, 0, 0, 0, 0]); Kit.boxes(P, cam, box, 3, { uTime: t, uFade: 1 + dawn });
    Kit.glows(P, cam, [...A.map(q => [q[0], q[1] + .06, q[2], .52, 0, .85 * q[3], .13, 0]), ...B.map(q => [q[0], q[1] + .06, q[2], .85, 1, 1.0 * q[3], .10, 0])]);
    const tint = V.mix([.050, .060, .072], [.24, .21, .19], dawn); for (let k = 0; k < 4; k++) Kit.mist(P, cam, [0, -1.9 + k * .55, -26, k * 6], [44, 40], .42 - k * .06, t, tint, .085 + k * .015);
    Kit.dust(P, cam, t, .30);
  },
  labels(s, t, enter) {
    const a = (1 - smooth(.04, .22, s)), b = smooth(.94, 1, s) * (1 - smooth(1.04, 1.25, s));
    return [...TODAY.map(([z, x], i) => ({ id: 't' + i, text: x, pos: V.add(spot(z), [.58, .44, 0]), a: a * smooth(.6 + i * .5, 1.2 + i * .5, enter), plain: true })), ...FIXES.map(([z, x], i) => ({ id: 'f' + i, text: x, pos: V.add(spot(z), [i === 3 ? .22 : .62, .52, 0]), a: b, plain: true, left: i === 3 }))];
  }
};

/* ============================================================
   7. The running order. Scene 1 is built; the others are the storyboard.
   ============================================================ */
const SCENES = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7];
const PLACES = ['Down the bore of an MRI scanner, into one exam', 'A terraced valley at night, 843 homes', 'One scan, three safeguards and a network', 'A hospital film store at night', 'A stone hall with the Act\u2019s sections on its gates', 'A suspension bridge with six stretches missing', 'A ridge path in the Himalaya at first light'];
/* How long each beat should take, from its note at about 130 words a minute. Auto-play and the notes panel use it. */
for (const sc of SCENES) for (const B of sc.beats) { const n = B.note.replace(/\(.*?\)/g, '').trim().split(/\s+/).length; B.words = n; B.time = Math.max(B.move + 2, n / 2.17 + 1.6 + (B.wait || 0)); }
const TALK = SCENES.flatMap(q => q.beats).reduce((a, B) => a + B.time, 0);

/* ============================================================
   8. Sound: everything is synthesised here, no samples
   ============================================================ */
const Sound = {
  ctx: null, on: false, n: {},
  start() {
    if (this.ctx || !this.on) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(), out = c.createGain(), comp = c.createDynamicsCompressor(); out.gain.value = 0; out.connect(comp).connect(c.destination); this.out = out;
    const len = c.sampleRate * 3.6, ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const rev = c.createConvolver(); rev.buffer = ir; const wet = c.createGain(); wet.gain.value = .55; rev.connect(wet).connect(out); this.rev = rev;
    const nb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), nd = nb.getChannelData(0); let b = 0; for (let i = 0; i < nd.length; i++) { const w = Math.random() * 2 - 1; b = (b + .02 * w) / 1.02; nd[i] = b * 3.2; }
    this.noise = nb; const wn = c.createBuffer(1, c.sampleRate, c.sampleRate), wd = wn.getChannelData(0); for (let i = 0; i < wd.length; i++) wd[i] = Math.random() * 2 - 1; this.white = wn;
    const G = (v = 0, to = out) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const osc = (type, f, to, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(); return o; };
    const loop = (buf, to) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(to); s.start(); return s; };
    const filt = (type, f, q, to) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.connect(to); return x; };
    const N = this.n;
    // the room: mains hum and air
    N.room = G(); osc('sine', 50, N.room); osc('sine', 100.4, G(.35, N.room)); loop(nb, filt('lowpass', 220, .4, G(1.1, N.room)));
    // the gradient coils: a pulsed buzz inside the bore
    N.grad = G(); const gl_ = filt('lowpass', 820, 1.2, N.grad), gate = G(0, gl_); osc('sawtooth', 311, gate); osc('square', 156, G(.4, gate)); this.gate = gate; N.grad.connect(rev);
    // the open dark: a slow chord
    N.pad = G(); const pf = filt('lowpass', 460, .5, N.pad); this.voices = [[110, -5], [110, 6], [164.8, 3], [246.9, -4], [329.6, 5]].map(([f, d], i) => osc('triangle', f, G([.5, .5, .32, .16, .07][i], pf), d)); N.pad.connect(rev); this.pf = pf;
    // wind, for the valley, the gorge and the pass
    N.wind = G(); this.wf = filt('bandpass', 420, 1.1, N.wind); loop(nb, this.wf); N.wind.connect(rev);
    // air rushing past the camera
    N.rush = G(); this.rf = filt('bandpass', 300, .8, N.rush); loop(nb, this.rf);
    this.next = c.currentTime + .1; out.gain.setTargetAtTime(.8, c.currentTime, .8);
  },
  toggle() { this.on = !this.on; if (this.on) { if (!this.ctx) this.start(); else { this.ctx.resume(); this.out.gain.setTargetAtTime(.8, this.ctx.currentTime, .2); } } else if (this.ctx) this.out.gain.setTargetAtTime(0, this.ctx.currentTime, .12); return this.on; },
  hit(at, f, dur, vol, buf) {
    const c = this.ctx, g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .012); g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
    if (buf) { const s = c.createBufferSource(), q = c.createBiquadFilter(); s.buffer = buf; q.type = 'bandpass'; q.frequency.setValueAtTime(f, at); q.frequency.exponentialRampToValueAtTime(f * .6, at + dur); q.Q.value = 5; s.connect(q).connect(g); s.start(at, Math.random() * .5, dur + .05); }
    else { const o = c.createOscillator(); o.frequency.value = f; o.connect(g); o.start(at); o.stop(at + dur + .05); }
    g.connect(this.out); g.connect(this.rev);
  },
  found() { if (!this.ctx || !this.on) return; const t = this.ctx.currentTime; this.hit(t, 659.3, 4.5, .06); this.hit(t + .02, 987.8, 4, .035); this.hit(t + .03, 1318.5, 3, .015); this.hit(t, 82.4, 3, .16); },
  /* the sound of each transition */
  cut(type) {
    if (!this.ctx || !this.on) return; const t = this.ctx.currentTime, h = (d, f, l, v, w) => this.hit(t + d, f, l, v, w && this.white);
    if (type === 'slices') { for (let i = 0; i < 12; i++) h(i * .085, 900 + i * 160, .16, .07, 1); h(0, 55, 2.4, .22); }
    else if (type === 'embers') { for (let i = 0; i < 26; i++) h(Math.random() * 1.9, 1500 + Math.random() * 3000, .06, .04, 1); h(.1, 73, 2.6, .14); }
    else if (type === 'lid') { h(.05, 420, .9, .05, 1); h(1.05, 46, 2.4, .42); h(1.05, 240, .35, .16, 1); h(1.5, 300, 1.2, .04, 1); }
    else if (type === 'iris') { h(0, 98, 2.8, .16); h(.15, 147, 2.6, .10); h(.3, 700, 1.6, .05, 1); }
    else if (type === 'crack') { for (let i = 0; i < 7; i++) h(.15 + i * .09 + Math.random() * .05, 260 + Math.random() * 700, .22, .16, 1); h(.2, 41, 2.6, .40); }
    else { [220, 277.2, 329.6, 440].forEach((f, i) => h(i * .12, f, 3.6, .05)); h(0, 1200, 2.2, .04, 1); }
  },
  thud() { if (!this.ctx || !this.on) return; const t = this.ctx.currentTime; this.hit(t, 38, 2.8, .45); this.hit(t, 190, .4, .16, this.white); },
  /* a different room for every scene: hum, coil buzz, chord level, chord brightness, wind level, wind pitch, chord */
  rooms: {
    scanner: s => ({ room: .085 * (1 - .6 * smooth(.8, 1.3, s)), grad: .050 * smooth(.15, .5, s) * (1 - smooth(.9, 1.5, s)) + .007 * smooth(.9, 1, s) * (1 - smooth(1.4, 1.9, s)), pad: .10 * smooth(.8, 1.8, s), cut: 380 + 420 * smooth(2.5, 3, s), wind: 0, wf: 300, ch: [110, 110, 164.8, 246.9, 329.6] }),
    valley: s => ({ room: 0, grad: 0, pad: mix(.085, .045, smooth(.2, .9, s)) + .05 * smooth(2.4, 3, s), cut: mix(700, 300, smooth(.2, .9, s)) + 300 * smooth(2.4, 3, s), wind: .10 + .08 * smooth(.3, 1, s), wf: 260, ch: [98, 98, 146.8, 233.1, 293.7] }),
    network: s => ({ room: .02, grad: 0, pad: .075, cut: 620, wind: .015, wf: 900, ch: [130.8, 130.8, 196, 293.7, 392], ping: .030 * smooth(.2, .8, s) }),
    archive: () => ({ room: .10, grad: 0, pad: .030, cut: 260, wind: .03, wf: 160, ch: [87.3, 87.3, 130.8, 196, 261.6], tick: .03 }),
    hall: s => ({ room: .015, grad: 0, pad: .13, cut: 240 + 160 * smooth(.4, 1, s) - 120 * smooth(1.5, 2, s), wind: .05, wf: 120, ch: [73.4, 73.4, 110, 155.6, 220] }),
    gorge: s => ({ room: 0, grad: 0, pad: .045, cut: 300, wind: .34, wf: 330 + 90 * Math.sin(s * 3), ch: [82.4, 82.4, 123.5, 185, 246.9], creak: .05 }),
    dawn: s => ({ room: 0, grad: 0, pad: .09 + .07 * smooth(1, 2.2, s), cut: 420 + 1100 * smooth(.6, 2.4, s), wind: .13, wf: 520, ch: [110, 110, 164.8, 277.2, 329.6] })
  },
  update(kind, s, v) {
    const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime, set = (g, x, k = .5) => g.gain.setTargetAtTime(x, t, k), a = this.rooms[kind](s);
    set(this.n.room, a.room); set(this.n.grad, a.grad, .25); set(this.n.pad, a.pad, 1.2); this.pf.frequency.setTargetAtTime(a.cut, t, 1); set(this.n.wind, a.wind * (.75 + .25 * Math.sin(t * .41) + .2 * Math.sin(t * .97)), .8); this.wf.frequency.setTargetAtTime(a.wf * (1 + .25 * Math.sin(t * .29)), t, .8);
    this.voices.forEach((o, i) => o.frequency.setTargetAtTime(a.ch[i], t, .9));
    const sp = Math.min(1, Math.abs(v) * 2.6); set(this.n.rush, sp * .13, .18); this.rf.frequency.setTargetAtTime(180 + sp * 620, t, .2);
    while (this.next < t + .25) {            // small events on a clock: the scanner's chirp, the network's pulses, relays, creaking rope
      const n = this.next, step = this.stp = ((this.stp ?? -1) + 1) % 32;
      if (kind === 'scanner' && s < 1.25) { if (step % 8 === 0) this.hit(n, 1900, .13, .034 * (1 - smooth(.4, 1.2, s)), this.white); if (step % 8 === 3) this.hit(n, 1450, .16, .024 * (1 - smooth(.4, 1.2, s)), this.white); }
      if (a.ping > .001 && Math.random() < .55) this.hit(n, [523.3, 587.3, 784, 880, 1046.5, 1174.7][Math.random() * 6 | 0], .5, a.ping * (.3 + Math.random() * .7));
      if (a.tick && Math.random() < .02) this.hit(n, 2600, .05, a.tick, this.white); if (a.creak && Math.random() < .035) this.hit(n, 210 + Math.random() * 120, .5, a.creak, this.white);
      const g = this.gate.gain, on = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0][step % 16] && step < 28; g.setValueAtTime(on ? 1 : 0, n); g.linearRampToValueAtTime(0, n + .085); this.next += .13;
    }
    if (this.next < t) this.next = t;
  }
};

/* ============================================================
   9. The player: state, camera, drawing, adaptive resolution
   ============================================================ */
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { i: 0, b: 0, s: 0, v: 0, tween: null, tw0: 0, trans: null, born: 0, auto: false, autoAt: 0, notes: false, over: false, clock0: 0, scale: 1, msaa: true, ready: false, frozen: false };
let P = {}, targets = null, time = 0, last = 0;
const TR_TIME = 2.8;
const since = () => Math.max(0, time - (state.enterAt ?? -99));

function sizes() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(2, innerWidth), h = Math.max(2, innerHeight), cap = Math.min(1, Math.sqrt(3.7e6 / (w * h * dpr * dpr)));
  return { w: Math.round(w * dpr * cap), h: Math.round(h * dpr * cap) };
}
function allocate(w, h) {
  if (targets) targets.all.forEach(t => t.free());
  const sm = state.msaa ? Math.min(4, maxSamples) : 0, t = { w, h, a: makeSceneTarget(w, h, sm), mix: makeTarget(w, h), bloom: [] }; let bw = w, bh = h;
  for (let k = 0; k < 6 && Math.min(bw, bh) > 12; k++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); t.bloom.push(makeTarget(bw, bh)); }
  t.all = [t.a, t.mix, ...t.bloom]; t.b = null; targets = t;
}
function resize() {
  const z = sizes(); if (canvas.width !== z.w || canvas.height !== z.h) { canvas.width = z.w; canvas.height = z.h; }
  const w = Math.max(2, Math.round(z.w * state.scale)), h = Math.max(2, Math.round(z.h * state.scale));
  if (!targets || targets.w !== w || targets.h !== h) allocate(w, h);
}
/* Weak graphics card? Render fewer pixels, then drop the smoothing. Strong one? Climb back, carefully. */
const pace = {
  avg: 16, n: 0, good: 0, floor: .38, ceiling: 1, stuck: 0, futile: 0, before: 0, capped: false,
  add(ms) {
    if (ms > 250) return; this.avg += (ms - this.avg) * .08; if (this.capped) return; if (++this.n < 40) return;
    // three cuts with no gain at all: the display or the browser is setting the speed, so give the quality back
    if (this.before) { this.futile = this.avg > this.before * .95 ? this.futile + 1 : 0; this.before = 0; if (this.futile >= 3) { this.capped = true; state.scale = this.first; resize(); return; } }
    if (this.avg > 21.5 && this.stuck < 4) {
      const was = state.scale; this.first ??= was; this.before = this.avg; if (state.scale > this.floor + .01) { state.scale = Math.max(this.floor, state.scale * (this.avg > 40 ? .68 : .84)); if (this.tried) this.ceiling = Math.min(this.ceiling, was * .97); } else if (state.msaa) { state.msaa = false; targets.all.forEach(t => t.free()); targets = null; } else this.stuck++;
      this.n = 0; this.good = 0; this.tried = false; resize();
    } else if (this.avg < 17.6 && state.scale < this.ceiling - .02) { if (++this.good > 260) { state.scale = Math.min(this.ceiling, state.scale * 1.12); this.good = 0; this.n = 0; this.tried = true; resize(); } } else this.good = 0;
  }
};
function cameraFor(scene, s, t, w, h) {
  const k = scene.camera(s), asp = w / h, port = clamp((1.15 - asp) / .5), d = V.len(V.sub(k.t, k.p)), A = calm ? 0 : .010 * Math.min(d, 9) * (s < .95 && s > .3 ? .35 : 1);
  // drone drift: slow, never repeating
  const dr = (a, b, c) => Math.sin(t * a + c) * .6 + Math.sin(t * b + c * 2.3) * .4;
  const eye = V.add(k.p, [dr(.31, .173, 0) * A, dr(.27, .149, 2) * A * .8, dr(.21, .113, 4) * A]), target = V.add(k.t, [dr(.23, .137, 5) * A * .35, dr(.29, .161, 1) * A * .35, 0]);
  const fwd = V.norm(V.sub(target, eye)), roll = k.r + (calm ? 0 : dr(.19, .127, 3) * .006);
  let right = V.norm(V.cross(fwd, [0, 1, 0])), up = V.cross(right, fwd); up = V.norm(V.add(V.mul(up, Math.cos(roll)), V.mul(right, Math.sin(roll)))); right = V.cross(fwd, up);
  let f = k.f * Math.PI / 180; const fit = mix(1, 1.18, port); const ref = scene.wide ? scene.wide(s) : 1.45; if (asp < ref) f = 2 * Math.atan(Math.tan(f / 2) * Math.min(scene.wide ? 3.7 : 2.3, ref / asp) / fit * mix(1, .92, port));
  const vp = M4.mul(M4.persp(f, asp, .04, 90, mix(.40, 0, port) * k.sh * clamp((asp - .6) / 1.1, .35, 1), mix(.05, .24, port) * k.sh), M4.view(eye, fwd, up));
  const sx = mix(.40, 0, port) * k.sh * clamp((asp - .6) / 1.1, .35, 1), sy = mix(.05, .24, port) * k.sh, th = Math.tan(f / 2);
  return { eye, target, fwd, right, up, vp, asp, h, port, ray: [th * asp, th, sx, sy] };
}
function drawScene(i, s, t, target, intro, enter = 99) {
  const cam = cameraFor(SCENES[i], s, t, target.w, target.h); target.begin(); SCENES[i].draw(s, t, cam, intro, enter); target.end(); return cam;
}
function postprocess(src, w, h, dest, fade, shade, port) {
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); const B = targets.bloom; let from = src;
  B.forEach((b, k) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); P.down.use({ uS: from.tex, uPx: [1 / from.w, 1 / from.h], uFirst: k ? 0 : 1 }); fullscreen(); from = b; });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (let k = B.length - 1; k > 0; k--) { gl.bindFramebuffer(gl.FRAMEBUFFER, B[k - 1].fb); gl.viewport(0, 0, B[k - 1].w, B[k - 1].h); P.up.use({ uS: B[k].tex, uPx: [1 / B[k].w, 1 / B[k].h], uK: .82 }); fullscreen(); }
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, dest); gl.viewport(0, 0, w, h);
  P.final.use({ uS: src.tex, uBloom: B[0].tex, uRes: [w, h], uTime: time, uFade: fade, uShade: shade, uPort: port, uGrain: .062 }); fullscreen();
}
function render() {
  const T = targets, tr = state.trans, scene = SCENES[state.i], intro = state.intro ?? 1; let cam, src = { tex: T.a.tex, w: T.w, h: T.h }, shade = scene.shade(state.s);
  if (tr) {
    if (!T.b) { T.b = makeSceneTarget(T.w, T.h, state.msaa ? Math.min(4, maxSamples) : 0); T.all.push(T.b); }
    drawScene(tr.from, tr.s, time, T.b, 1); cam = drawScene(state.i, state.s, time, T.a, 1, since());
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, T.mix.fb); gl.viewport(0, 0, T.w, T.h);
    const back = tr.back, k = smooth(0, 1, tr.k) * .35 + tr.k * .65; P[tr.type].use({ uA: back ? T.a.tex : T.b.tex, uB: back ? T.b.tex : T.a.tex, uT: back ? 1 - k : k, uAsp: T.w / T.h }); fullscreen();
    src = T.mix; shade = mix(SCENES[tr.from].shade(tr.s), shade, tr.k);
  } else cam = drawScene(state.i, state.s, time, T.a, intro, since());
  postprocess(src, canvas.width, canvas.height, null, (state.fade ?? 1) * (scene.dim ? scene.dim(state.s) : 1), shade, cam.port); return cam;
}

/* ---------- words ---------- */
let capKey = '';
function caption() {
  const B = SCENES[state.i].beats[state.b], moving = state.tween, d = B.move || 1, el = moving ? time - state.tw0 : 99, show = state.trans ? state.trans.k > .6 : !moving || el > Math.min(d * .58, moving.T * .58);
  const key = show && state.ready && !state.over ? state.i + '-' + state.b : ''; if (key === capKey) return; capKey = key;
  const c = $('caption'); if (!key) { c.classList.remove('on'); $('refs').classList.remove('on'); return; }
  c.classList.remove('on'); c.classList.toggle('title', !!B.title); $('cap-h').textContent = B.h; $('cap-p').textContent = B.p || ''; $('cap-p').hidden = !B.p; $('cap-s').textContent = B.src || ''; $('cap-s').hidden = !B.src; $('refs').classList.toggle('on', !!B.refs); void c.offsetWidth; c.classList.add('on');
}
const labelEls = {};
function drawLabels(cam) {
  const seen = {}; if (!state.trans && !state.over) for (const l of SCENES[state.i].labels(state.s, time, since())) {
    if (l.a < .01) continue; const q = M4.point(cam.vp, l.pos); if (q[2] < .1) continue;
    const e = labelEls[l.id] ??= $('labels').appendChild(document.createElement('span')); seen[l.id] = 1; if (e.textContent !== l.text || e.vw !== innerWidth) { e.textContent = l.text; e.vw = innerWidth; e.wd = 0; }
    e.className = (l.amber ? 'amber ' : '') + (l.left ? 'left ' : '') + (l.mid ? 'mid ' : '') + (l.plain ? 'plain' : ''); e.style.opacity = l.a; e.wd ||= e.offsetWidth;
    let x = (q[0] * .5 + .5) * innerWidth; const lo = l.left ? e.wd : l.mid ? e.wd / 2 : 0; if (x > -60 && x < innerWidth + 60) x = clamp(x, lo + 10, innerWidth - 18 - (e.wd - lo));      // never cut off at the edge
    e.style.transform = `translate(${x.toFixed(1)}px,${((.5 - q[1] * .5) * innerHeight).toFixed(1)}px)`;
  }
  for (const id in labelEls) if (!seen[id]) labelEls[id].style.opacity = 0;
}
function chrome() {                       // notes, ticks, address
  const sc = SCENES[state.i], B = sc.beats[state.b];
  $('ticks').innerHTML = sc.beats.map((_, k) => `<i class="${k === state.b ? 'now' : k < state.b ? 'past' : ''}"></i>`).join(''); $('where').textContent = sc.name;
  $('note').textContent = B.note; let due = 0; SCENES.forEach((q, i) => q.beats.forEach((x, k) => { if (i < state.i || (i === state.i && k <= state.b)) due += x.time; })); const mm = x => `${x / 60 | 0}:${String(Math.round(x) % 60).padStart(2, '0')}`; $('note-due').textContent = `Finish this beat by ${mm(due)} of ${mm(TALK)}`; const nx = sc.beats[state.b + 1] || SCENES[state.i + 1]?.beats[0]; $('note-next').textContent = nx ? 'Next: ' + nx.h.replace('\n', ' ') : 'Last beat'; $('note-pos').textContent = `${sc.name}, beat ${state.b + 1} of ${sc.beats.length}`;
  const h = `s${state.i + 1}-b${state.b + 1}`; if (location.hash.slice(1) !== h) { try { location.hash = h; } catch (e) { /* some frames refuse */ } }
}

/* ---------- moving through the talk ---------- */
function go(i, b, how = {}) {
  if (!state.ready || i < 0 || i >= SCENES.length) return; b = clamp(b, 0, SCENES[i].beats.length - 1);
  if (state.trans) { state.trans = null; }
  if (i !== state.i) {
    const back = i < state.i, edge = SCENES[Math.min(i, state.i)];
    state.trans = how.cut || calm ? null : { from: state.i, s: state.s, t0: time, k: 0, back, type: edge.exit };
    if (state.trans) Sound.cut(edge.exit); state.enterAt = back || !state.trans || b > 0 ? -99 : time + .7; state.i = i; state.b = b; state.s = b; state.v = 0; state.tween = null; state.intro = 1;
  } else if (b !== state.b || how.cut) {
    const from = state.b, B = SCENES[i].beats, dur = B.slice(Math.min(from, b) + 1, Math.max(from, b) + 1).reduce((a, x) => a + x.move, 0);
    state.b = b;
    if (how.cut || calm) { state.s = b; state.v = 0; state.tween = null; }
    else { const span = Math.abs(b - state.s), T = clamp(dur * (b < from ? .62 : 1) * clamp(span / Math.max(1, Math.abs(b - from)), .55, 1), 1.6, 10); state.tween = glide(state.s, state.v, b, T); state.tween.T = T; state.tw0 = time; }
    const cue = (ci, cb, f, at) => { if (i === ci && b === cb && from < cb) setTimeout(() => state.i === ci && state.b === cb && f.call(Sound), state.tween ? state.tween.T * at * 1000 : 0); };
    cue(0, 3, Sound.found, .60); cue(2, 2, Sound.found, .66); cue(4, 2, Sound.thud, .62);
  }
  state.autoAt = time; if (!state.clock0 && (i || b)) state.clock0 = performance.now(); chrome();
}
function next() {
  if (state.over) return; if (state.trans) { state.trans = null; return; }
  if (state.b < SCENES[state.i].beats.length - 1) go(state.i, state.b + 1); else if (state.i < SCENES.length - 1) go(state.i + 1, 0); else setAuto(false);
}
function prev() { if (state.over) return; if (state.b > 0) go(state.i, state.b - 1); else if (state.i > 0) go(state.i - 1, SCENES[state.i - 1].beats.length - 1); }
function fromHash(cut) { const m = /^s(\d+)-b(\d+)$/.exec(location.hash.slice(1)); if (!m) return false; const i = clamp(+m[1] - 1, 0, SCENES.length - 1), b = +m[2] - 1; if (i === state.i && b === state.b && !cut) return true; go(i, b, { cut }); return true; }
function setAuto(on) { state.auto = on; state.autoAt = time; press('auto', on); if (on) say('Auto-play is on'); }
const press = (id, on) => $('b-' + id).setAttribute('aria-pressed', on);
let sayT; function say(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 2200); }
function toggleNotes() { state.notes = !state.notes; $('notes').hidden = !state.notes; document.body.classList.toggle('with-notes', state.notes); press('notes', state.notes); }
function toggleSound() { const on = Sound.toggle(); press('sound', on); $('b-sound').textContent = on ? 'Sound on' : 'Sound off'; say(on ? 'Sound is on' : 'Sound is off'); try { localStorage.setItem('deck-sound', on ? '1' : '0'); } catch (e) { /* private window */ } }
function toggleFull() {
  const d = document, e = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
  const f = e.requestFullscreen || e.webkitRequestFullscreen; if (!f) return say('This browser does not allow full screen here'); Promise.resolve(f.call(e)).catch(() => say('This frame does not allow full screen'));
}

/* ---------- overview: live stills of every built beat, and the plan for the rest ---------- */
const stills = {}; let stillsReady = false;
async function makeStills() {
  if (stillsReady) return; stillsReady = true; const w = 400, h = 225, px = new Uint8Array(w * h * 4), out = makeTarget(w, h, false);
  for (let i = 0; i < SCENES.length; i++) for (let b = 0; b < SCENES[i].beats.length; b++) {
    if (!state.over || !state.ready) { stillsReady = false; break; } const c = stills[i + '-' + b]; if (!c || c.done) continue; const keep = time;
    allocate(w, h); time = i === 0 && b === 2 ? 44 : 40; const cam = drawScene(i, b, time, targets.a, 1, 99); postprocess({ tex: targets.a.tex, w, h }, w, h, out.fb, 1.15 * (SCENES[i].dim ? SCENES[i].dim(b) : 1), 0, 0); time = keep;
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); const x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(im, 0, 0); c.done = true; await pause();
  }
  out.free(); resize();
}
function toggleOverview() {
  state.over = !state.over; press('over', state.over); document.body.classList.toggle('in-over', state.over); if (!state.over) { $('overview').hidden = true; return; }
  const L = $('board'); L.textContent = '';
  SCENES.forEach((sc, i) => {
    const li = document.createElement('li'), head = document.createElement('div'), h3 = document.createElement('h3'), p = document.createElement('p'), row = document.createElement('div'); head.className = 'what'; h3.textContent = sc.name; p.textContent = PLACES[i]; head.append(h3, p); row.className = 'stills';
    sc.beats.forEach((B, b) => {
      const bt = document.createElement('button'), s = document.createElement('span'); bt.type = 'button'; if (!stills[i + '-' + b]) { const c = stills[i + '-' + b] = document.createElement('canvas'); c.width = 400; c.height = 225; }
      s.textContent = B.h.replace('\n', ' '); bt.append(stills[i + '-' + b], s); if (state.i === i && state.b === b) bt.setAttribute('aria-current', 'true'); bt.onclick = e => { e.stopPropagation(); toggleOverview(); go(i, b, { cut: true }); }; row.append(bt);
    }); li.append(head, row); L.append(li);
  });
  $('overview').hidden = false; const now = L.querySelector('[aria-current]'); now.focus({ preventScroll: true }); now.scrollIntoView({ block: 'center' }); makeStills();
}

/* ---------- the loop ---------- */
function advance(dt) {
  time += dt;
  if (state.tween) { const q = state.tween(time - state.tw0); state.s = q.s; state.v = q.v; if (q.done) { state.tween = null; state.v = 0; } }
  if (state.trans) { state.trans.k = clamp((time - state.trans.t0) / TR_TIME); if (state.trans.k >= 1) state.trans = null; }
  if (state.introAt != null) { const e = time - state.introAt; state.intro = calm ? 1 : smooth(.2, 4.2, e); state.fade = calm ? 1 : smooth(0, 1.6, e); if (e > 5) { state.introAt = null; state.fade = 1; state.intro = 1; } }
  if (state.auto && !state.trans && !state.over && time - state.autoAt > SCENES[state.i].beats[state.b].time) next();
}
function frame(now) {
  if (state.frozen) return; requestAnimationFrame(frame); if (!state.ready || document.hidden) { last = now; return; }
  const ms = now - last; last = now; if (!state.over) pace.add(ms); advance(Math.min(ms, 60) / 1000); if (state.over) { caption(); return; }
  resize(); const cam = render(); caption(); drawLabels(cam); Sound.update(SCENES[state.i].sound, state.s, state.v);
  if (state.notes) { const e = state.clock0 ? (now - state.clock0) / 1000 | 0 : 0, tx = `${e / 60 | 0}:${String(e % 60).padStart(2, '0')}`; if ($('clock').textContent !== tx) $('clock').textContent = tx; }
  if (state.stats) $('stats').textContent = `${(1000 / pace.avg).toFixed(0)} frames a second at ${targets.w} x ${targets.h}`;
}

/* ---------- controls ---------- */
const KEYS = { ArrowRight: next, ' ': next, PageDown: next, Enter: next, ArrowLeft: prev, PageUp: prev, Backspace: prev, f: toggleFull, n: toggleNotes, o: toggleOverview, a: () => setAuto(!state.auto), m: toggleSound, p: () => { state.stats = !state.stats; $('stats').hidden = !state.stats; }, Home: () => go(state.i, 0) };
function wire() {
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape' && state.over) return toggleOverview();
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if ((k === ' ' || k === 'Enter') && e.target.closest?.('button')) return; const f = KEYS[k]; if (!f) return;
    if (state.over && /Arrow|Page| |Enter|Backspace|Home/.test(k)) return; e.preventDefault(); if (e.repeat) return; if (k !== 'm') Sound.start(); f();
  });
  let tx = 0, ty = 0, swiped = 0;
  addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', e => { if (state.over || e.target.closest?.('button,#notes')) return; const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiped = performance.now(); Sound.start(); dx < 0 ? next() : prev(); } }, { passive: true });
  document.addEventListener('click', e => { if (e.target.closest('button,a,#notes,#overview')) return; if (performance.now() - swiped < 500) return; Sound.start(); next(); });
  const on = (id, f) => $('b-' + id).addEventListener('click', e => { if (id !== 'sound') Sound.start(); f(); if (e.detail) e.currentTarget.blur(); });
  on('notes', toggleNotes); on('over', toggleOverview); on('auto', () => setAuto(!state.auto)); on('sound', toggleSound); on('full', toggleFull); on('back', prev); on('next', next); $('b-close').onclick = toggleOverview;
  addEventListener('hashchange', () => fromHash(false)); addEventListener('resize', () => state.ready && (pace.n = 0));
  if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) $('b-full').hidden = true;
  let idle; const wake = () => { document.body.classList.add('awake'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.remove('awake'), 2600); }; ['pointermove', 'pointerdown', 'focusin'].forEach(k => addEventListener(k, wake)); wake(); setTimeout(wake, 3000);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); state.ready = false; fail('The graphics driver reset', 'The picture will come back by itself in a moment. If it does not, reload this page.', true); });
  canvas.addEventListener('webglcontextrestored', async () => { targets = null; for (const k in stills) stills[k].done = false; stillsReady = false; await gpu(() => {}); $('load').hidden = true; state.ready = true; });
}

/* ---------- start ---------- */
function fail(h, p, soft) { $('load').hidden = false; $('load').className = 'fail' + (soft ? ' soft' : ''); $('load-h').textContent = h; $('load-p').textContent = p; $('bar').hidden = true; }
const progress = (k, what) => { $('fill').style.transform = `scaleX(${k.toFixed(3)})`; $('bar').setAttribute('aria-valuenow', Math.round(k * 100)); if (what) $('load-p').textContent = what; };
async function gpu(tick) {
  HDR = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
  const sup = gl.getInternalformatParameter(gl.RENDERBUFFER, HDR ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES); maxSamples = sup && sup.length ? sup[0] : 0;
  const par = gl.getExtension('KHR_parallel_shader_compile'); emptyVAO = gl.createVertexArray(); P = {};
  const all = Object.assign({}, FILM, KIT_SHADERS, ...SCENES.map(s => s.programs())), names = Object.keys(all); for (const n of names) P[n] = new Program(n, ...all[n]);
  for (let k = 0; k < names.length; k++) { const p = P[names[k]]; for (let w = 0; par && w < 400 && !gl.getProgramParameter(p.p, par.COMPLETION_STATUS_KHR); w++) await new Promise(r => setTimeout(r, 12)); p.finish(); tick((k + 1) / names.length); if (k % 3 === 2) await new Promise(requestAnimationFrame); }
  Kit.upload(); for (const s of SCENES) { s.upload(P); await pause(); } const z = sizes(); if (!pace.first) state.scale = Math.min(1, Math.sqrt(2.6e6 / (z.w * z.h))); resize();
}
async function boot() {
  try { if (localStorage.getItem('deck-sound') === '1') { Sound.on = true; press('sound', true); $('b-sound').textContent = 'Sound on'; } } catch (e) { /* private window */ }
  try { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { gl = null; }
  if (!gl) return fail('This presentation needs WebGL2', 'Your browser or graphics driver does not offer it. Open this page in a current version of Chrome, Edge, Firefox or Safari, and check that hardware acceleration is switched on in the browser settings. The slides on the project page work in any browser.');
  try {
    progress(.03, 'Loading type'); if (document.fonts) await Promise.race([Promise.all(['300 40px "Deck Sans"', '400 16px "Deck Sans"', '400 16px "Deck Condensed"', '300 40px "Deck Serif"'].map(f => document.fonts.load(f)).concat(document.fonts.load('400 40px "Deck Devanagari"', '\u0910\u0928'))), new Promise(r => setTimeout(r, 2500))]);
    progress(.08, 'Building the anatomy'); await Scene1.prepare(k => progress(.08 + k * .40));
    const names = ['', 'Building the valley', 'Building the network', 'Filling the archive', 'Raising the gates', 'Hanging the bridge', 'Laying the path'];
    for (let i = 1; i < SCENES.length; i++) { progress(.48 + (i - 1) * .04, names[i]); await pause(); await SCENES[i].prepare(() => {}); }
    progress(.72, 'Preparing the graphics card'); await gpu(k => progress(.72 + k * .26)); wire();
    progress(1); state.ready = true; if (!fromHash(true)) { state.introAt = time; state.intro = 0; state.fade = 0; chrome(); } else if (state.i === 0 && state.b === 0) { state.introAt = time; state.fade = 0; state.intro = 0; }
    $('load').classList.add('gone'); setTimeout(() => { if (state.i === 0 && state.b === 0) { say(matchMedia('(hover: hover)').matches ? 'Click or press the right arrow to go on' : 'Tap to go on'); clearTimeout(sayT); sayT = setTimeout(() => $('toast').classList.remove('on'), 6000); } }, 2600); setTimeout(() => $('load').hidden = true, 900); last = performance.now(); if (!state.frozen) requestAnimationFrame(frame);
  } catch (e) { console.error(e); fail('The graphics could not start', String(e.message || e).slice(0, 220)); }
}
/* Used to check single frames without the loop running. */
window.deck = { state, go, next, prev, pace, SCENES, still(i, s, t, w, h) { state.frozen = true; state.i = i; state.enterAt = -99; state.b = Math.round(clamp(s, 0, SCENES[i].beats.length - 1)); state.s = s; state.tween = null; state.trans = null; state.fade = 1; state.intro = 1; state.introAt = null; time = t; resize(); const c = render(); capKey = '?'; caption(); drawLabels(c); chrome(); }, TALK, transition(n, k) { const f = SCENES[n]; time = 40; state.frozen = true; state.i = n + 1; state.b = 0; state.s = 0; state.fade = 1; state.enterAt = 40 - k * 2.1; state.trans = { from: n, s: f.beats.length - 1, t0: 0, k, back: false, type: f.exit }; resize(); render(); drawLabels({ vp: null }); capKey = '?'; caption(); } };
boot();
}
