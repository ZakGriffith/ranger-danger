import { ink, line, oval, shape, wash } from '../forestEnemies/paint';

type Context = CanvasRenderingContext2D;
type Motion = 'swim' | 'move' | 'atk';

function eye(c: Context, x: number, y: number, iris: string) {
  oval(c, x, y, 5.3, 5.8, ink);
  oval(c, x + 0.4, y, 3.6, 4, iris);
  oval(c, x + 1.2, y - 0.6, 2.6, 3.3, '#211827');
  oval(c, x - 0.4, y - 2.2, 1.25, 1.25, '#fffce3');
}

export function drawOtter(c: Context, motion: Motion, phase: number) {
  const swim = motion === 'swim',
    bite = motion === 'atk' ? Math.sin(Math.PI * phase) ** 3 : 0;
  const cycle = phase * Math.PI * 2,
    gait = Math.sin(cycle);
  const fur = wash(c, -44, 0, [
    [0, '#bf7844'],
    [0.41, '#915032'],
    [0.8, '#633531'],
    [1, '#3d2932'],
  ]);
  c.save();
  c.translate(-2, swim ? 5 : -2 * Math.abs(gait));
  function leg(x: number, stride: number, front: boolean) {
    const dx = x + (swim ? -13 : stride * 10),
      y = swim ? -6 : 5 - Math.max(0, stride) * 9;
    shape(c, front ? '#753e2d' : '#422733', 2.6, (p) => {
      p.moveTo(x - 7, -18);
      p.quadraticCurveTo(x - 10, -5, dx - 5, y);
      p.quadraticCurveTo(dx + 9, y + 5, dx + 10, y - 1);
      p.quadraticCurveTo(dx + 10, y - 4, dx + 4, y - 4);
      p.lineTo(x + 5, -19);
    });
  }
  const tip = -16 + gait * (swim ? 10 : 6);
  shape(c, fur, 3, (p) => {
    p.moveTo(-13, -29);
    p.bezierCurveTo(-35, -35, -42, tip + 9, -62, tip);
    p.quadraticCurveTo(-68, tip + 6, -51, tip + 10);
    p.quadraticCurveTo(-29, -2, -11, -10);
  });
  line(c, '#bd7546', 2.2, (p) => {
    p.moveTo(-56, tip + 3);
    p.quadraticCurveTo(-45, tip + 7, -32, -20);
  });
  leg(-19, -gait, false);
  leg(16, gait, false);
  shape(c, fur, 3.4, (p) => {
    p.moveTo(-31, -15);
    p.bezierCurveTo(-31, -35, -10, -36, 4, -33);
    p.quadraticCurveTo(15, -35, 22, -44);
    p.lineTo(39, -32);
    p.bezierCurveTo(34, -11, 23, -4, 4, -5);
    p.quadraticCurveTo(-21, -2, -31, -15);
  });
  shape(c, '#e8ae6e', 0, (p) => {
    p.moveTo(-12, -9);
    p.quadraticCurveTo(14, -11, 18, -32);
    p.lineTo(35, -29);
    p.quadraticCurveTo(24, -2, -12, -9);
  });
  line(c, '#dd9050', 3, (p) => {
    p.moveTo(-25, -24);
    p.quadraticCurveTo(-17, -33, -3, -30);
  });
  leg(-21, gait, true);
  leg(15, -gait, true);
  for (const [x, step] of [
    [-21, gait],
    [15, -gait],
  ]) {
    oval(c, x, -17, 6.2, 6, '#753e2d');
    line(c, '#b56c39', 1.6, (p) => {
      p.moveTo(x - 5, -16);
      p.quadraticCurveTo(x - 6, -20, x, -21);
    });
    const paw = x + (swim ? -13 : step * 10);
    if (!swim) for (let j = 0; j < 2; j++) oval(c, paw + 4 + j * 3, 4 - Math.max(0, step) * 9, 1, 1.6, '#d39a66', -0.5);
  }
  c.translate(bite * 7, swim ? 3 : Math.cos(cycle) * 1.3);
  shape(c, fur, 3, (p) => {
    p.moveTo(9, -31);
    p.bezierCurveTo(2, -56, 31, -60, 41, -46);
    p.lineTo(50, -36);
    p.quadraticCurveTo(48, -20, 26, -24);
    p.quadraticCurveTo(14, -24, 9, -31);
  });
  oval(c, 12, -47, 7.5, 7.5, ink);
  oval(c, 12, -47, 5, 5, '#bc7846');
  oval(c, 13, -46, 3, 3, '#6a3831');
  line(c, '#e29854', 2.4, (p) => {
    p.moveTo(19, -49);
    p.quadraticCurveTo(28, -54, 36, -47);
  });
  shape(c, '#552d32', 2.4, (p) => {
    p.moveTo(28, -31);
    p.lineTo(48, -34);
    p.lineTo(46, -26 + bite * 7);
    p.quadraticCurveTo(35, -20 + bite * 8, 28, -31);
  });
  oval(c, 38, -26 + bite * 6, 8.6, 3.8, '#e4aa71');
  if (bite > 0.4) oval(c, 44, -28 + bite * 4, 1.8, 2.1, '#fff0ce');
  shape(c, '#ffda99', 2, (p) => {
    p.moveTo(18, -34);
    p.quadraticCurveTo(32, -31, 36, -40);
    p.quadraticCurveTo(55, -42, 52, -32);
    p.quadraticCurveTo(43, -25, 32, -28);
    p.quadraticCurveTo(23, -27, 18, -34);
  });
  eye(c, 30, -41, '#f5bd53');
  oval(c, 49, -39, 5.6, 3.9, ink, -0.15);
  oval(c, 48, -40, 2, 0.9, '#b5917a');
  for (let i = 0; i < 3; i++)
    line(c, '#ffe4ac', 1.3, (p) => {
      p.moveTo(34, -32 + i);
      p.lineTo(15 - i * 2, -35 + i * 5);
    });
  c.restore();
}

export function drawSalamander(c: Context, motion: Motion, phase: number) {
  const swim = motion === 'swim',
    strike = motion === 'atk' ? Math.sin(Math.PI * phase) ** 4 : 0;
  const cycle = phase * Math.PI * 2,
    stride = Math.sin(cycle);
  const skin = wash(c, -37, 3, [
    [0, '#588487'],
    [0.25, '#36576a'],
    [0.7, '#27364a'],
    [1, '#37293c'],
  ]);
  c.save();
  c.translate(-4, swim ? 3 : 0);
  const ty = -23 + stride * (swim ? 16 : 9);
  shape(c, skin, 3, (p) => {
    p.moveTo(-9, -29);
    p.bezierCurveTo(-35, -34, -45, ty + 12, -61, ty - 5);
    p.quadraticCurveTo(-59, ty + 21, -18, -7);
    p.lineTo(-6, -13);
  });
  line(c, '#e57331', 3, (p) => {
    p.moveTo(-55, ty + 2);
    p.quadraticCurveTo(-48, ty + 11, -28, -20);
  });
  function foot(x: number, step: number, far: boolean) {
    const dx = x + (swim ? -12 : 7 * step),
      y = far ? -16 : 4 - Math.max(0, step) * 6;
    for (const [color, width] of [
      [ink, 11],
      ['#3f5d66', 6],
    ] as const)
      line(c, color, width, (p) => {
        p.moveTo(x, -17);
        p.lineTo(x - 8, y - 7);
        p.lineTo(dx, y);
      });
    for (let i = -1; i <= 1; i++) oval(c, dx + 2 + i * 4, y + 2, 2.3, 4, '#ec8945', -0.4 - i * 0.5);
  }
  foot(-19, -stride, true);
  foot(17, stride, true);
  shape(c, skin, 3.4, (p) => {
    p.moveTo(-32, -16);
    p.bezierCurveTo(-26, -36, 5, -41, 26, -27);
    p.bezierCurveTo(41, -5, 12, 2, -14, -5);
    p.quadraticCurveTo(-26, -7, -32, -16);
  });
  line(c, '#83aaa0', 2.4, (p) => {
    p.moveTo(-24, -24);
    p.quadraticCurveTo(-11, -35, 5, -31);
  });
  for (const [x, y, rx, ry] of [
    [-24, -20, 4, 3],
    [-14, -26, 6, 4],
    [-9, -14, 3, 3],
    [-1, -22, 4, 5],
    [8, -27, 4, 3],
    [9, -12, 5, 3],
    [-34, -17, 2, 2],
  ]) {
    oval(c, x, y, rx + 1, ry + 1, '#202b38');
    oval(c, x, y, rx, ry, '#ee7a32', -0.3);
    oval(c, x - 1, y - 1, rx * 0.67, ry * 0.55, '#ffc64e');
  }
  foot(-18, stride, false);
  foot(18, -stride, false);
  for (const x of [-18, 18]) {
    oval(c, x, -17, 5, 4.8, '#3f5d66');
    oval(c, x - 1, -19, 2.5, 1.6, '#799899');
    oval(c, x - 5, -12, 2.4, 2.1, '#fb9f38');
  }
  c.translate(strike * 10, Math.cos(cycle) * 1.5);
  shape(c, '#ffac59', 3, (p) => {
    p.moveTo(15, -20);
    p.lineTo(51, -21 + strike * 13);
    p.quadraticCurveTo(41, -3 + strike * 9, 21, -9);
  });
  shape(c, '#672f43', 2, (p) => {
    p.moveTo(23, -19);
    p.lineTo(51, -20 + strike * 11);
    p.lineTo(54, -29);
  });
  shape(c, skin, 3.2, (p) => {
    p.moveTo(8, -22);
    p.quadraticCurveTo(6, -38, 22, -40);
    p.bezierCurveTo(44, -46, 60, -35, 56, -23 - strike * 5);
    p.quadraticCurveTo(51, -17 - strike * 4, 34, -19);
    p.quadraticCurveTo(17, -12, 8, -22);
  });
  line(c, '#f7a046', 3, (p) => {
    p.moveTo(15, -24);
    p.quadraticCurveTo(25, -19, 33, -23);
    p.lineTo(52, -25 - strike * 4);
  });
  oval(c, 18, -32, 4, 3, '#ff993c');
  oval(c, 27, -37, 3, 2, '#ffd068');
  eye(c, 36, -35, '#ff9f31');
  oval(c, 51, -31 - strike * 3, 2, 1.7, ink);
  c.restore();
}
