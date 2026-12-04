import { ink, line, oval, shape, wash, joint, segment, motion, type DesertAction } from './pose';

function leg(ctx: CanvasRenderingContext2D, x: number, phase: number, side: number) {
  const stride = Math.sin(phase) * 9, lift = Math.max(0, Math.cos(phase)) * 4;
  const kneeX = x - 12 + stride * .35, kneeY = side * (35 - lift * .25);
  const footX = x + stride, footY = side * (49 - lift * .35);
  segment(ctx, x, side * 17, kneeX, kneeY, 5.8, '#9cad83', '#4a6158');
  joint(ctx, kneeX, kneeY, 3.7, '#768e70');
  segment(ctx, kneeX, kneeY, footX, footY, 3.8, '#b7bd8c', '#45594e');
  line(ctx, ink, 1.8, p => { p.moveTo(footX, footY); p.lineTo(footX + 8, footY + side * 1); p.lineTo(footX + 13, footY - side * 3); });
}

export function drawScarab(ctx: CanvasRenderingContext2D, action: DesertAction, phase: number, ironback = false) {
  const { cycle, wind, hit } = motion(action, phase);
  const upper = ironback ? '#c5cbb9' : '#82d5ad';
  const middle = ironback ? '#88958b' : '#339d87';
  const deep = '#303e4b';
  ctx.save(); ctx.translate(-wind * 3 + hit * 6, Math.cos(cycle * 2) * .7);
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) leg(ctx, -37 + i * 24, cycle + i * 1.8 + (side > 0 ? Math.PI : 0), side);
  shape(ctx, deep, 3, p => {
    p.moveTo(-58, 2); p.bezierCurveTo(-64, -25, -26, -39, 13, -24);
    p.quadraticCurveTo(37, -1, 21, 25); p.bezierCurveTo(-9, 48, -52, 36, -58, 2);
  });
  shape(ctx, wash(ctx, -36, 33, [[0, upper], [.35, middle], [1, '#385c60']]), 3.1, p => {
    p.moveTo(-59, -2); p.bezierCurveTo(-59, -32, -28, -42, -2, -33);
    p.quadraticCurveTo(26, -29, 28, -5); p.quadraticCurveTo(29, 24, -3, 33);
    p.bezierCurveTo(-28, 42, -58, 25, -59, -2);
  });
  shape(ctx, ironback ? '#d9dfbd' : '#bce4b0', 0, p => {
    p.moveTo(-51, -15); p.bezierCurveTo(-38, -33, -17, -35, 2, -25);
    p.quadraticCurveTo(-26, -30, -43, -9); p.lineTo(-51, -2);
  });
  shape(ctx, ironback ? '#a5b5a1' : '#6dc29d', 0, p => {
    p.moveTo(-49, 5); p.quadraticCurveTo(-22, 13, 17, 6); p.quadraticCurveTo(3, 28, -21, 28);
    p.quadraticCurveTo(-42, 23, -49, 5);
  });
  line(ctx, '#293d43', 2.8, p => { p.moveTo(-55, 0); p.bezierCurveTo(-32, 2, -2, 1, 26, -2); });
  line(ctx, '#d5d9a9', 1.3, p => { p.moveTo(-49, -3); p.quadraticCurveTo(-13, -2, 17, -4); });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = -40 + i * 20;
      line(ctx, ironback ? '#66766f' : '#286d68', 1.1, p => { p.moveTo(x - 3, side * 25); p.quadraticCurveTo(x + 8, side * 19, x + 7, side * 7); });
      oval(ctx, x - 1, side * 27, 1.2, 1, '#c5b58a');
    }
  }
  if (ironback) {
    for (let i = 0; i < 3; i++) {
      const x = -42 + i * 20;
      shape(ctx, wash(ctx, -32, 35, [[0, '#e2dbc2'], [.3, '#bcc3b4'], [.65, '#8b9b94'], [1, '#5b6b70']]), 2, p => {
        p.moveTo(x - 5, -28); p.quadraticCurveTo(x + 9, -10, x + 4, 2);
        p.quadraticCurveTo(x + 13, 18, x + 2, 31); p.lineTo(x + 10, 28);
        p.quadraticCurveTo(x + 20, 8, x + 12, 0); p.quadraticCurveTo(x + 17, -16, x + 3, -31);
      });
      line(ctx, '#f4e4b7', 1.4, p => { p.moveTo(x - 1, -25); p.quadraticCurveTo(x + 9, -9, x + 7, -1); });
      joint(ctx, x + 4, -24, 2.2, '#b8a478'); joint(ctx, x + 9, 24, 2.2, '#b8a478');
    }
  }
  shape(ctx, wash(ctx, -25, 24, [[0, '#c8c99a'], [.45, middle], [1, deep]]), 2.7, p => {
    p.moveTo(16, -16); p.quadraticCurveTo(31, -29, 47, -15); p.lineTo(54, -3);
    p.lineTo(48, 16); p.quadraticCurveTo(30, 29, 17, 14); p.quadraticCurveTo(24, -1, 16, -16);
  });
  shape(ctx, wash(ctx, -14, 15, [[0, '#c5bb86'], [.45, '#879375'], [1, deep]]), 2.4, p => {
    p.moveTo(39, -10); p.quadraticCurveTo(55, -18, 65, -6); p.lineTo(66, 5);
    p.quadraticCurveTo(52, 18, 40, 11); p.lineTo(46, 0);
  });
  for (const side of [-1, 1]) {
    oval(ctx, 56, side * 9, 4, 3.4, '#27333a'); oval(ctx, 58, side * 9, 2.1, 2.1, '#f1cc7f');
    oval(ctx, 57, side * 9 - 1, .8, .7, '#fff0bd');
  }
  ctx.save(); ctx.translate(hit * 4, -wind * 3);
  shape(ctx, wash(ctx, -22, 10, [[0, '#f3e0ad'], [.4, '#c9b284'], [1, '#7c7270']]), 2.4, p => {
    p.moveTo(49, -1); p.quadraticCurveTo(70, -3, 77, -15); p.lineTo(79, -23);
    p.quadraticCurveTo(93, -7, 78, 5); p.quadraticCurveTo(65, 13, 52, 8); p.closePath();
  });
  line(ctx, '#f5e7b9', 1.7, p => { p.moveTo(55, 1); p.quadraticCurveTo(75, 0, 80, -14); });
  ctx.restore();
  line(ctx, '#cad09c', 2, p => { p.moveTo(28, -17); p.quadraticCurveTo(34, -21, 42, -16); });
  ctx.restore();
}
