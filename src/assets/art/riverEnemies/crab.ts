import { line, oval, shape, wash } from '../forestEnemies/paint';

const TAU = Math.PI * 2;

function leg(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, step: number, rear: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + step * .10);
  const plate = wash(ctx, -4, 27, [[0, '#9fb3a5'], [.24, '#607e80'], [.58, '#405e6a'], [1, '#303743']]);
  const tip = wash(ctx, 13, 32, [[0, '#5f7f7e'], [.55, '#465b69'], [1, '#2b3440']]);
  const foot = Math.max(0, step) * 3;

  shape(ctx, rear ? '#3e4650' : tip, 2.4, p => {
    p.moveTo(-4, 15); p.quadraticCurveTo(-9, 24 - foot, -6, 31 - foot);
    p.quadraticCurveTo(-4, 36 - foot, -1, 30 - foot);
    p.bezierCurveTo(0, 26 - foot, 4, 22, 5, 17); p.quadraticCurveTo(2, 12, -4, 15);
  });
  shape(ctx, rear ? '#52646a' : plate, 2.8, p => {
    p.moveTo(7, -3); p.bezierCurveTo(2, -9, -4, -3, -8, 4);
    p.bezierCurveTo(-11, 9, -9, 16, -5, 19); p.quadraticCurveTo(2, 20, 6, 12);
    p.quadraticCurveTo(11, 3, 7, -3);
  });
  if (!rear) {
    shape(ctx, '#789698', 0, p => {
      p.moveTo(4, -4); p.bezierCurveTo(-4, -2, -8, 8, -7, 13);
      p.quadraticCurveTo(-4, 11, 0, 6); p.quadraticCurveTo(6, 1, 4, -4);
    });
    line(ctx, '#b7c5ab', 1.45, p => { p.moveTo(-5, 4); p.quadraticCurveTo(-1, -2, 3, -2); });
  }
  ctx.restore();
}

function pincer(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, gape: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  const copper = wash(ctx, -17, 20, [[0, '#de9865'], [.29, '#b4674b'], [.65, '#8f493e'], [1, '#552f36']]);
  const lower = wash(ctx, -4, 22, [[0, '#b97556'], [.51, '#99523f'], [1, '#64353b']]);
  shape(ctx, copper, 2.7, p => {
    p.moveTo(-13, -7); p.bezierCurveTo(-17, -16, -24, -13, -26, -7);
    p.bezierCurveTo(-29, 0, -27, 7, -20, 10); p.quadraticCurveTo(-13, 11, -10, 4);
  });
  shape(ctx, lower, 2.9, p => {
    p.moveTo(-9, -11); p.bezierCurveTo(-19, -11, -22, 3, -17, 11);
    p.bezierCurveTo(-13, 22, 7, 24, 19, 17 + gape);
    p.quadraticCurveTo(22, 15 + gape, 16, 13 + gape);
    p.quadraticCurveTo(9, 13 + gape, 4, 8 + gape * .6); p.lineTo(3, 5 + gape * .4);
    p.quadraticCurveTo(-3, 7, -6, 2); p.quadraticCurveTo(-10, -3, -9, -11);
  });
  shape(ctx, copper, 2.8, p => {
    p.moveTo(-15, 4); p.bezierCurveTo(-19, -7, -14, -16, -4, -17);
    p.bezierCurveTo(9, -19, 21, -13, 25, 3 - gape);
    p.quadraticCurveTo(25, 7 - gape, 21, 3 - gape);
    p.lineTo(14, -1 - gape * .65); p.lineTo(10, 1 - gape * .45);
    p.lineTo(6, -1 - gape * .35); p.quadraticCurveTo(2, 5, 0, 7);
    p.quadraticCurveTo(-8, 10, -15, 4);
  });
  shape(ctx, '#d59060', 0, p => {
    p.moveTo(-13, -7); p.bezierCurveTo(-8, -16, 9, -16, 16, -9);
    p.quadraticCurveTo(9, -12, 2, -10); p.lineTo(1, -12); p.quadraticCurveTo(-8, -11, -13, -7);
  });
  shape(ctx, '#aa6047', 0, p => {
    p.moveTo(-14, 10); p.quadraticCurveTo(-7, 14, -3, 10);
    p.quadraticCurveTo(1, 17, 11, 17); p.quadraticCurveTo(-3, 22, -14, 10);
  });
  ctx.restore();
}

export function drawRiverCrab(ctx: CanvasRenderingContext2D, attacking: boolean, phase: number) {
  const scuttle = attacking ? 0 : Math.sin(phase * TAU);
  const reach = attacking ? Math.sin(Math.PI * phase) ** 2 : 0;
  const snap = attacking ? 1 - Math.abs(phase - 3 / 7) * 9 : 0;
  const closer = Math.max(0, snap);
  const sway = scuttle * 1.2;

  leg(ctx, 16, -11, -.29, scuttle, true);
  leg(ctx, 29, -10, -.50, -scuttle, true);
  leg(ctx, -12, -16, .50, -scuttle, true);
  leg(ctx, -36, -18, .62, scuttle, false);
  leg(ctx, -24, -12, .42, -scuttle, false);
  leg(ctx, 16, -6, -.30, scuttle, false);

  ctx.translate(sway, 0);
  pincer(ctx, 38 + reach * 7, -10 - reach * 6, -.23 + reach * .12, 4 - closer * 5, .79);

  shape(ctx, wash(ctx, -33, 8, [[0, '#70564c'], [.54, '#aa7d58'], [1, '#5a3c3c']]), 2.8, p => {
    p.moveTo(-34, -19); p.bezierCurveTo(-30, -30, -9, -33, 12, -28);
    p.quadraticCurveTo(31, -25, 32, -15); p.bezierCurveTo(29, -3, 17, 5, -2, 7);
    p.quadraticCurveTo(-21, 8, -31, -3); p.quadraticCurveTo(-36, -9, -34, -19);
  });
  shape(ctx, '#344450', 2.1, p => {
    p.moveTo(-20, -23); p.quadraticCurveTo(1, -29, 19, -27); p.quadraticCurveTo(32, -26, 30, -17);
    p.quadraticCurveTo(25, -8, 14, -7); p.quadraticCurveTo(4, -13, -4, -8);
    p.quadraticCurveTo(-17, -10, -20, -23);
  });
  shape(ctx, '#c39265', 0, p => {
    p.moveTo(-24, -13); p.quadraticCurveTo(-14, -7, -5, -9); p.lineTo(-4, -6);
    p.quadraticCurveTo(-11, -1, -19, -5); p.quadraticCurveTo(-22, -8, -24, -13);
  });
  shape(ctx, '#e0b17e', 0, p => {
    p.moveTo(-8, -3); p.quadraticCurveTo(4, -5, 9, -10); p.quadraticCurveTo(13, -8, 12, -5);
    p.quadraticCurveTo(3, 2, -8, -3);
  });
  shape(ctx, '#d3a475', 0, p => {
    p.moveTo(14, -5); p.quadraticCurveTo(23, -9, 27, -15); p.quadraticCurveTo(28, -9, 23, -5);
    p.quadraticCurveTo(16, 1, 10, 1);
  });
  for (const [x, y, rotation, scale] of [[0, -17, .20, 1], [22, -18, -.33, .82]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);
    shape(ctx, '#f5c775', 2, p => {
      p.moveTo(-6, -3); p.quadraticCurveTo(-1, -5, 6, -2); p.quadraticCurveTo(6, 4, 0, 4);
      p.quadraticCurveTo(-5, 4, -6, -3);
    });
    oval(ctx, 1.4, -.6, 2.2, 2.6, '#35232d');
    oval(ctx, 2.1, -1.6, .7, .8, '#fff0bd');
    ctx.restore();
  }

  const shell = wash(ctx, -47, -12, [[0, '#a7b6a9'], [.28, '#708e8b'], [.66, '#486573'], [1, '#354653']]);
  shape(ctx, shell, 3.2, p => {
    p.moveTo(-47, -24); p.bezierCurveTo(-38, -29, -34, -40, -18, -45);
    p.bezierCurveTo(-2, -51, 22, -46, 32, -34); p.quadraticCurveTo(37, -31, 41, -27);
    p.quadraticCurveTo(39, -23, 32, -22); p.quadraticCurveTo(22, -22, 18, -16);
    p.quadraticCurveTo(13, -14, 8, -16); p.quadraticCurveTo(4, -23, -4, -20);
    p.quadraticCurveTo(-15, -13, -26, -17); p.quadraticCurveTo(-38, -17, -47, -24);
  });
  shape(ctx, '#9db5ac', 0, p => {
    p.moveTo(-34, -31); p.bezierCurveTo(-24, -42, -10, -46, 6, -44);
    p.quadraticCurveTo(14, -43, 20, -37); p.quadraticCurveTo(8, -41, -1, -36);
    p.lineTo(-2, -38); p.quadraticCurveTo(-13, -37, -20, -32);
    p.lineTo(-19, -36); p.quadraticCurveTo(-28, -35, -34, -31);
  });
  shape(ctx, '#607e85', 0, p => {
    p.moveTo(-31, -26); p.quadraticCurveTo(-20, -29, -12, -33); p.quadraticCurveTo(-14, -30, -12, -28);
    p.lineTo(-5, -29); p.quadraticCurveTo(-14, -22, -24, -21); p.quadraticCurveTo(-30, -22, -31, -26);
  });
  shape(ctx, '#3c5363', 0, p => {
    p.moveTo(18, -40); p.quadraticCurveTo(30, -37, 36, -28); p.quadraticCurveTo(32, -30, 28, -29);
    p.quadraticCurveTo(28, -34, 18, -40);
  });
  line(ctx, '#aaba9f', 1.7, p => {
    p.moveTo(-42, -24); p.quadraticCurveTo(-37, -21, -29, -21);
    p.moveTo(-23, -20); p.quadraticCurveTo(-14, -17, -5, -22);
    p.moveTo(9, -18); p.quadraticCurveTo(12, -16, 16, -19);
    p.moveTo(24, -22); p.quadraticCurveTo(30, -27, 37, -26);
  });

  pincer(ctx, -4 + reach * 11, 5.5 - reach * 1.5, .14 - reach * .26, 3 - closer * 5, .94);
}
