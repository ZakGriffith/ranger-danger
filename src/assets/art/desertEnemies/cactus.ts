import { ink, line, oval, shape, wash, thorn, motion, type DesertAction } from './pose';

function root(ctx: CanvasRenderingContext2D, x: number, phase: number, far: boolean, ancient: boolean) {
  const swing = Math.sin(phase) * 10, lift = Math.max(0, Math.cos(phase)) * 7;
  const knee = x + Math.sign(x) * 13 + swing * .4, foot = x + swing;
  shape(ctx, wash(ctx, -27, 1, [[0, ancient ? '#a88d6a' : '#a7a36b'], [.46, '#7a7154'], [1, '#51444b']]), 2.8, p => {
    p.moveTo(x - 8, -28); p.lineTo(x + 8, -27); p.lineTo(knee + 6, -13 - lift);
    p.lineTo(foot + 9, -4 - lift); p.lineTo(foot + 19, -2 - lift); p.lineTo(foot + 20, 2 - lift);
    p.lineTo(foot - 7, 2 - lift); p.lineTo(knee - 7, -9 - lift);
  });
  line(ctx, far ? '#8c7e61' : '#c0ac7b', 1.5, p => {
    p.moveTo(x - 3, -24); p.lineTo(knee - 2, -12 - lift); p.lineTo(foot + 1, -3 - lift); p.lineTo(foot + 13, -2 - lift);
  });
  for (const d of [0, 6, 12]) line(ctx, '#40383e', 1.2, p => { p.moveTo(foot + d, -4 - lift); p.lineTo(foot + d + 3, 1 - lift); });
}

function branch(ctx: CanvasRenderingContext2D, side: number, hit: number, far: boolean) {
  ctx.save(); ctx.translate(side * 24, -57); ctx.rotate(side * (-.08 - hit * .13));
  shape(ctx, wash(ctx, -44, 17, [[0, '#c5d982'], [.35, '#7fa846'], [.78, '#49733d'], [1, '#344639']]), 2.5, p => {
    p.moveTo(side * -4, -12); p.quadraticCurveTo(side * 20, -5, side * 23, -20);
    p.lineTo(side * 20, -39); p.quadraticCurveTo(side * 29, -48, side * 36, -38);
    p.lineTo(side * 39, -15); p.quadraticCurveTo(side * 37, 10, side * 9, 16); p.lineTo(side * -2, 10);
  });
  line(ctx, far ? '#92a16c' : '#c5c48a', 1.4, p => { p.moveTo(side * 2, -6); p.quadraticCurveTo(side * 29, 1, side * 28, -19); p.lineTo(side * 26, -37); });
  for (let i = 0; i < 5; i++) {
    const x = side * (i < 3 ? 34 : 18), y = -35 + i * 9;
    oval(ctx, x, y, 1.5, 2, '#d0c79a'); thorn(ctx, x, y, 8, side * 1.2, 1.3);
    line(ctx, '#d4cda0', .7, p => { p.moveTo(x, y); p.lineTo(x + side * 5, y + 3); });
  }
  ctx.restore();
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  for (let i = 0; i < 7; i++) {
    const angle = i * Math.PI * 2 / 7;
    shape(ctx, wash(ctx, -12, 1, [[0, '#d2a189'], [.4, '#a66d78'], [1, '#65465c']]), 1.2, p => {
      p.moveTo(0, 1); p.quadraticCurveTo(Math.cos(angle) * 16 - 4, Math.sin(angle) * 10 - 5, Math.cos(angle) * 18, Math.sin(angle) * 13 - 4);
      p.quadraticCurveTo(Math.cos(angle) * 13 + 3, Math.sin(angle) * 9 + 2, 0, 1);
    });
  }
  oval(ctx, 0, -2, 5, 3, '#d7ae69');
  for (const [dx, dy] of [[-2, -3], [1, -4], [2, -1], [-1, -1]]) oval(ctx, dx, dy, .7, .8, '#f0d89b');
  ctx.restore();
}

export function drawCactus(ctx: CanvasRenderingContext2D, action: DesertAction, phase: number, ancient = false) {
  const { cycle, wind, hit } = motion(action, phase);
  ctx.save(); ctx.translate(0, Math.cos(cycle * 2) * 2 + wind * 5); ctx.scale(1.12 + wind * .06 - hit * .04, .9 - wind * .06 + hit * .04);
  root(ctx, -18, cycle + Math.PI, true, ancient); root(ctx, 19, cycle, true, ancient);
  branch(ctx, -1, hit, true);
  const upper = ancient ? '#a4aa73' : '#b9d477', middle = ancient ? '#727852' : '#6b9b45';
  shape(ctx, wash(ctx, -124, -17, [[0, upper], [.25, '#8eb651'], [.63, middle], [1, '#344739']]), 3, p => {
    p.moveTo(-24, -22); p.bezierCurveTo(-39, -43, -37, -91, -25, -110);
    p.quadraticCurveTo(-22, -122, -8, -119); p.quadraticCurveTo(7, -132, 21, -115);
    p.bezierCurveTo(37, -102, 41, -54, 26, -26); p.lineTo(16, -17); p.lineTo(-11, -16);
  });
  for (let i = 0; i < 6; i++) {
    const x = -26 + i * 10;
    shape(ctx, i % 2 ? middle : '#98bf5c', 0, p => {
      p.moveTo(x, -106 + Math.abs(x) * .15); p.quadraticCurveTo(x - 8, -68, x - 3, -26);
      p.lineTo(x + 4, -19); p.quadraticCurveTo(x - 1, -64, x + 6, -107 + Math.abs(x) * .15);
    });
    line(ctx, '#c5ca91', 1.15, p => { p.moveTo(x, -105 + Math.abs(x) * .18); p.quadraticCurveTo(x - 5, -68, x + 1, -27); });
  }
  shape(ctx, '#3b4940', 0, p => { p.moveTo(9, -104); p.quadraticCurveTo(29, -75, 18, -35); p.lineTo(26, -29); p.quadraticCurveTo(37, -74, 24, -107); });
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    const x = -25 + col * 25 + (row % 2) * 2, y = -101 + row * 23;
    if ((row === 1 || row === 2) && col === 1) continue;
    oval(ctx, x, y, 2.2, 2.7, '#c8c79a'); oval(ctx, x + .5, y + .7, .8, 1, '#8e8c6c');
    for (let i = 0; i < 3; i++) {
      const angle = -.9 + i * .9;
      line(ctx, i === 1 ? '#eadbb0' : '#d1c59d', i === 1 ? 1.1 : .75, p => {
        p.moveTo(x, y); p.lineTo(x + Math.sin(angle) * (6 + (row % 2) * 3), y - Math.cos(angle) * (7 + (col % 2) * 2));
      });
    }
  }
  for (const x of [-12, 12]) {
    shape(ctx, '#354337', 2, p => {
      p.moveTo(x - 7, -76); p.quadraticCurveTo(x, -82, x + 7, -74);
      p.lineTo(x + 5, -63); p.quadraticCurveTo(x, -59, x - 5, -64);
    });
    oval(ctx, x + 1, -70, 3.6, 4.6, '#f3d989');
    oval(ctx, x + 2, -69, 1.5, 3.2, '#353438');
    oval(ctx, x, -72, 1, 1.2, '#fff0b9');
  }
  line(ctx, '#d8e895', 3.4, p => { p.moveTo(-21, -82); p.lineTo(-5, -77); p.moveTo(6, -77); p.lineTo(21, -82); });
  shape(ctx, '#344135', 2, p => {
    p.moveTo(-12, -52); p.quadraticCurveTo(0, -45, 14, -54);
    p.lineTo(10, -42 - hit * 6); p.quadraticCurveTo(0, -37 - hit * 8, -8, -44);
  });
  shape(ctx, '#e9dca6', 0, p => { p.moveTo(-9, -51); p.lineTo(-3, -48); p.lineTo(-4, -43); p.lineTo(-8, -45); });
  line(ctx, '#aecb6a', 2.8, p => { p.moveTo(-15, -48); p.quadraticCurveTo(-9, -38, 0, -37); });
  if (ancient) {
    for (let i = 0; i < 4; i++) {
      const x = -20 + i * 12;
      shape(ctx, wash(ctx, -43, -13, [[0, '#a99a70'], [.5, '#7c7057'], [1, '#4c4547']]), 1.6, p => {
        p.moveTo(x - 3, -45); p.lineTo(x + 4, -39); p.lineTo(x + 3, -18); p.lineTo(x - 4, -12); p.lineTo(x - 5, -30);
      });
      line(ctx, '#c2ab7e', .9, p => { p.moveTo(x - 1, -39); p.lineTo(x - 2, -20); });
    }
    flower(ctx, -15, -119, .7); flower(ctx, 14, -123, .85);
    for (const [x, y] of [[-29, -87], [31, -61], [-22, -41]]) thorn(ctx, x, y, 17, x > 0 ? .9 : -.9, 2.3);
  }
  flower(ctx, 0, -121, .7);
  branch(ctx, 1, hit, false);
  root(ctx, -19, cycle, false, ancient); root(ctx, 18, cycle + Math.PI, false, ancient);
  ctx.restore();
}
