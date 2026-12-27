const TAU = 2 * Math.PI;
const { sin, cos } = Math;
export type MageKind = 'laser' | 'lightning';
type Paint = string | CanvasGradient;
const ink = '#27202c',
  brass = '#b27537',
  gold = '#f6c663';
const colors = [
  {
    hi: '#ffac52',
    cloth: '#cb3c2c',
    mid: '#922331',
    dark: '#481c33',
    shadow: '#311e32',
    fire: '#ff4820',
    white: '#fff3a0',
    stone: '#b13c2a',
    metal: '#f5b54b',
    shine: '#ffe498',
  },
  {
    hi: '#65d5fa',
    cloth: '#217cbe',
    mid: '#284480',
    dark: '#222254',
    shadow: '#1b1f37',
    fire: '#19c7ff',
    white: '#ceffff',
    stone: '#275c9b',
    metal: '#a3d9e3',
    shine: '#f3ffff',
  },
];
export function mageTowerArt(c: CanvasRenderingContext2D, kind: MageKind) {
  const shock = kind === 'lightning';
  const p = colors[shock ? 1 : 0];
  c.lineJoin = c.lineCap = 'round';
  function path(d: string, f: Paint | null, w = 0, k = ink) {
    const h = new Path2D(d);
    if (f) {
      c.fillStyle = f;
      c.fill(h);
    }
    if (w) {
      c.lineWidth = w;
      c.strokeStyle = k;
      c.stroke(h);
    }
  }
  function line(d: string, k: string, w = 0.65) {
    path(d, null, w, k);
  }
  function oval(x: number, y: number, a: number, b: number, f: Paint, w = 0, k = ink) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, TAU);
    c.fillStyle = f;
    c.fill();
    if (w) {
      c.strokeStyle = k;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function at(x: number, y: number, f: () => void, s = 1, h = s, r = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(s, h);
    f();
    c.restore();
  }
  function both(f: (side: number) => void) {
    for (const s of [-1, 1]) at(0, 0, () => f(s), s, 1);
  }
  function grad(x: number, y: number, u: number, v: number, ...cols: string[]) {
    const g = c.createLinearGradient(x, y, u, v);
    cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k));
    return g;
  }
  function horiz(x: number, ...cols: string[]) {
    return grad(-x, 0, x, 0, ...cols);
  }
  function glow(x: number, y: number, r: number, col: string, a = 1) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col + '00');
    c.save();
    c.globalAlpha *= a;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  function jewel(x: number, y: number, q = 1) {
    at(
      x,
      y,
      () => {
        path('M0 -5 L3.6 -.8 2.3 2 0 4.7 -3.3 .4 -3 -1Z', p.dark, 0.9);
        path('M0 -4.2L3.15 -.5 0 3.9 -2.8 -.4Z', p.fire);
        path('M0 -4.2L-2.8 -.4 0 2.8 1 -1Z', p.hi);
        path('M0 -3.4L-1.5 -.5 0 1 .5 -.8Z', p.white);
      },
      q
    );
  }
  function ground() {
    oval(3, -4, 32, 10, '#16232a44');
    oval(1, -5, 27, 9, '#201a2578');
    path('M-26 -10L-28 -6 -24 -5 -25 -2 -16 -.4 -12 2 -8 2 -3 4 5 4 10 2 15 2 20 -1 24 -1 29 -5 25 -10Z', '#806144');
    for (let [x, y, r] of [
      [-23, -2, 1.6],
      [17, 2, 0.95],
      [12, 4, 0.75],
      [-17, 2, 0.9],
      [-12, 3, 0.6],
      [24, -2, 1.3],
      [26, -3, 0.7],
    ]) {
      oval(x, y, r * 1.4, r, '#413638');
      oval(x - 0.2, y - 0.6, r * 1.3, r * 0.85, '#8c8373');
      oval(x - 0.4, y - 0.8, r * 0.73, r * 0.5, '#c1ae88');
    }
    both(() => path('M20 1Q19 -1 16 -2Q18 -2 20 -1L20.5 -5 21.2 -1 25 -3 22 1Z', '#788c43', 0.42, '#414527'));
  }
  function emblem(x: number, y: number, q = 1) {
    at(
      x,
      y,
      () => {
        if (!shock) {
          both(() => path('M1 1L3 0 5.5 -2 4 1 1 2Z', p.shine));
          path('M0 -5L2 -1 0 4 -2 -1Z', p.white, 0.4, brass);
        } else path('M1 -5 L-3.6 .8H-.7L-2.3 5L4 -1.9H1.1L3.4 -5Z', p.white, 0.45, p.shadow);
      },
      q
    );
  }
  function rim(y: number, w: number, h: number, top: Paint, body: Paint, edge: Paint) {
    at(
      0,
      y,
      () => {
        path('M-22 0V4Q-20 8 0 9Q19 8 22 4V0Z', body, 1.25);
        path('M-21.5 .2V2.8Q0 12 21.5 2.8V.4Q0 9 -21.5 .2', edge);
        oval(0, 0, 22, 5.6, top, 1.1);
        oval(0, 0, 18.3, 3.8, '#4c3d43', 0.65);
      },
      w / 22,
      h / 9
    );
  }
  function ivorySpire() {
    const alab = horiz(21, '#8a7672', '#fff0c4', '#e7d8b5', '#ac9b8d', '#655663');
    const gilt = horiz(22, '#995931', '#ffda74', '#fff1af', '#e5aa4b', '#8f4829');
    rim(-9, 23, 11, '#c4b599', alab, '#70545a');
    path('M-17 -34Q-13 -21 -20 -7Q-18 -3 0 -1Q17 -3 20 -7Q13 -22 17 -34Z', alab, 1.3);
    path('M-17 -31Q0 -22 17 -31L16 -25Q1 -21 -16 -25Z', '#59415477');
    path('M-10 -4Q-9 -19 0 -28Q10 -20 10 -4L0 -1Z', gilt, 1.1);
    path('M-6 -4Q-6 -18 0 -24Q6 -18 6 -4L0 -2Z', '#463648', 1);
    path('M-4 -6Q-4 -17 0 -22Q4 -17 4 -6L0 -4Z', grad(0, -19, 0, -4, p.dark, p.fire, p.white));
    both((s) => {
      path('M7 -2Q8 -20 1 -26Q13 -21 13 -4L11 -.6Z', s === -1 ? '#fff2ca' : '#b7a796', 0.85);
      path('M14 -9L14 -24Q12 -29 9 -30L14 -31 17 -26 17 -13Z', '#635467', 0.75);
      path('M15 -23L15 -12 17 -20Z', p.hi);
      path('M16 -27Q16 -14 13 -5L14 -.9 25 -5 26 -9Q20 -14 20 -26Z', s < 0 ? '#eadbb7' : '#a39088', 1.15);
      path('M20 -26L18 -10 14 -5 17 -4 22 -8Z', s < 0 ? '#fff5d0' : '#d9c8ab');
      path('M14 -6L25 -10 25 -8 14 -4Z', '#ae793d', 0.45);
      line('M17 -10L19 -18', '#fff1c4', 0.9);
      path('M0 -19Q1 -15 4 -14L0 -12Z', '#ffd785');
    });
    path('M-7 1L-5 -3 5 -3 7 1 4 2 -3 2Z', alab, 0.85);
    line('M-5 0H5', '#796167', 0.55);
    line('M0 -20V-5', p.dark, 0.9);
    emblem(0, -14, 0.92);
    // Cantilevered gallery and high golden keel
    rim(-37, 21.5, 9, '#e6d5b3', alab, gilt);
    path('M-21 -36Q-12 -35 0 -26Q11 -35 21 -36L19 -30Q10 -30 0 -20Q-10 -30 -19 -30Z', gilt, 1);
    path('M-16 -32Q-6 -32 0 -28Q7 -32 16 -32Q10 -32 0 -23Q-8 -31 -16 -32Z', p.dark, 0.7);
    jewel(0, -27, 0.91);
    both((s) => {
      path('M13 -30Q21 -37 20 -53Q28 -44 23 -32L20 -27L14 -24Z', s < 0 ? '#fff1ca' : '#d2bf9e', 1.2);
      path('M16 -29Q22 -33 22 -47Q26 -36 20 -31Z', gilt, 0.55);
      path('M17 -33L21 -44 20 -35Z', p.stone);
      path('M20 -53L18 -49 20 -46 22 -49Z', p.metal, 0.7);
    });
  }
  function blackthorn() {
    const metal = horiz(24, '#40394a', '#898392', '#504a61', '#393449', '#181927');
    const edge = horiz(22, '#865240', '#ffe5a0', '#d4934d', '#764034');
    path('M-25 -6L-24 -11 -10 -19H10L24 -12 26 -6 12 0 0 3 -14 0Z', metal, 1.4);
    path('M-22 -9L0 -.8 23 -9 24 -7 0 1Z', edge, 0.68);
    path('M-17 -33L-16 -18 -22 -9 0 -1 22 -9 17 -19 18 -33Z', metal, 1.25);
    path('M0 -29V-1L14 -6 11 -32Z', '#242136');
    both((s) => {
      path('M8 -4L9 -18 6 -26 13 -32 15 -21 17 -9Z', '#161425', 0.9);
      path('M10 -7L11 -21 9 -25 13 -22 14 -13Z', p.fire);
      path('M12 -11L12 -20 13 -16Z', p.white);
      path('M15 -3L13 -17Q21 -30 20 -50L25 -39 24 -18 28 -8Z', s < 0 ? '#5a546a' : '#403b54', 1.45);
      path('M16 -7L16 -16 21 -33 21 -13Z', s < 0 ? '#978391' : '#645b75');
      path('M21 -13L24 -32 24 -18 27 -8 17 -4Z', '#282538');
      path('M14 -13L22 -19 26 -17 25 -15 16 -10Z', edge, 0.72);
      path('M21 -47L23 -39 22 -28Z', '#c1b4af');
      path('M23 -29L28 -35 24 -20Z', s < 0 ? '#7b7482' : '#5a536b', 1.15);
      path('M20 -7L21 -11 24 -12 24 -9Z', p.fire);
    });
    path('M0 -31L10 -26 7 -14 0 1 -7 -14 -10 -26Z', metal, 1.15);
    path('M0 -28L7 -23 4 -14 0 -4 -5 -17 -6 -24Z', p.dark, 0.8);
    path('M0 -25L4 -20 0 -8 -4 -20Z', p.fire);
    glow(0, -18, 9, p.fire, 0.55);
    emblem(0, -18, 1.17);
    path('M-22 -37L-17 -42 9 -43 21 -38 18 -31 0 -25 -18 -31Z', metal, 1.3);
    path('M-20 -37L-11 -41 12 -41 20 -37 2 -32Z', '#24202e', 0.8);
    both((s) => {
      path('M0 -32L14 -35 21 -43 19 -31 0 -23Z', s < 0 ? '#73677a' : '#393549', 1);
      path('M0 -29L14 -33 17 -36 16 -32 0 -26Z', edge);
      path('M6 -28Q14 -31 14 -45L19 -39 17 -30 9 -24Z', s < 0 ? '#746a7f' : '#3e394e', 1);
      path('M10 -28L15 -39 15 -31Z', p.fire);
    });
    jewel(0, -28, 0.88);
  }

  function tower(tier: number) {
    ground();
    if (shock) ivorySpire();
    else blackthorn();
    if (tier >= 1)
      both(() => {
        path('M12 -5L16 -13 25 -15 26 -11 20 -9 17 -4Z', gold, 0.95);
        path('M14 -6L17 -11 24 -13 19 -10Z', brass);
        jewel(19, -12, 0.73);
      });
    if (tier === 2)
      both(() => {
        path('M20 -26L24 -40 30 -45 27 -30Z', gold, 1.1);
        path('M22 -30L27 -40 25 -32Z', p.mid);
        jewel(26, -39, 0.97);
        glow(26, -39, 6, p.fire, 0.55);
      });
  }
  const pearl = '#fff3d2',
    silver = '#bbbfbc',
    shade = '#69637a',
    skin = '#efac72';
  function head() {
    if (!shock) {
      path('M-9 5Q-10 -3 -6 -7Q-3 -11 3 -10L6 -11 5 -9Q10 -5 9 3L5 9 -6 8Z', horiz(9, p.dark, p.cloth, p.mid), 1.4);
      path('M-7 2Q-6 -7 3 -9Q-2 -6 -3 -3L3 -6Q-4 0 -5 4Z', p.hi);
      path('M-3 5Q-1 -3 5 -6Q10 -2 8 4L5 8 0 7Z', '#181324', 0.85);
      line('M-4 5Q-2 -3 5 -6Q8 -4 9 0', p.metal, 0.85);
      path('M-.5 0L4 1 3 3Q1 3 -.5 0M6 1L8 -.8Q8 2 6.3 2.5Z', p.white);
      glow(3, 1.5, 4, p.fire, 0.38);
      path('M-4 4Q1 7 8 4L6 9 -2 10 -6 7Z', p.mid, 0.7);
      line('M-2 6Q3 8 6 6', p.cloth, 1);
      return;
    }
    path('M-6 -3Q-3 -9 5 -6Q8 -5 7 -.3L8 2 6 5 -3 6 -6 3Z', grad(0, -3, 2, 6, '#aa5847', skin, '#cd6a4f'), 1.2);
    path('M-7 -2Q-9 4 -3 7L-3 1 0 -3Z', silver, 0.9);
    path('M-2 2Q2 5 7 3Q9 8 5 12L5 10 2 14Q-5 9 -5 3Z', grad(2, 3, -2, 13, pearl, silver, shade), 0.9);
    path('M-4 4Q-3 9 3 11L1 8 4 10 4 6Z', pearl);
    oval(2.6, 1, 1, 1.5, ink);
    oval(6.8, 0.5, 0.64, 1.2, ink);
    path('M-1 -1L3.8 .2Q2 -2 -1 -1.7M6.2 -.4L8 -1.7 6 -1.4Z', pearl, 0.44);
    path('M5 3Q2 1 -2 6L5 4Q8 6 9 5L7 3Z', pearl, 0.6, shade);
    path('M5 .6L7.6 2Q8 4 4 3.6L3.8 2.6', skin, 0.64, '#873e38');

    path('M-9 -4Q-11 -8 -9 -11L-14 -10Q-12 -17 -5 -17Q-2 -17 1 -13L7 -5Z', grad(-9, -14, -3, -2, p.cloth, p.mid, p.dark), 1.16);
    path('M-12 -12Q-7 -20 -2 -14L-7 -14 -5 -12 -9 -9 -8 -13Z', p.hi);
    path('M-9 -7Q-4 -9 5 -8L7 -4 -9 -3Z', brass, 0.7);
    line('M-8 -6Q-3 -8 5 -7', gold, 1);
    path(
      'M-13 -.7C-13 -4 -5 -6 4 -5.5Q12 -5 12 -2Q11 -.5 6 -2Q-.5 -3 -6 .6Q-13 3 -13 -.7Z',
      grad(-5, -5, -4, 1, p.cloth, p.mid, p.dark),
      1.2
    );
    line('M-11 -1Q-8 -4 1 -4.5', p.hi, 1);
    jewel(-3, -5, 0.6);
  }
  function staff() {
    path('M-1.2 12L-1.2 -10H1.3L.8 12 0 14Z', horiz(1.2, '#623938', '#da924e', '#754033'), 0.85);
    line('M-.7 -9L-.7 -3', gold, 0.62);
    for (const y of [10, -8, -6]) path('M-1.6 ' + y + 'h3.2v1.5h-3.2Z', p.metal, 0.62);
    at(0, -16, () => {
      both(() => {
        path(shock ? 'M0 7L-5 2 -3 2 -6 -5 -1 -1 -3 -.7 0 4Z' : 'M0 7Q-7 2 -4.5 -4Q-4 1 0 3Z', p.metal, 0.86);
        line(shock ? 'M-.7 5L-3.7 2M-3 1L-5 -3' : 'M-.7 5Q-4 2 -4 0', p.shine, 0.73);
      });
      jewel(0, 0, shock ? 0.88 : 1.05);
    });
  }
  function caster(phase: number, windup: number, cast: number, charge: number) {
    const breath = sin(phase),
      sway = 1.3 * sin(phase + 1.4),
      lean = cast * 2.3 - 1.7 * windup;
    const hx = 11.3 + 2.7 * cast + 1.3 * windup,
      hy = -13 + 0.42 * breath - 3 * windup - 1.1 * cast;
    const ang = 0.29 + 0.035 * breath - 0.28 * windup + (shock ? 0.39 : 0.71) * cast;
    oval(0, -1, 11, 3, '#1c1926aa');
    at(lean, -16 + 0.52 * breath - cast, () => {
      path(
        'M-3 -2Q-11 0 -14 ' +
          (6 + sway) +
          'Q-17 ' +
          (10 + sway) +
          ' -22 ' +
          (7 + sway) +
          'Q-20 13 -13 12L-16 14Q-9 17 -4 13L1 4Z',
        grad(-9, 2, -12, 14, p.cloth, p.mid, p.dark),
        1
      );
      path('M-4 .5Q-10 2 -14 ' + (8 + sway) + 'L-17 ' + (9 + sway) + 'Q-11 11 -4 .5Z', p.cloth);
      line('M-19 ' + (10 + sway) + ' Q-13 14 -7 7', p.metal, 0.7);
    });
    both(() => path('M2 -.3L2 -4 6 -4Q9 -4 8 -.8L6 0Z', '#543238', 1));
    path('M-4 -17Q-3 -10 -10 -3Q-3 0 8 -2L5 -14 4 -17Z', horiz(9, p.dark, p.cloth, p.mid), 1.1);
    path('M-6 -4L-2 -9 -3 -4 1 -7 2 -3Z', p.hi);
    line('M-8 -3Q-2 -.7 7 -2.5', p.metal, 0.82);
    path('M-5 -11L5 -11 6 -8 -6 -8Z', '#623634', 0.75);
    oval(2, -9.5, 1.4, 1.4, gold, 0.5);
    at(
      lean,
      -23 + 0.5 * breath + 1.1 * cast,
      () => {
        path('M-8 5Q-7 3 5 5L8 11Q-3 15 -9 11Z', p.mid, 1.1);
        head();
        path('M-10 5Q-4 6 1 10L7 8 6 11 1 14Q-7 13 -10 5Z', p.metal, 0.9);
        line('M-8 6.5L1 11', p.shine, 0.8);
        jewel(1, 11, 0.48);
      },
      1,
      1,
      0.115 * cast - 0.095 * windup
    );
    at(hx, hy, staff, 1, 1, ang);
    at(
      hx,
      hy,
      () => {
        path('M-4 -2Q-1 -3 1 -2Q4 -2 2 2L-3 2Z', skin, 1);
        line('M2 -.3H.1M1.9 1H0', '#a85744', 0.56);
        path('M-13 1Q-13 -2 -8 -2L-4 -3 -3 3Q-9 6 -13 4Z', grad(0, -3, 0, 5, p.cloth, p.mid, p.dark), 1);
        path('M-6 -3L-3 -3 -2 3 -5 4Z', p.metal, 0.76);
        line('M-10 0L-7 -.8', p.hi, 0.86);
      },
      1,
      1,
      Math.atan2(hy + 13, hx - 2)
    );
    const x = hx + 16 * sin(ang),
      y = hy - 16 * cos(ang);
    glow(x, y, 8 + 10 * charge, p.fire, 0.28 + 0.49 * charge);
    oval(x, y, 1 + charge * 1.3, 1.4 + charge, p.white);
    if (charge > 0) {
      at(x, y, () => path('M0 -9L1 -1 7 0 1 1 0 9 -1 1 -7 0 -1 -1Z', '#fffdeb'), charge, charge, .26);
    }
    return { x, y };
  }

  return { tower, caster };
}
