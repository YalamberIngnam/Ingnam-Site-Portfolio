/* The drawn liver. A made-up shape (not patient data) is cut into slices, and
   each slice is printed as cyan, magenta, yellow and black plates.
   <figure data-liver>  the stack on the home page, moved with the slider
   <canvas data-sheet>  all the slices laid flat, on the research page */
(() => {
  const INK = '#201e1d', CYAN = '#0088b0', MAGENTA = '#d6006c', YELLOW = '#edbb00', PAPER = '#f3f2f2';
  const N = 28, TOP = 0.835, BOTTOM = -1.0;
  const LESION = [-0.62, -0.12, 0.24, 0.27];           // x, y, z, radius
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- the shape ---------- */
  const lobe = (x, y, z, [cx, cy, cz, rx, ry, rz]) => {
    const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
    const k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / rx, b / ry, c / rz);
    return k1 < 1e-6 ? -1 : (k0 * (k0 - 1)) / k1;
  };
  const blend = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
  const RIGHT = [-0.5, 0.0, -0.04, 0.9, 0.86, 0.74];
  const LEFT = [0.66, 0.36, 0.14, 0.92, 0.4, 0.4];
  const TIP = [-0.74, -0.46, 0.04, 0.54, 0.6, 0.5];
  const NOTCH = [0.16, 0.0, -0.74, 0.24, 1.6, 0.34];
  const field = (x, y, z) => {
    const body = blend(blend(lobe(x, y, z, RIGHT), lobe(x, y, z, LEFT), 0.34), lobe(x, y, z, TIP), 0.2);
    return Math.max(body, -lobe(x, y, z, NOTCH));
  };

  /* blood vessels: tubes from a to b with a radius */
  const TUBES = [
    [0.05, -0.2, -0.05, -0.3, 0.08, 0.0, 0.085], [-0.3, 0.08, 0.0, -0.85, 0.16, -0.12, 0.065],
    [-0.3, 0.08, 0.0, -0.72, 0.42, 0.18, 0.05], [-0.3, 0.08, 0.0, -0.62, -0.42, -0.14, 0.055],
    [-0.62, -0.42, -0.14, -0.9, -0.72, 0.02, 0.038], [0.05, -0.2, -0.05, 0.42, 0.28, 0.14, 0.06],
    [0.42, 0.28, 0.14, 1.0, 0.4, 0.2, 0.045], [0.0, 0.5, -0.36, -0.5, 0.5, -0.1, 0.06],
    [-0.5, 0.5, -0.1, -0.95, 0.24, 0.22, 0.045], [0.0, 0.5, -0.36, 0.5, 0.52, 0.02, 0.045]
  ];
  const vessel = (x, y, z) => {
    for (const [ax, ay, az, bx, by, bz, r] of TUBES) {
      const ux = bx - ax, uy = by - ay, uz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz)));
      if (Math.hypot(x - ax - ux * t, y - ay - uy * t, z - az - uz * t) < r) return true;
    }
    return false;
  };

  /* ---------- the slices ---------- */
  const heightOf = (i) => TOP + ((BOTTOM - TOP) * i) / (N - 1);
  const outline = (y) => {
    let sx = 0, sz = 0, n = 0;
    for (let x = -1.6; x < 1.8; x += 0.06) for (let z = -1; z < 1; z += 0.06) if (field(x, y, z) < 0) { sx += x; sz += z; n++; }
    if (!n) return [];
    const cx = sx / n, cz = sz / n, pts = [];
    for (let k = 0; k < 120; k++) {
      const a = (k / 120) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      let r = 2.2;
      while (r > 0 && field(cx + c * r, y, cz + s * r) > 0) r -= 0.03;
      let lo = r, hi = r + 0.03;
      for (let j = 0; j < 7; j++) { const m = (lo + hi) / 2; field(cx + c * m, y, cz + s * m) > 0 ? (hi = m) : (lo = m); }
      pts.push([cx + c * lo, cz + s * lo]);
    }
    return pts;
  };
  const slices = Array.from({ length: N }, (_, i) => ({ y: heightOf(i), pts: outline(heightOf(i)) }));
  const showsLesion = (i) => Math.abs(slices[i].y - LESION[1]) < LESION[3] - 0.03;
  const lesionCount = slices.filter((_, i) => showsLesion(i)).length;

  /* each plate is a dot screen at its own angle, as on a press */
  const SCREENS = { y: [0, YELLOW], c: [15, CYAN], m: [75, MAGENTA] };
  const cache = new Map();
  const dotsOf = (i, step) => {
    const key = i + '/' + step;
    if (cache.has(key)) return cache.get(key);
    const y = slices[i].y, out = {};
    for (const p in SCREENS) {
      const a = (SCREENS[p][0] * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), list = [];
      for (let u = -2.4; u < 2.4; u += step) for (let v = -2.4; v < 2.4; v += step) {
        const x = u * c - v * s, z = u * s + v * c;
        if (x < -1.6 || x > 1.8 || z < -1 || z > 1) continue;
        const d = field(x, y, z);
        if (d > -0.012) continue;
        const sick = Math.hypot(x - LESION[0], y - LESION[1], z - LESION[2]) < LESION[3] - 0.01;
        const grain = 0.06 * Math.sin(x * 9 + y * 7) * Math.cos(z * 11 - y * 5);
        let tone = p === 'c' ? 0.42 + grain + (d > -0.07 ? 0.2 : 0) : p === 'y' ? 0.2 : 0.1 + grain;
        if (vessel(x, y, z)) tone = p === 'y' ? 0.1 : 0;
        if (sick) tone = p === 'm' ? 0.98 : p === 'y' ? 0.5 : 0.04;
        if (tone > 0.02) list.push([x, z, step * 0.62 * Math.sqrt(tone)]);
      }
      out[p] = list;
    }
    cache.set(key, out);
    return out;
  };

  const fit = (canvas) => {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    return [g, w, h];
  };

  /* ---------- the stack on the home page ---------- */
  const PITCH = 0.56, GAP = 0.92, sp = Math.sin(PITCH), cp = Math.cos(PITCH);
  const stack = (fig) => {
    const canvas = fig.querySelector('canvas'), slider = fig.querySelector('input'), readout = fig.querySelector('output');
    const total = fig.querySelector('[data-count]');
    if (total) total.textContent = lesionCount;
    slider.max = N;
    let goal = +slider.value - 1, cur = goal, yawGoal = -0.16, yaw = yawGoal, slip = reduced.matches ? 0.5 : 2, frame = 0;

    const draw = () => {
      const [g, w, h] = fit(canvas);
      if (!w || !h) return;
      const S = Math.min(w / 3.1, h / ((TOP - BOTTOM + GAP) * cp + 1.36 * sp));
      const cy = Math.cos(yaw), sy = Math.sin(yaw), ox = w / 2 - 0.08 * S;
      const oy = h / 2 + ((TOP + BOTTOM + GAP) / 2) * cp * S;
      const at = (x, y, z) => [ox + (x * cy + z * sy) * S, oy + ((z * cy - x * sy) * sp - y * cp) * S];
      const shown = Math.round(cur), line = Math.max(0.8, S / 210), off = slip * S * 0.012;
      const trace = (pts, y, dx, dy) => {
        g.beginPath();
        pts.forEach(([x, z], k) => { const [a, b] = at(x, y, z); k ? g.lineTo(a + dx, b + dy) : g.moveTo(a + dx, b + dy); });
        g.closePath();
      };
      for (let i = N - 1; i >= 0; i--) {
        const { pts } = slices[i];
        if (pts.length < 3) continue;
        const y = slices[i].y + GAP * Math.max(0, Math.min(1, cur - i));
        const face = i === shown;
        trace(pts, y, 0, 0); g.fillStyle = PAPER; g.fill();
        g.globalCompositeOperation = 'multiply';
        if (face) {
          const dots = dotsOf(i, 0.05);
          const shift = { y: [0.4 * off, 1.1 * off], c: [-1.3 * off, -0.7 * off], m: [1.2 * off, 0.4 * off] };
          for (const p of ['y', 'c', 'm']) {
            g.fillStyle = SCREENS[p][1]; g.beginPath();
            for (const [x, z, r] of dots[p]) {
              const [a, b] = at(x, y, z), rx = r * S;
              g.moveTo(a + shift[p][0] + rx, b + shift[p][1]);
              g.ellipse(a + shift[p][0], b + shift[p][1], rx, rx * sp, 0, 0, 6.2832);
            }
            g.fill();
          }
        }
        g.lineWidth = face ? line * 1.5 : line;
        g.strokeStyle = CYAN; trace(pts, y, -off, -off * 0.7); g.stroke();
        g.strokeStyle = MAGENTA; trace(pts, y, off, off * 0.7); g.stroke();
        g.strokeStyle = INK; trace(pts, y, 0, 0); g.stroke();
        g.globalCompositeOperation = 'source-over';
      }
    };

    const say = () => {
      const i = Math.round(goal), text = `Slice ${i + 1} of ${N}` + (showsLesion(i) ? ', lesion in view' : '');
      readout.textContent = text;
      slider.value = i + 1;
      slider.setAttribute('aria-valuetext', text);
      slider.style.setProperty('--at', i / (N - 1));
    };
    const tick = () => {
      frame = 0;
      const d = goal - cur, e = yawGoal - yaw, rest = 0.5 + Math.min(1.5, Math.abs(d) * 0.35);
      cur += d * 0.2; yaw += e * 0.12; slip += (rest - slip) * 0.07;
      const moving = Math.abs(d) > 0.004 || Math.abs(e) > 0.001 || Math.abs(rest - slip) > 0.01;
      if (!moving) { cur = goal; yaw = yawGoal; slip = 0.5; }
      draw();
      if (moving) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (reduced.matches) { cur = goal; yaw = yawGoal; slip = 0.5; draw(); }
      else if (!frame) frame = requestAnimationFrame(tick);
    };
    const pick = (i) => { goal = Math.max(0, Math.min(N - 1, i)); say(); wake(); };

    slider.addEventListener('input', () => pick(+slider.value - 1));
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const b = canvas.getBoundingClientRect(), v = (e.clientY - b.top) / b.height;
      yawGoal = -0.16 + ((e.clientX - b.left) / b.width - 0.5) * -0.5;
      pick(Math.round(((v - 0.14) / 0.72) * (N - 1)));
    });
    const size = new ResizeObserver(() => { if (!frame) draw(); });
    size.observe(canvas);
    say(); draw(); wake();
  };

  /* ---------- every slice laid flat ---------- */
  const sheet = (canvas) => {
    const draw = () => {
      const width = canvas.clientWidth, cols = width > 900 ? 7 : width > 560 ? 4 : 4, rows = Math.ceil(N / cols);
      const cw = width / cols, ch = cw * 0.66, S = cw / 3.25;
      canvas.style.height = ch * rows + 'px';
      const [g] = fit(canvas);
      const step = S > 40 ? 0.07 : 0.1;
      slices.forEach(({ pts }, i) => {
        const ox = (i % cols) * cw + cw / 2 - 0.08 * S, oy = Math.floor(i / cols) * ch + ch / 2;
        g.globalCompositeOperation = 'multiply';
        const dots = dotsOf(i, step);
        for (const p of ['y', 'c', 'm']) {
          g.fillStyle = SCREENS[p][1]; g.beginPath();
          for (const [x, z, r] of dots[p]) { g.moveTo(ox + (x + r) * S, oy + z * S); g.arc(ox + x * S, oy + z * S, r * S, 0, 6.2832); }
          g.fill();
        }
        g.beginPath();
        pts.forEach(([x, z], k) => (k ? g.lineTo(ox + x * S, oy + z * S) : g.moveTo(ox + x * S, oy + z * S)));
        g.closePath(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke();
      });
    };
    let last = 0;
    const width = new ResizeObserver(() => { if (canvas.clientWidth !== last) { last = canvas.clientWidth; draw(); } });
    width.observe(canvas);
  };

  document.querySelectorAll('[data-liver]').forEach(stack);
  document.querySelectorAll('[data-sheet]').forEach(sheet);
  document.querySelectorAll('[data-lesions]').forEach((el) => (el.textContent = lesionCount));
})();
