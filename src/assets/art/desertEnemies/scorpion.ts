import { ink, line, oval, shape, wash, joint, motion, type DesertAction } from './pose';

const amber = { sun: '#ffd18a', light: '#eda452', body: '#c77838', shade: '#8a4540', deep: '#512d3b' };
const olive = { sun: '#f0db8a', light: '#c5bb61', body: '#8c9345', shade: '#536343', deep: '#343b3c' };
type Shell = typeof amber;

function claw(ctx: CanvasRenderingContext2D, side: number, hit: number, wind: number, c: Shell) {
  ctx.save();
  ctx.translate(51 + hit * 9 - wind * 4, side * (31 + wind * 6 - hit * 4));
  ctx.scale(1, side); ctx.rotate(-.15 + wind * .16 - hit * .12);
  shape(ctx, wash(ctx, -18, 22, [[0, c.light], [.45, c.body], [1, c.deep]]), 2.8, p => {
    p.moveTo(-18, -7); p.bezierCurveTo(-20, -21, -5, -26, 8, -21);
    p.quadraticCurveTo(23, -18, 34, -8); p.lineTo(24, -8); p.lineTo(12, -12);
    p.quadraticCurveTo(2, -4, 6, 5); p.lineTo(20, 6); p.lineTo(31, 2);
    p.quadraticCurveTo(25, 20, 7, 20); p.quadraticCurveTo(-12, 18, -18, 5); p.closePath();
  });
  shape(ctx, c.sun, 0, p => {
    p.moveTo(-14, -10); p.quadraticCurveTo(-7, -22, 7, -18); p.lineTo(24, -10);
    p.lineTo(8, -12); p.quadraticCurveTo(-2, -11, -8, -1); p.lineTo(-13, 1);
  });
  ctx.save(); ctx.translate(2, 9); ctx.rotate(.16 - hit * .52);
  shape(ctx, wash(ctx, -5, 12, [[0, c.light], [1, c.shade]]), 2.2, p => {
    p.moveTo(-9, -3); p.quadraticCurveTo(8, 6, 25, -3); p.lineTo(30, -10);
    p.quadraticCurveTo(33, 6, 19, 12); p.quadraticCurveTo(1, 18, -9, 6);
  });
  line(ctx, c.sun, 1.7, p => { p.moveTo(-3, 0); p.quadraticCurveTo(10, 7, 23, 0); });
  ctx.restore();
  line(ctx, c.deep, 1.5, p => { p.moveTo(-12, -3); p.lineTo(-5, -6); p.moveTo(-8, 8); p.lineTo(-1, 11); });
  ctx.restore();
}

function leg(ctx: CanvasRenderingContext2D, x: number, phase: number, side: number, c: Shell) {
  const stride = Math.sin(phase) * 8, lift = Math.max(0, Math.cos(phase)) * 4;
  const kneeX = x - 12 + stride * .35, kneeY = side * (30 - lift * .3);
  const footX = x - 4 + stride, footY = side * (45 - lift * .4);
  shape(ctx, side < 0 ? c.shade : c.body, 2.3, p => {
    p.moveTo(x - 4, side * 11); p.lineTo(kneeX - 4, kneeY); p.lineTo(footX - 4, footY);
    p.lineTo(footX + 8, footY + side * 1); p.lineTo(footX + 4, footY - side * 4);
    p.lineTo(kneeX + 4, kneeY - side * 2); p.lineTo(x + 5, side * 12);
  });
  line(ctx, c.light, 1.7, p => { p.moveTo(x, side * 14); p.lineTo(kneeX, kneeY); p.lineTo(footX, footY - side * 2); });
  joint(ctx, kneeX, kneeY, 2.6, c.body);
}

function tail(ctx: CanvasRenderingContext2D, wind: number, hit: number, c: Shell) {
  ctx.save(); ctx.translate(-42, -1); ctx.rotate(-wind * .15);
  const points: readonly [number, number][] = [[0, 0], [-16, -4], [-28, -17], [-26, -34], [-10, -43], [8 + hit * 10, -32], [12 + hit * 32, -16 + hit * 3]];
  line(ctx, ink, 15, p => { p.moveTo(...points[0]); for (const point of points.slice(1)) p.lineTo(...point); });
  line(ctx, c.shade, 11, p => { p.moveTo(...points[0]); for (const point of points.slice(1)) p.lineTo(...point); });
  for (let i = 0; i < points.length - 1; i++) {
    const [x, y] = points[i], [nx, ny] = points[i + 1];
    const length = Math.hypot(nx - x, ny - y);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(ny - y, nx - x));
    shape(ctx, wash(ctx, -7, 7, [[0, c.sun], [.3, c.light], [.65, c.body], [1, c.shade]]), 2, p => {
      p.moveTo(0, -6); p.quadraticCurveTo(length * .5, -9, length - 1, -5);
      p.lineTo(length, 5); p.quadraticCurveTo(length * .5, 8, 0, 5);
    });
    ctx.restore();
  }
  const [tx, ty] = points[points.length - 1];
  ctx.translate(tx, ty);
  shape(ctx, wash(ctx, -9, 15, [[0, c.sun], [.4, c.body], [1, c.deep]]), 2.3, p => {
    p.moveTo(-4, -8); p.quadraticCurveTo(13, -12, 16, 2); p.quadraticCurveTo(16, 12, 7, 17);
    p.quadraticCurveTo(10, 5, 1, 5); p.quadraticCurveTo(-7, 2, -4, -8);
  });
  shape(ctx, '#47303d', 1.2, p => { p.moveTo(10, 9); p.lineTo(7, 17); p.lineTo(14, 12); });
  ctx.restore();
}

export function drawScorpion(ctx: CanvasRenderingContext2D, action: DesertAction, phase: number, small = false) {
  const c = small ? olive : amber, { cycle, wind, hit } = motion(action, phase);
  ctx.save(); ctx.translate(hit * 4 - wind * 3, Math.cos(cycle * 2) * .8);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) leg(ctx, -32 + i * 16, cycle + i * 1.5 + (side > 0 ? Math.PI : 0), side, c);
  for (const side of [-1, 1]) {
    shape(ctx, c.shade, 2.4, p => {
      p.moveTo(16, side * 14); p.lineTo(33, side * 20); p.lineTo(46, side * 30);
      p.lineTo(42, side * 37); p.lineTo(27, side * 28); p.lineTo(14, side * 22);
    });
    joint(ctx, 35, side * 26, 4, c.body);
  }
  shape(ctx, c.deep, 2.6, p => {
    p.moveTo(-48, 5); p.bezierCurveTo(-47, -27, 7, -33, 27, -9);
    p.quadraticCurveTo(35, 18, 7, 31); p.quadraticCurveTo(-30, 38, -48, 5);
  });
  shape(ctx, wash(ctx, -30, 28, [[0, c.sun], [.23, c.light], [.65, c.body], [1, c.shade]]), 3, p => {
    p.moveTo(-49, 0); p.bezierCurveTo(-48, -30, -9, -36, 17, -22);
    p.quadraticCurveTo(34, -12, 27, 12); p.quadraticCurveTo(7, 35, -29, 25); p.quadraticCurveTo(-46, 19, -49, 0);
  });
  for (let i = 0; i < 4; i++) {
    const x = -43 + i * 16;
    line(ctx, c.deep, 2.3, p => { p.moveTo(x, -20); p.bezierCurveTo(x + 10, -12, x + 11, 12, x + 1, 22); });
    line(ctx, c.sun, 1.8, p => { p.moveTo(x + 3, -19); p.quadraticCurveTo(x + 9, -10, x + 9, -2); });
  }
  shape(ctx, c.sun, 0, p => {
    p.moveTo(-41, -13); p.quadraticCurveTo(-27, -29, -8, -25); p.lineTo(6, -17);
    p.quadraticCurveTo(-19, -23, -37, -4);
  });
  shape(ctx, wash(ctx, -22, 23, [[0, c.sun], [.4, c.body], [1, c.shade]]), 2.7, p => {
    p.moveTo(10, -17); p.quadraticCurveTo(28, -27, 43, -11); p.lineTo(47, 0);
    p.lineTo(41, 15); p.quadraticCurveTo(24, 27, 10, 16); p.lineTo(17, 0);
  });
  for (const side of [-1, 1]) {
    oval(ctx, 35, side * 9, 6, 4.8, c.deep); oval(ctx, 36, side * 9, 3.8, 3.5, '#ffda81');
    oval(ctx, 38, side * 9, 1.7, 2.5, ink); oval(ctx, 35, side * 9 - 1.4, 1.1, 1, '#fff1bc');
    line(ctx, c.sun, 2.1, p => { p.moveTo(23, side * 17); p.lineTo(33, side * 18); p.lineTo(40, side * 13); });
    claw(ctx, side, hit, wind, c);
  }
  tail(ctx, wind, hit, c);
  ctx.restore();
}
