import { ink, line, oval, shape, wash, motion, type DesertAction } from './pose';

const amber = { sun: '#ffd18a', light: '#eda452', body: '#c77838', shade: '#8a4540', deep: '#512d3b' };
const olive = { sun: '#f0db8a', light: '#c5bb61', body: '#8c9345', shade: '#536343', deep: '#343b3c' };
type Shell = typeof amber;

function claw(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, hit: number, c: Shell) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  shape(ctx, wash(ctx, -20, 21, [[0, c.light], [.48, c.body], [1, c.deep]]), 3.1, p => {
    p.moveTo(-17, -4); p.bezierCurveTo(-24, -21, -4, -29, 13, -19);
    p.lineTo(34, -6); p.lineTo(40, -11); p.quadraticCurveTo(42, 3, 29, 8);
    p.lineTo(12, 8); p.quadraticCurveTo(5, 23, -8, 17); p.quadraticCurveTo(-20, 13, -17, -4);
  });
  shape(ctx, c.sun, 0, p => {
    p.moveTo(-15, -9); p.quadraticCurveTo(-12, -22, 5, -18); p.lineTo(25, -7);
    p.lineTo(10, -10); p.lineTo(4, -6); p.quadraticCurveTo(-7, -11, -13, -2);
  });
  shape(ctx, c.shade, 0, p => { p.moveTo(-10, 6); p.quadraticCurveTo(5, 13, 14, 0); p.lineTo(28, 2); p.lineTo(13, 7); p.quadraticCurveTo(5, 22, -8, 15); });
  ctx.save(); ctx.translate(0, 16); ctx.rotate(.12 - hit * .45);
  shape(ctx, wash(ctx, -2, 14, [[0, c.light], [1, c.shade]]), 2.6, p => {
    p.moveTo(-8, -3); p.quadraticCurveTo(11, 5, 27, -1); p.lineTo(36, -8);
    p.quadraticCurveTo(37, 7, 20, 12); p.quadraticCurveTo(0, 19, -8, 8);
  });
  line(ctx, c.sun, 1.8, p => { p.moveTo(-2, 2); p.quadraticCurveTo(13, 9, 27, 2); });
  ctx.restore();
  line(ctx, c.deep, 1.6, p => { p.moveTo(-12, -1); p.lineTo(-6, -4); p.moveTo(-8, 7); p.lineTo(-2, 8); });
  ctx.restore();
}

function leg(ctx: CanvasRenderingContext2D, x: number, phase: number, far: boolean, c: Shell) {
  const stride = Math.sin(phase) * 10, lift = Math.max(0, Math.cos(phase)) * 6;
  const kneeX = x - 15 + stride * .4, kneeY = far ? -14 : 15;
  const footX = x + 2 + stride, footY = (far ? -7 : 28) - lift;
  shape(ctx, far ? c.shade : c.body, 2.6, p => {
    p.moveTo(x - 5, -1); p.lineTo(kneeX - 5, kneeY - 2); p.lineTo(kneeX - 3, kneeY + 5);
    p.lineTo(footX - 3, footY + 2); p.lineTo(footX + 10, footY + 2); p.lineTo(footX + 5, footY - 2);
    p.lineTo(kneeX + 5, kneeY); p.lineTo(x + 5, -4);
  });
  if (!far) line(ctx, c.light, 2.2, p => { p.moveTo(x - 2, 0); p.lineTo(kneeX, kneeY); p.lineTo(footX, footY); });
}

export function drawScorpion(ctx: CanvasRenderingContext2D, action: DesertAction, phase: number, small = false) {
  const c = small ? olive : amber, { cycle, wind, hit } = motion(action, phase);
  ctx.save(); ctx.translate(-7 + hit * 5 - wind * 4, -29 + Math.cos(cycle * 2) * 1.8);
  for (let i = 0; i < 4; i++) leg(ctx, -31 + i * 15, cycle + i * 1.5, true, c);
  ctx.save(); ctx.translate(-35, -10); ctx.rotate(-wind * .14 + hit * .42);
  const tail = [[0, 0], [-20, -9], [-32, -29], [-29, -52], [-11, -68], [12, -69], [29, -52]];
  line(ctx, ink, 17, p => { p.moveTo(...tail[0] as [number, number]); for (const point of tail.slice(1)) p.lineTo(...point as [number, number]); });
  line(ctx, c.shade, 12, p => { p.moveTo(...tail[0] as [number, number]); for (const point of tail.slice(1)) p.lineTo(...point as [number, number]); });
  for (let i = 0; i < tail.length - 1; i++) {
    const [x, y] = tail[i], [nx, ny] = tail[i + 1];
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(ny - y, nx - x));
    const length = Math.hypot(nx - x, ny - y);
    shape(ctx, wash(ctx, -8, 8, [[0, c.sun], [.32, c.light], [.6, c.body], [1, c.shade]]), 2.5, p => {
      p.moveTo(0, -7); p.quadraticCurveTo(length * .6, -11, length - 2, -5);
      p.lineTo(length - 2, 6); p.quadraticCurveTo(length * .5, 10, 0, 6);
    });
    ctx.restore();
  }
  shape(ctx, wash(ctx, -61, -24, [[0, c.sun], [.4, c.body], [1, c.deep]]), 2.8, p => {
    p.moveTo(23, -56); p.quadraticCurveTo(37, -66, 44, -51); p.quadraticCurveTo(48, -34, 31, -25);
    p.quadraticCurveTo(39, -41, 29, -40); p.quadraticCurveTo(19, -43, 23, -56);
  });
  shape(ctx, '#47303d', 1.5, p => { p.moveTo(32, -34); p.lineTo(31, -25); p.lineTo(38, -32); });
  ctx.restore();
  shape(ctx, wash(ctx, -30, 20, [[0, c.light], [.4, c.body], [1, c.deep]]), 3.3, p => {
    p.moveTo(-42, -10); p.bezierCurveTo(-49, -30, -20, -38, 8, -28);
    p.quadraticCurveTo(33, -21, 34, 0); p.quadraticCurveTo(20, 25, -13, 22);
    p.quadraticCurveTo(-40, 18, -42, -10);
  });
  for (let i = 0; i < 4; i++) {
    const x = -38 + i * 15;
    shape(ctx, wash(ctx, -30, 13, [[0, c.sun], [.28, c.light], [.65, c.body], [1, c.shade]]), 2.2, p => {
      p.moveTo(x, -19); p.quadraticCurveTo(x + 6, -34, x + 17, -22);
      p.quadraticCurveTo(x + 23, -2, x + 10, 14); p.lineTo(x - 2, 10); p.quadraticCurveTo(x + 6, -5, x, -19);
    });
    shape(ctx, c.sun, 0, p => { p.moveTo(x + 4, -20); p.quadraticCurveTo(x + 10, -26, x + 14, -18); p.lineTo(x + 15, -10); p.lineTo(x + 8, -13); });
  }
  for (const far of [true, false]) {
    const y = far ? -15 : 19;
    shape(ctx, c.shade, 2.7, p => { p.moveTo(19, y - 6); p.lineTo(39, y - 9); p.lineTo(49, y + 3); p.lineTo(42, y + 11); p.lineTo(24, y + 6); });
    claw(ctx, 48 + hit * 6, y + (far ? -10 : 12), far ? -.2 : .14, hit, c);
    if (far) {
      shape(ctx, wash(ctx, -26, 18, [[0, c.light], [.45, c.body], [1, c.shade]]), 3, p => {
        p.moveTo(8, -20); p.quadraticCurveTo(24, -32, 37, -16); p.lineTo(42, 0);
        p.lineTo(35, 16); p.lineTo(19, 20); p.lineTo(9, 9);
      });
      for (const [x, y] of [[22, -12], [35, -7]]) {
        oval(ctx, x, y, 6, 5.2, c.deep); oval(ctx, x + 1, y, 3.5, 3.6, '#ffdc83'); oval(ctx, x + 2, y + .3, 1.6, 2.7, ink);
        oval(ctx, x, y - 1.5, 1.1, 1, '#fff0c5');
      }
      line(ctx, c.sun, 3.2, p => { p.moveTo(15, -18); p.lineTo(24, -16); p.moveTo(30, -14); p.lineTo(40, -11); });
      line(ctx, c.deep, 2.1, p => { p.moveTo(30, 8); p.lineTo(40, 4); p.moveTo(36, 12); p.lineTo(44, 9); });
    }
  }
  for (let i = 0; i < 4; i++) leg(ctx, -31 + i * 15, cycle + i * 1.5 + Math.PI, false, c);
  ctx.restore();
}
