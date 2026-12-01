import { line, oval, shape, wash, motion, type DesertAction } from './pose';

function shard(ctx: CanvasRenderingContext2D, angle: number, radius: number, length: number, far: boolean) {
  ctx.save(); ctx.rotate(angle); ctx.translate(radius, 0);
  shape(ctx, wash(ctx, -11, 13, [[0, far ? '#a59887' : '#ffda8b'], [.32, '#d99a49'], [.72, '#ad6844'], [1, '#6b3c4b']]), 2.1, p => {
    p.moveTo(-6, -7); p.lineTo(4, -12); p.lineTo(length, -7); p.lineTo(length + 7, -1); p.lineTo(length - 1, 5);
    p.lineTo(4, 12); p.lineTo(-7, 6); p.lineTo(-11, 0);
  });
  shape(ctx, '#eed6a6', 0, p => { p.moveTo(-5, -6); p.lineTo(4, -9); p.lineTo(length - 1, -5); p.lineTo(length + 3, -1); p.lineTo(7, -3); p.lineTo(0, -1); });
  line(ctx, '#6f5b5b', 1.3, p => { p.moveTo(1, 5); p.lineTo(6, 1); p.lineTo(12, 4); p.lineTo(16, 0); });
  line(ctx, '#d2b17b', .9, p => { p.moveTo(4, -7); p.lineTo(13, -5); });
  ctx.restore();
}

export function drawSunMote(ctx: CanvasRenderingContext2D, action: DesertAction, phase: number) {
  const { cycle, wind, hit } = motion(action, phase);
  ctx.save(); ctx.translate(0, -51 + Math.cos(cycle) * 4); ctx.rotate(-.12 + Math.sin(cycle) * .08);
  const halo = ctx.createRadialGradient(-4, -4, 8, 0, 0, 45 + hit * 5);
  halo.addColorStop(0, '#e7b8692a'); halo.addColorStop(.5, '#e6ac5d12'); halo.addColorStop(1, '#dba55b00');
  oval(ctx, 0, 0, 45 + hit * 5, 45 + hit * 5, halo);
  for (let i = 0; i < 4; i++) shard(ctx, i * Math.PI / 2 + .4, 34 + wind * 3, 11 + i % 2 * 6, true);
  shape(ctx, wash(ctx, -35, 34, [[0, '#ffce70'], [.28, '#d48b3b'], [.72, '#a45b3c'], [1, '#643443']]), 2.9, p => {
    p.moveTo(-32, -12); p.lineTo(-23, -29); p.lineTo(-6, -35); p.lineTo(14, -31); p.lineTo(29, -17);
    p.lineTo(34, 3); p.lineTo(25, 23); p.lineTo(9, 33); p.lineTo(-11, 31); p.lineTo(-29, 16); p.lineTo(-35, 1);
  });
  shape(ctx, '#ffdc86', 0, p => {
    p.moveTo(-28, -12); p.lineTo(-21, -25); p.lineTo(-5, -31); p.lineTo(12, -28);
    p.lineTo(23, -18); p.lineTo(11, -21); p.lineTo(-5, -26); p.lineTo(-18, -19); p.lineTo(-23, -4);
  });
  const core = ctx.createRadialGradient(-9, -11, 2, -2, -3, 25);
  core.addColorStop(0, '#fff1c0'); core.addColorStop(.18, '#ffe096'); core.addColorStop(.55, '#efac4f'); core.addColorStop(1, '#c16c3e');
  shape(ctx, core, 2, p => {
    p.moveTo(-21, -9); p.lineTo(-10, -24); p.lineTo(6, -23); p.lineTo(21, -9); p.lineTo(24, 7);
    p.lineTo(12, 23); p.lineTo(-6, 24); p.lineTo(-20, 10); p.lineTo(-25, 0);
  });
  shape(ctx, '#f9dea7', 0, p => { p.moveTo(-16, -9); p.lineTo(-8, -20); p.lineTo(4, -20); p.lineTo(12, -12); p.lineTo(1, -13); p.lineTo(-10, -2); });
  const cracks = [[-18, -10, -9, -8, -6, 1, 5, 7, 10, 22], [7, -23, 2, -10, 8, -4, 22, 0], [-24, 3, -13, 5, -10, 19]];
  for (const points of cracks) {
    line(ctx, '#81564e', 2.5, p => { for (let i = 0; i < points.length; i += 2) i ? p.lineTo(points[i], points[i + 1]) : p.moveTo(points[i], points[i + 1]); });
    line(ctx, '#f3cc82', .8, p => { for (let i = 0; i < points.length; i += 2) i ? p.lineTo(points[i] - .8, points[i + 1]) : p.moveTo(points[i] - .8, points[i + 1]); });
  }
  oval(ctx, -6, -4, 2.4, 4.5, '#fff0b6', -.5); oval(ctx, 8, 9, 1.2, 2.4, '#efc980', -.4);
  for (let i = 0; i < 4; i++) shard(ctx, i * Math.PI / 2 - .35, 34 + hit * 5, 15 - i % 2 * 3, false);
  for (const [x, y, angle] of [[-27, -18, -.7], [21, -25, .3], [28, 15, .7], [-18, 26, -.3]]) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    shape(ctx, wash(ctx, -5, 6, [[0, '#dac398'], [1, '#74616a']]), 1.4, p => { p.moveTo(-4, -5); p.lineTo(5, -4); p.lineTo(5, 5); p.lineTo(-3, 6); });
    oval(ctx, 0, 0, 1.5, 1.4, '#5a4d55'); ctx.restore();
  }
  line(ctx, '#bd926570', 1.4, p => { p.moveTo(-10, 35); p.quadraticCurveTo(-17, 48, -7, 55); p.moveTo(12, 34); p.quadraticCurveTo(19, 45, 10, 52); });
  for (const [x, y] of [[-8, 47], [11, 44], [3, 57]]) oval(ctx, x + Math.sin(cycle + y) * 2, y, 1.2, 2.1, '#d6b67f85');
  ctx.restore();
}
