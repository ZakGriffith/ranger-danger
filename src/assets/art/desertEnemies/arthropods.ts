import { ink, line, oval, shape, wash, joint, segment, motion, thorn, type DesertAction } from './pose';

export { drawScorpion } from './scorpion';

export { drawScarab } from './scarab';

export function drawSandMite(ctx: CanvasRenderingContext2D, action: DesertAction, phase: number) {
  const { cycle, hit } = motion(action, phase);
  ctx.save(); ctx.translate(0, -17); ctx.scale(1, 1.25);
  for (let i = 0; i < 6; i++) {
    const x = -58 + i * 21, y = Math.sin(cycle - i * .72) * 4;
    for (const side of [-1, 1]) {
      const swing = Math.sin(cycle + i * .9 + side) * 7;
      segment(ctx, x, y, x - 8 + swing * .4, y + side * 12, 2.5, '#bc8f5b', '#61434b');
      line(ctx, '#48343c', 2, p => { p.moveTo(x - 8 + swing * .4, y + side * 12); p.lineTo(x + swing, y + side * 19); p.lineTo(x + swing + 4, y + side * 18); });
    }
    shape(ctx, wash(ctx, y - 17, y + 13, [[0, '#ffc36f'], [.35, '#cf873d'], [1, '#774043']]), 1.9, p => {
      p.moveTo(x - 9, y - 5); p.quadraticCurveTo(x - 5, y - 20, x + 7, y - 13);
      p.quadraticCurveTo(x + 15, y - 2, x + 7, y + 12); p.lineTo(x - 8, y + 8);
    });
    line(ctx, '#f2d29a', 1.3, p => { p.moveTo(x - 5, y - 8); p.quadraticCurveTo(x - 1, y - 14, x + 6, y - 10); });
    for (let j = 0; j < 3; j++) oval(ctx, x - 3 + j * 4, y + 3, 1.1, 1.8, '#805546');
  }
  ctx.save(); ctx.translate(65 + hit * 6, -1); ctx.rotate(Math.sin(cycle) * .06);
  shape(ctx, wash(ctx, -18, 13, [[0, '#eac28a'], [.5, '#ab7049'], [1, '#543849']]), 2.5, p => {
    p.moveTo(-10, -12); p.lineTo(3, -18); p.lineTo(19, -10); p.lineTo(23, 3); p.lineTo(10, 13); p.lineTo(-6, 10);
  });
  for (const side of [-1, 1]) {
    line(ctx, '#63414a', 2, p => { p.moveTo(12, side * 8); p.quadraticCurveTo(20, side * 20, 29, side * 18); });
    shape(ctx, '#d7c69b', 1.3, p => { p.moveTo(20, side * 5); p.lineTo(30 + hit * 2, side * 11); p.lineTo(25, side * 2); });
    oval(ctx, 14, side * 5 - 3, 3.8, 3, '#332835'); oval(ctx, 15, side * 5 - 3.5, 2, 1.9, '#ffe3a1');
  }
  ctx.restore(); ctx.restore();
}

export function drawDuneStrider(ctx: CanvasRenderingContext2D, action: DesertAction, phase: number) {
  const { cycle, wind, hit } = motion(action, phase);
  ctx.save(); ctx.translate(-4 + hit * 10 - wind * 6, -2 + Math.cos(cycle * 2) * 2);
  for (const far of [true, false]) {
    for (let i = 0; i < 2; i++) {
      const x = -37 + i * 39, stride = Math.sin(cycle + i * Math.PI + (far ? Math.PI : 0)) * 12;
      const knee = x - 21 + stride * .4, foot = x + 9 + stride;
      segment(ctx, x, -47, knee, -23, 7, far ? '#8b775b' : '#d7b47c', '#67585a');
      joint(ctx, knee, -23, 3.6, '#b49668');
      segment(ctx, knee, -23, foot, -2, 4.3, '#e6b869', '#6a5051');
      line(ctx, ink, 1.9, p => { p.moveTo(foot, -2); p.lineTo(foot + 9, 0); p.lineTo(foot + 13, -3); });
    }
    if (far) {
      shape(ctx, wash(ctx, -64, -30, [[0, '#f1bc65'], [.42, '#bd7d3d'], [1, '#6e5555']]), 2.7, p => {
        p.moveTo(-63, -46); p.quadraticCurveTo(-48, -72, -16, -58); p.lineTo(5, -49); p.lineTo(4, -34);
        p.quadraticCurveTo(-34, -20, -63, -46);
      });
      for (let i = 0; i < 6; i++) line(ctx, '#7b6153', 1.4, p => { p.moveTo(-56 + i * 9, -48); p.lineTo(-46 + i * 9, -34); });
      shape(ctx, '#ffdb86', 0, p => { p.moveTo(-55, -47); p.quadraticCurveTo(-35, -62, -14, -51); p.lineTo(0, -45); p.quadraticCurveTo(-31, -50, -55, -40); });
      segment(ctx, 0, -45, 24, -73, 7, '#dbba84', '#786365');
      ctx.save(); ctx.translate(31, -80); ctx.rotate(-.15 - wind * .12 + hit * .1);
      shape(ctx, wash(ctx, -19, 18, [[0, '#f0d9a3'], [.48, '#d3974b'], [1, '#7a5d59']]), 2.4, p => {
        p.moveTo(-17, -10); p.lineTo(24, -19); p.lineTo(12, 12); p.lineTo(0, 18); p.lineTo(-12, 7);
      });
      for (const side of [-1, 1]) oval(ctx, side * 13 + 3, -9, 7.2, 8.2, wash(ctx, -15, 1, [[0, '#b9b887'], [.55, '#7e8260'], [1, '#454752']]), side * .35);
      line(ctx, '#3c333c', 1.8, p => { p.moveTo(-1, -17); p.quadraticCurveTo(7, -30, 1, -42); p.moveTo(14, -20); p.quadraticCurveTo(34, -36, 31, -47); });
      shape(ctx, '#54404a', 1.2, p => { p.moveTo(3, 7); p.lineTo(15, 3); p.lineTo(10, 12); p.lineTo(5, 15); });
      line(ctx, '#e1ca9c', 1, p => { p.moveTo(3, -2); p.lineTo(10, -5); });
      ctx.restore();
    }
  }
  for (const far of [true, false]) {
    ctx.save(); ctx.translate(17, -59); ctx.rotate(-.28 + wind * .45 - hit * .6 + (far ? -.23 : .15));
    segment(ctx, 0, 0, 31 + hit * 17, 15, 6, '#cfac73', '#766062');
    joint(ctx, 31 + hit * 17, 15, 5, '#b69b70');
    segment(ctx, 31 + hit * 17, 15, 34 + hit * 29, -9, 5, '#dcc48c', '#67565b');
    for (let i = 0; i < 5; i++) thorn(ctx, 33 + hit * 22, 9 - i * 3.7, 6, 1.2, 1.9);
    thorn(ctx, 34 + hit * 29, -9, 15, .3, 3);
    ctx.restore();
  }
  ctx.restore();
}
