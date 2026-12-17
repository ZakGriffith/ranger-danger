type Point = [number, number];

export function drawNorthFalls(c: CanvasRenderingContext2D, seconds: number) {
  const t = seconds,
    { sin, cos, PI, abs, pow } = Math,
    TAU = 2 * PI;
  // Stable seeds keep each ribbon and spray particle on its own trajectory.
  let seed = 294;
  const u = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const rand = (l: number, h: number) => l + (h - l) * u(),
    pick = (a: string[]) => a[Math.floor(u() * a.length)];
  const frac = (a: number) => a - Math.floor(a);
  const wave = (p: number) => sin(p) * 0.62 + cos(p * 2.9) * 0.27 + sin(p * 5.7) * 0.11;
  const grad = (x: number, y: number, X: number, Y: number, colors: string[]) => {
    const g = c.createLinearGradient(x, y, X, Y);
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
  };
  function oval(x: number, y: number, w: number, h: number, fill: string | CanvasGradient, rot = 0) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, w, h, rot, 0, TAU);
    c.fill();
  }
  function mist(x: number, y: number, w: number, h: number, col: string) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, col);
    g.addColorStop(1, '#cffafc00');
    oval(0, 0, 1, 1, g);
    c.restore();
  }
  function trace(pts: Point[], col: string | CanvasGradient, w: number, fill = false) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]);
    if (fill) {
      c.closePath();
      c.fillStyle = col;
      c.fill();
    } else c.stroke();
  }
  function stream(x: number, y: number, len: number, dx: number, w: number, col: string | CanvasGradient) {
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x - w, y + len * 0.36, x + dx - w * 0.3, y + len * 0.9, x + dx, y + len);
    c.bezierCurveTo(x + dx + w * 0.4, y + len * 0.65, x + w * 0.4, y + len * 0.14, x, y);
    c.fillStyle = col;
    c.fill();
  }
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';

  trace(
    [
      [379, 32],
      [610, 32],
      [613, 53],
      [605, 60],
      [593, 68],
      [594, 89],
      [570, 87],
      [480, 87],
      [470, 84],
      [461, 97],
      [446, 100],
      [405, 89],
      [398, 76],
      [393, 65],
      [388, 59],
    ],
    grad(0, 36, 0, 94, ['#438d9400', '#4299a05c', '#68c3cbcc', '#bfffee']),
    1,
    true
  );
  for (let i = 0; i < 63; i++) {
    const x = rand(402, 580),
      p = frac(t * rand(0.68, 1.35) + u()),
      y = -21 + p * 90;
    const len = rand(4, 26);
    stream(
      x + 9 * sin(y / 36),
      y,
      len,
      4 * cos(y / 45),
      rand(0.5, 2.7),
      pick(['#ddfff989', '#84dfde75', '#99e1dc9c', '#14445b6b'])
    );
  }
  function arc(
    x: number,
    y: number,
    w: number,
    h: number,
    from: number,
    to: number,
    col: string | CanvasGradient,
    lw: number,
    phase: number,
    rough = 1
  ) {
    const pts: Point[] = [];
    for (let j = 0; j <= 24; j++) {
      const a = from + ((to - from) * j) / 24,
        k = rough * wave(a * 17 + phase);
      pts.push([x + (w + k * 1.6) * cos(a), y + (h + k) * sin(a)]);
    }
    trace(pts, col, lw);
  }
  mist(498, 306, 154, 64, '#79efe6ba');
  for (let i = 0; i < 78; i++) {
    let p = frac(u() + t * rand(0.24, 0.61)),
      x = rand(431, 557),
      y = rand(288, 304);
    const a = rand(0.53, 2.46),
      l = rand(0.05, 0.54),
      w = rand(0.3, 1.85),
      k = rand(1, 12);
    c.globalAlpha = sin(p * PI) * 0.6;
    arc(x, y, 34 + p * 79, 10 + p * 58, a, a + l, pick(['#a8f1e7', '#65c4ce', '#a1dacf', '#dbfbf4']), w, k + t, 1.1);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 97; i++) {
    const p = frac(u() + t * rand(0.16, 0.36)),
      y = 365 + p * 298,
      side = rand(-45, 45),
      x = 565 + 63 * sin((y - 460) / 91) + side;
    const dx = cos((y - 460) / 91) * 0.69,
      len = rand(2, 18);
    c.globalAlpha = Math.min(1, p * 9) * 0.85;
    if (
      Math.hypot(x - 588, y - 394) < 20 ||
      Math.hypot(x - 607, y - 399) < 14 ||
      Math.hypot(x - 523, y - 508) < 22 ||
      Math.hypot(x - 695, y - 543) < 22
    )
      c.globalAlpha = 0;
    stream(x, y, len, len * dx, rand(0.6, 2), pick(['#bdece487', '#bffbfa6b', '#338897ac', '#0e576638']));
  }
  c.globalAlpha = 1;
  function lipRock(x: number, y: number, w: number, h: number) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    trace(
      [
        [-0.56, -0.18],
        [-0.38, -0.65],
        [0.06, -0.96],
        [0.42, -0.73],
        [0.59, -0.13],
        [0.25, 0.36],
        [-0.36, 0.18],
      ],
      '#243842',
      1,
      true
    );
    trace(
      [
        [-0.5, -0.24],
        [-0.34, -0.57],
        [0.06, -0.84],
        [0.37, -0.69],
        [0.19, -0.32],
        [-0.23, -0.13],
      ],
      '#78918d',
      1,
      true
    );
    trace(
      [
        [-0.36, -0.52],
        [0.06, -0.84],
        [0.21, -0.76],
        [-0.26, -0.54],
        [-0.45, -0.29],
      ],
      '#b4cbb8',
      1,
      true
    );
    trace(
      [
        [-0.26, -0.09],
        [0.17, -0.29],
        [0.39, -0.62],
        [0.49, -0.16],
        [0.22, 0.19],
      ],
      '#415b67',
      1,
      true
    );
    c.restore();
  }
  lipRock(465, 85, 29, 19);
  lipRock(476, 83, 15, 12);
  lipRock(454, 86, 10, 7);
  lipRock(601, 75, 20, 16);
  lipRock(393, 73, 20, 16);
  lipRock(423, 46, 16, 11);
  lipRock(428, 49, 10, 6);
  lipRock(552, 20, 11, 8);
  for (let i = 0; i < 4; i++) {
    const [x, y, w] = [
      [423, 46, 10],
      [552, 20, 7],
      [464, 84, 16],
      [599, 74, 12],
    ][i];
    arc(x, y - 1, w, 5, 2.9, 6.5, '#d7fbf9bc', 1.32, t * 3, 0.95);
    for (let j = 0; j < 4; j++) {
      const p = frac(t * 1.1 + j / 4);
      c.globalAlpha = 1 - p;
      arc(x, y + 1 + p * 8, w + 1 + p * 2, 4, j % 2 ? -0.2 : 2.6, j % 2 ? 0.5 : 3.22, '#ccfcff', 1.4, t * 0.9, 0.4);
    }
    c.globalAlpha = 1;
  }
  function sheet(
    left: number,
    right: number,
    y0: number,
    base: number,
    drift: number,
    fan: number,
    phase: number,
    force: number
  ) {
    const W = right - left,
      H = base - y0;
    const edge = (a: number) => y0 + wave(a * 5 + phase) * 3 + wave(a * 13 + phase) * 1.3 - 6 * (2 * a - 1) ** 2;
    function pos(a: number, v: number): Point {
      const lip = edge(a);
      const x =
        left +
        W * a +
        drift * v +
        fan * (a - 0.5) * v * v +
        wave(a * 19 + phase + v * 3 - t * 2) * (1 + v * 1.5) +
        sin(v * 8 - t * 3 + phase) * 1.2;
      const y = lip + (base - lip) * v + v * wave(a * 16) * 6;
      return [x, y];
    }
    const form: Point[] = [];
    for (let j = 0; j <= 30; j++) form.push(pos(j / 30, 0));
    for (let j = 1; j <= 28; j++) form.push(pos(1, j / 28));
    for (let j = 29; j >= 0; j--) form.push(pos(j / 30, 1));
    for (let j = 27; j >= 0; j--) form.push(pos(0, j / 28));
    const g = grad(0, y0, 0, base, ['#80d3d0', '#469fb8', '#276488', '#3587a8', '#65b7c3', '#c9f2f2']);
    trace(form, g, 1, true);
    c.save();
    c.clip();
    for (let j = 0; j < 30; j++) {
      const a = u(),
        w = rand(0.015, 0.23),
        k = rand(0, 16),
        st = rand(-0.22, 0.32),
        en = rand(0.51, 1.29);
      const band: Point[] = [];
      for (let i = 0; i <= 20; i++) {
        const q = i / 20,
          v = st + (en - st) * q;
        const width = w * pow(sin(PI * q), 0.53) * (0.93 + 0.12 * wave(8 * v + k - t * 2));
        band.push(pos(a - width * 0.5, v));
        band.unshift(pos(a + width * 0.5, v));
      }
      trace(band, pick(['#12688c52', '#45b3ce66', '#95dedc61', '#61c9d77a', '#2d729242', '#c4faf84f']), 1, true);
    }
    for (let i = 0; i < Math.ceil(W / 5); i++) {
      const a = u(),
        w = rand(0.003, 0.037),
        b = rand(0.19, 0.95),
        k = rand(0, 20),
        points: Point[] = [];
      for (let j = 0; j <= 15; j++) {
        const v = (j / 15) * b,
          ww = w * (1 - j / 15) * (0.8 + 0.25 * wave(v * 11 + k - t * 4));
        points.push(pos(a - ww, v));
        points.unshift(pos(a + ww, v));
      }
      trace(points, pick(['#ecfff7a2', '#78e2e1cf', '#a7f6ef94', '#ddfffd80']), 1, true);
    }
    for (const a of [0, 1]) {
      const pts: Point[] = [];
      for (let j = 0; j <= 35; j++) {
        const v = j / 35,
          q = 0.014 + 0.037 * (1 + wave(v * 9 + phase - t * 2));
        pts.push(pos(a, v));
        pts.unshift(pos(a ? 1 - q : q, v));
      }
      trace(pts, '#e3ffffcb', 1, true);
    }
    for (let j = 0; j < Math.ceil(W * 1.18); j++) {
      const p = frac(u() + t * rand(0.76, 1.36) * force),
        v = 0.26 * p + 0.84 * p * p;
      const a = u(),
        sz = rand(0.4, 2.5),
        len = rand(0.022, 0.38) * (0.5 + p);
      const [x, y] = pos(a, v - len),
        [X, Y] = pos(a, v);
      c.globalAlpha = Math.min(1, (1 - p) * 9);
      stream(x, y, Y - y, X - x, sz, pick(['#faffffbd', '#e5fffe90', '#ffffff66', '#a8fff86e', '#ebfffdc4']));
    }
    c.globalAlpha = 1;
    const cap = grad(0, y0 - 4, 0, y0 + H * 0.16, ['#f8fffe', '#c8faf9a2', '#b9f8fa00']);
    c.fillStyle = cap;
    c.fillRect(left - 12, y0 - 16, W + 24, 16 + H * 0.19);
    c.restore();
    for (let j = 0; j < Math.floor(W * 0.81); j++) {
      const a = u(),
        [x, y] = pos(a, 0),
        p = frac(t * rand(0.75, 1.55) + u());
      const rad = rand(1, 5);
      oval(
        x,
        y + 1 + wave(p * TAU) * 1.8,
        rad * 1.24,
        rad * 0.87,
        pick(['#effffbe0', '#e8fff6dc', '#a1ede7df', '#d6fff4cc'])
      );
      if (j % 3 === 0) oval(x - 1.4, y - 5 - p * 5, rad * 0.48, rad * 0.28, '#e9fffebd');
    }
    for (let j = 0; j < Math.ceil(W * 0.35); j++) {
      const side = u() < 0.5 ? 0 : 1,
        p = frac(t * rand(0.8, 1.35) + u()),
        v = 0.15 * p + 0.86 * p * p;
      const [x, y] = pos(side, v);
      const dx = (side ? 1 : -1) * rand(0.7, 9) * sin(PI * p);
      oval(x + dx, y, rand(0.42, 1.45), rand(1.4, 6), '#e1fffaab', -0.1);
    }
  }
  sheet(400, 446, 83, 301, -13, 12, 1.1, 1);
  sheet(475, 581, 81, 305, 11, 22, 3, 1);
  sheet(445, 459, 92, 175, -3, 3, 2.1, 1.35);
  sheet(442, 464, 169, 299, -4, 14, 0.3, 1.2);
  sheet(580, 596, 87, 196, 9, 4, 0.75, 1.5);
  sheet(592, 616, 191, 296, 8, 19, 2.5, 1.36);
  function surge(x: number, y: number, w: number, h: number, phase: number) {
    const pt: Point[] = [],
      foam: Point[] = [];
    for (let j = 0; j <= 144; j++) {
      const a = (j / 144) * TAU,
        d = 1 + 0.066 * wave(15 * a + phase + t * 2) + 0.049 * wave(27 * a - t * 3);
      pt.push([x + w * d * cos(a), y + h * d * sin(a)]);
      foam.push([x + w * d * cos(a) * 0.88, y + 1 + h * d * sin(a) * 0.78]);
    }
    trace(pt, '#7dd1d6b3', 1, true);
    trace(pt, '#dcfffae8', 1.7);
    trace(foam, '#d1f9efe0', 1, true);
    for (let i = 0; i < 75; i++) {
      const a = u() * TAU,
        p = frac(u() + rand(0.31, 0.77) * t),
        xx = x + cos(a) * w * (0.45 + 0.72 * p),
        yy = y + sin(a) * h * (0.45 + 0.76 * p);
      oval(xx, yy, rand(0.6, 3.8), rand(0.4, 1.5), '#effff8c4');
    }
  }
  surge(418, 302, 47, 20, 2);
  surge(534, 303, 113, 25, 4);
  for (let j = 0; j < 124; j++) {
    const x = rand(389, 627),
      k = u() * TAU,
      y = 300 + sin(k) * 9 + cos(x * 0.042) * 4,
      r = rand(3, 13),
      h = r * (0.86 + sin(t * 4 + k) * 0.24),
      drift = sin(k + t * 1.75) * 4;
    oval(x + drift, y - 2, r * 1.54, h, pick(['#c3f9f2', '#defdf5', '#9fe4e5', '#c5efee']));
    oval(x + drift - 1, y - h * 0.4, r * 1.38, h * 0.82, pick(['#e6ffff', '#eafcf9', '#cef3f3', '#ddfbfc']));
  }

  for (let i = 0; i < 168; i++) {
    const p = frac(u() + t * rand(0.44, 0.94)),
      x = rand(381, 630),
      y = 305 + cos(x * 0.06) * 4 + p * 13,
      h = rand(0.45, 2.4);
    c.globalAlpha = sin(PI * p);
    oval(x + sin(6 * p + x) * 3, y, h * 2.3, h, pick(['#fbffff', '#f7ffff', '#55c4c3', '#e0fcf8']));
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 140; i++) {
    const k = rand(0.77, 1.84),
      p = frac(u() + t * k),
      x0 = rand(388, 625),
      vx = rand(-31, 31),
      y0 = rand(288, 302),
      h = rand(5, 34),
      rad = rand(0.55, 1.8);
    oval(
      x0 + vx * p,
      y0 - h * 4 * p * (1 - p) + 10 * p,
      rad,
      rad * (1 + abs(1 - 2 * p)),
      pick(['#ddffffcd', '#f4fffe', '#defffcd1']),
      vx * 0.013
    );
  }
  for (let j = 0; j < 29; j++) {
    const p = frac(u() + t * rand(0.24, 0.47)),
      x = rand(379, 619),
      w = rand(27, 60);
    c.globalAlpha = sin(p * PI) * 0.39;
    mist(x + 15 * sin(p * 4 + x), 300 - p * rand(30, 92), w, w * 0.83, '#f1ffffde');
  }
  c.globalAlpha = 1;
  for (let j = 0; j < 13; j++) {
    const a = u(),
      p = frac(t * 0.45 + a);
    c.globalAlpha = sin(p * PI) * 0.9;
    arc(502, 307, 102 + 56 * p, 14 + 35 * p, 0.3 + a * 2.1, 0.55 + a * 2.1, '#d1faf3', 1.9, a * 25 + t * 2, 1.6);
  }

  c.globalAlpha = 1;
  for (let i = 0; i < 62; i++) {
    const p = frac(t * rand(0.44, 1.14) + u()),
      a = rand(0.1, 3.05),
      x = 509 + cos(a) * (131 + p * 22),
      y = 299 + sin(a) * (21 + p * 19);
    c.globalAlpha = sin(p * PI);
    oval(x, y, rand(0.6, 3), rand(0.35, 1.1), '#eefff9d9');
  }
  c.restore();
}
