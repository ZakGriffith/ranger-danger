import { ink, line, oval, shape, wash, thorn, motion, type DesertAction } from './pose';

function foot(ctx: CanvasRenderingContext2D, x: number, y: number, far: boolean) {
  shape(ctx, wash(ctx, y - 8, y + 2, [[0, far ? '#8b7869' : '#dfaa65'], [1, '#70404a']]), 2.4, p => {
    p.moveTo(x - 9, y - 8); p.quadraticCurveTo(x - 1, y - 12, x + 7, y - 7);
    p.lineTo(x + 19, y - 3); p.lineTo(x + 20, y + 1); p.lineTo(x - 11, y + 2);
  });
  for (let i = 0; i < 4; i++) {
    const toe = x - 1 + i * 5;
    shape(ctx, '#e7d3aa', 1.1, p => { p.moveTo(toe, y - 3); p.quadraticCurveTo(toe + 4, y - 5, toe + 6, y - 2); p.lineTo(toe + 10, y + 2); p.lineTo(toe + 1, y + 1); });
    line(ctx, '#786058', .9, p => { p.moveTo(toe - 2, y - 4); p.lineTo(toe, y); });
  }
}

function leg(ctx: CanvasRenderingContext2D, x: number, phase: number, front: boolean, far: boolean) {
  const swing = Math.sin(phase) * (front ? 9 : 12), lift = Math.max(0, Math.cos(phase)) * 6;
  const kneeX = x + (front ? -9 : 14) + swing * .3;
  const footX = x + swing, footY = -lift + (far ? -9 : 0);
  shape(ctx, wash(ctx, -39, 0, [[0, far ? '#8f735d' : '#d68e48'], [.4, '#a45d3e'], [1, '#613543']]), 3, p => {
    p.moveTo(x - 12, -43); p.quadraticCurveTo(x + 10, -49, x + 16, -35);
    p.quadraticCurveTo(kneeX + 15, -22, kneeX + 5, -15 - lift);
    p.lineTo(footX + 7, footY - 5); p.lineTo(footX - 9, footY - 4);
    p.lineTo(kneeX - 10, -20); p.quadraticCurveTo(x - 18, -28, x - 12, -43);
  });
  shape(ctx, far ? '#a18665' : '#efb96f', 0, p => {
    p.moveTo(x - 9, -39); p.quadraticCurveTo(x + 1, -45, x + 9, -35);
    p.lineTo(kneeX + 6, -26); p.lineTo(kneeX, -18 - lift); p.lineTo(kneeX - 7, -25);
  });
  for (let i = 0; i < 4; i++) {
    const y = -36 + i * 5;
    line(ctx, '#72544c', 1.1, p => { p.moveTo(x - 7 + i * .8, y); p.quadraticCurveTo(x + 1, y + 3, x + 9, y - 1); });
    oval(ctx, x - 3 + (i % 2) * 5, y - 1, 1.5, 1, '#e0ba87');
  }
  foot(ctx, footX, footY, far);
}

function backScute(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, tilt: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  shape(ctx, wash(ctx, -height, 10, [[0, '#ebd4a4'], [.28, '#c3aa84'], [.67, '#968573'], [1, '#62535e']]), 2.1, p => {
    p.moveTo(-width, 4); p.lineTo(-width + 3, -height * .4); p.lineTo(-3, -height);
    p.lineTo(2, -height + 3); p.lineTo(width * .7, -height * .37); p.lineTo(width + 2, 6); p.lineTo(2, 11);
  });
  shape(ctx, '#e4c99c', 0, p => { p.moveTo(-width + 4, 2); p.lineTo(-2, -height + 4); p.lineTo(-1, -height * .3); p.lineTo(3, 5); p.lineTo(-2, 7); });
  line(ctx, '#786876', 1.2, p => { p.moveTo(2, -height + 7); p.lineTo(0, -height * .4); p.lineTo(7, 3); });
  line(ctx, '#f0d9ac', 1, p => { p.moveTo(-width + 5, -3); p.lineTo(-3, -height + 4); });
  ctx.restore();
}

function head(ctx: CanvasRenderingContext2D, wind: number, hit: number) {
  ctx.save(); ctx.translate(43 + hit * 6, -44 - wind * 10 + hit * 6); ctx.scale(1.12, 1.18); ctx.rotate(-wind * .12 + hit * .14);
  thorn(ctx, -11, -23, 23, -.38, 5);
  thorn(ctx, 6, -23, 30, .16, 5.5);
  shape(ctx, wash(ctx, -33, 19, [[0, '#efb461'], [.4, '#c27b3d'], [1, '#70404a']]), 3, p => {
    p.moveTo(-21, -16); p.lineTo(-12, -30); p.lineTo(4, -32); p.lineTo(17, -24);
    p.lineTo(24, -15); p.lineTo(40, -11); p.quadraticCurveTo(54, -9, 52, 3);
    p.lineTo(45, 12); p.lineTo(23, 15); p.lineTo(9, 21); p.lineTo(-9, 15); p.lineTo(-21, 3);
  });
  shape(ctx, '#ffd18b', 0, p => {
    p.moveTo(-14, -19); p.lineTo(-6, -27); p.lineTo(3, -28); p.lineTo(15, -19);
    p.lineTo(24, -12); p.lineTo(41, -8); p.lineTo(46, -3); p.lineTo(26, -6); p.lineTo(15, -8); p.lineTo(2, -17);
  });
  shape(ctx, '#8a4547', 0, p => { p.moveTo(-11, -9); p.lineTo(6, -12); p.lineTo(14, 0); p.lineTo(10, 12); p.lineTo(0, 17); p.lineTo(-8, 11); });
  shape(ctx, '#e9a857', 1.3, p => { p.moveTo(15, -7); p.lineTo(44, -5); p.lineTo(49, 2); p.lineTo(43, 8); p.lineTo(23, 9); });
  line(ctx, '#432e39', 2.1, p => { p.moveTo(13, 7); p.quadraticCurveTo(32, 13, 50, 5); });
  ctx.save(); ctx.translate(13, 9); ctx.rotate(hit * .24);
  shape(ctx, wash(ctx, 0, 12, [[0, '#d89550'], [1, '#915555']]), 2, p => { p.moveTo(-2, 0); p.lineTo(34, -1); p.lineTo(29, 10); p.lineTo(10, 12); p.lineTo(1, 7); });
  for (const x of [10, 19, 28]) shape(ctx, '#e7d0a1', .7, p => { p.moveTo(x, 1); p.lineTo(x + 3, 1); p.lineTo(x + 2, -3 - hit * 3); });
  ctx.restore();
  shape(ctx, '#523a43', 1, p => { p.moveTo(3, -15); p.lineTo(17, -18); p.lineTo(15, -9); p.lineTo(7, -7); });
  oval(ctx, 11.5, -12, 3.2, 2.6, '#f8cf61', -.15);
  oval(ctx, 12.3, -12, .8, 2.4, '#29242d'); oval(ctx, 10.7, -13.1, .8, .6, '#f4dc9d');
  line(ctx, '#e0ba83', 2, p => { p.moveTo(1, -17); p.lineTo(11, -20); p.lineTo(20, -17); });
  oval(ctx, 43, -4, 2.1, 1.4, '#5c4148', -.2);
  line(ctx, '#d8b183', .8, p => { p.moveTo(38, -7); p.lineTo(45, -7); });
  for (const [x, y] of [[-10, -12], [-5, -20], [-1, -1], [7, 4], [21, -6], [29, -8]]) {
    line(ctx, '#7f5b50', 1, p => { p.moveTo(x - 3, y); p.lineTo(x, y - 2); p.lineTo(x + 3, y); p.lineTo(x + 2, y + 2); });
  }
  thorn(ctx, -12, 7, 10, -1.6, 3);
  ctx.restore();
}

export function drawBehemoth(ctx: CanvasRenderingContext2D, action: DesertAction, phase: number) {
  const { cycle, wind, hit } = motion(action, phase);
  ctx.save(); ctx.translate(-4 + hit * 4, Math.cos(cycle * 2) * 1.3 + wind * 2);
  shape(ctx, wash(ctx, -44, -6, [[0, '#a9825c'], [.5, '#7e5b4d'], [1, '#4b3b49']]), 2.7, p => {
    p.moveTo(-47, -44); p.bezierCurveTo(-64, -39, -78, -12, -107, -18 + Math.sin(cycle) * 6);
    p.quadraticCurveTo(-98, -2, -76, -11); p.lineTo(-43, -19);
  });
  for (let i = 0; i < 5; i++) backScute(ctx, -54 - i * 8, -34 + i * 4, 5 - i * .5, 12 - i, -.5);
  leg(ctx, -40, cycle + Math.PI, false, true); leg(ctx, 30, cycle + .7, true, true);
  shape(ctx, wash(ctx, -77, -16, [[0, '#f0ad58'], [.26, '#ce843c'], [.67, '#a2583e'], [1, '#603543']]), 3.2, p => {
    p.moveTo(-62, -33); p.bezierCurveTo(-70, -54, -44, -76, -19, -71);
    p.quadraticCurveTo(6, -83, 29, -65); p.bezierCurveTo(54, -53, 50, -25, 32, -19);
    p.quadraticCurveTo(11, -9, -13, -18); p.quadraticCurveTo(-42, -10, -62, -33);
  });
  shape(ctx, '#ffc578', 0, p => {
    p.moveTo(-56, -47); p.quadraticCurveTo(-40, -68, -15, -65); p.quadraticCurveTo(5, -76, 26, -61);
    p.lineTo(25, -51); p.quadraticCurveTo(-9, -65, -38, -48); p.lineTo(-48, -36);
  });
  shape(ctx, '#854247', 0, p => { p.moveTo(-52, -29); p.quadraticCurveTo(-21, -17, 2, -27); p.quadraticCurveTo(23, -20, 43, -37); p.lineTo(34, -21); p.quadraticCurveTo(2, -10, -21, -20); p.lineTo(-43, -20); });
  for (let row = 0; row < 2; row++) for (let col = 0; col < 6; col++) {
    const x = -44 + col * 13 + (row % 2) * 3, y = -43 + row * 12 + Math.sin(col * .9) * 3;
    shape(ctx, row === 0 ? '#e9a85a' : '#bd7442', .65, p => { p.moveTo(x - 3, y); p.lineTo(x, y - 2.5); p.lineTo(x + 5, y - 1); p.lineTo(x + 2, y + 2); p.lineTo(x - 1, y + 2); });
    line(ctx, '#d1ac7d', .65, p => { p.moveTo(x - 1.5, y - .2); p.lineTo(x, y - 1.7); p.lineTo(x + 2, y - 1); });
  }
  for (let i = 0; i < 6; i++) backScute(ctx, -47 + i * 15, -61 - Math.sin(i * .55) * 7, 8, 17 + Math.sin(i * .7) * 6, -.3 + i * .09);
  leg(ctx, -42, cycle, false, false); leg(ctx, 27, cycle + Math.PI + .7, true, false);
  head(ctx, wind, hit);
  ctx.restore();
}
