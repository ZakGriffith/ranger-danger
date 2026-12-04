import { ink, line, oval, shape, wash, motion, type DesertAction } from './pose';

function hand(ctx: CanvasRenderingContext2D, x: number, y: number, rotation: number, reach: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rotation);
  shape(ctx, wash(ctx, -7, 14, [[0, '#d8c89e'], [.48, '#a2998b'], [1, '#5f5a6b']]), 1.7, p => {
    p.moveTo(-6, -6); p.lineTo(5, -9); p.lineTo(11, -2); p.lineTo(10, 9); p.lineTo(3, 15); p.lineTo(-5, 8);
  });
  for (let i = 0; i < 4; i++) {
    const finger = i * 3.5 - 3, length = 13 + Math.sin(i * .9) * 7;
    line(ctx, ink, 3.6, p => { p.moveTo(finger, 8); p.lineTo(finger + 4 + reach * 4, length); p.lineTo(finger + 2 + reach * 4, length + 7); });
    line(ctx, '#c3b89a', 1.8, p => { p.moveTo(finger, 8); p.lineTo(finger + 4 + reach * 4, length); p.lineTo(finger + 2 + reach * 4, length + 7); });
    oval(ctx, finger + 3 + reach * 4, length, 1.4, 1.3, '#8c8089');
  }
  ctx.restore();
}

function arm(ctx: CanvasRenderingContext2D, side: number, sway: number, hit: number, far: boolean, press = 0) {
  const elbowX = side * (35 + hit * 11), elbowY = -58 - hit * 12;
  const wristX = side * (43 + hit * 17 - press * 14), wristY = -37 - hit * 28 + sway * side + press * 29;
  shape(ctx, wash(ctx, -90, -37, [[0, far ? '#958980' : '#c0ae8b'], [.55, '#8c7e77'], [1, '#545365']]), 2.5, p => {
    p.moveTo(side * 13, -94); p.quadraticCurveTo(side * 36, -87, elbowX + side * 5, elbowY);
    p.lineTo(wristX + side * 6, wristY); p.lineTo(wristX, wristY + 9); p.lineTo(elbowX - side * 7, elbowY + 10);
    p.lineTo(side * 14, -66);
  });
  line(ctx, '#d3bfa0', 1.3, p => { p.moveTo(side * 20, -88); p.lineTo(elbowX, elbowY + 2); p.lineTo(wristX + side * 2, wristY + 2); });
  for (let i = 0; i < 4; i++) line(ctx, '#65606c', 1, p => {
    p.moveTo(side * 24 + i * side * 2, -79 + i * 5); p.lineTo(side * 34 + i * side * 1.5, -84 + i * 6);
  });
  hand(ctx, wristX, wristY + 5, -side * (.4 + hit * .7), hit);
}

export function drawWraith(ctx: CanvasRenderingContext2D, action: DesertAction, phase: number) {
  const { cycle, wind, hit } = motion(action, phase), sway = Math.sin(cycle) * 4;
  ctx.save(); ctx.translate(hit * 5, Math.cos(cycle) * 3);
  ctx.scale(1, 1 - hit * .18);
  arm(ctx, -1, sway, hit, true);
  shape(ctx, wash(ctx, -105, 7, [[0, '#bc9b7c'], [.32, '#8f6576'], [.75, '#654d73'], [1, '#39334f']]), 2.8, p => {
    p.moveTo(-27, -90); p.quadraticCurveTo(-9, -118, 22, -94); p.lineTo(25, -66);
    p.bezierCurveTo(30, -35, 23 + sway, -18, 41 + sway, 1); p.lineTo(24, -6); p.lineTo(23 + sway, 5);
    p.lineTo(7, -8); p.lineTo(5 - sway, 9); p.lineTo(-7, -3); p.lineTo(-20 - sway, 7);
    p.lineTo(-19, -10); p.lineTo(-38 - sway, -1); p.quadraticCurveTo(-24, -42, -27, -90);
  });
  shape(ctx, '#b9a486', 0, p => { p.moveTo(-19, -83); p.lineTo(-6, -92); p.lineTo(-10, -36); p.lineTo(-21 - sway, -9); p.lineTo(-18, -39); });
  shape(ctx, '#40334e', 0, p => { p.moveTo(4, -83); p.lineTo(17, -87); p.quadraticCurveTo(28, -37, 20 + sway, -11); p.lineTo(11, -23); p.lineTo(15, -48); });
  for (let i = 0; i < 6; i++) {
    const x = -22 + i * 8;
    line(ctx, i % 2 ? '#c2ad8c' : '#8a6b89', i % 2 ? 1 : 1.7, p => {
      p.moveTo(x, -68); p.bezierCurveTo(x - 5, -51, x + Math.sin(i + cycle) * 5, -25, x + sway * .7, -9 - i % 3 * 3);
    });
  }
  shape(ctx, wash(ctx, -76, -55, [[0, '#ccb68f'], [1, '#81746f']]), 1.6, p => {
    p.moveTo(-23, -76); p.lineTo(21, -67); p.lineTo(25, -58); p.lineTo(-26, -65);
  });
  for (const x of [-13, 0, 12]) {
    line(ctx, '#64505b', 1.4, p => { p.moveTo(x, -67); p.lineTo(x - 2, -52); });
    shape(ctx, wash(ctx, -57, -44, [[0, '#d6b97b'], [1, '#7e6461']]), 1.2, p => {
      p.moveTo(x - 5, -54); p.lineTo(x, -58); p.lineTo(x + 4, -52); p.lineTo(x - 1, -44); p.lineTo(x - 5, -48);
    });
    oval(ctx, x - 1, -51, 1, 1.4, '#acbdab');
  }
  ctx.save(); ctx.translate(0, -103 - wind * 3); ctx.rotate(-.08 + hit * .12);
  shape(ctx, wash(ctx, -39, 23, [[0, '#edc98f'], [.4, '#bc956f'], [1, '#6c506c']]), 2.8, p => {
    p.moveTo(-27, -10); p.quadraticCurveTo(-31, -39, -3, -44); p.quadraticCurveTo(25, -45, 29, -15);
    p.lineTo(21, 23); p.lineTo(9, 17); p.lineTo(-14, 23); p.lineTo(-27, 8);
  });
  shape(ctx, '#3d3c4e', 2, p => { p.moveTo(-18, -15); p.quadraticCurveTo(-5, -34, 15, -19); p.lineTo(18, -5); p.lineTo(9, 14); p.lineTo(-5, 20); p.lineTo(-17, 9); });
  shape(ctx, wash(ctx, -24, 18, [[0, '#ffe0a4'], [.4, '#d2ae7d'], [1, '#987185']]), 2.1, p => {
    p.moveTo(-12, -20); p.lineTo(7, -25); p.lineTo(15, -17); p.lineTo(17, -2);
    p.lineTo(9, 4); p.lineTo(8, 14); p.lineTo(-2, 17); p.lineTo(-8, 9); p.lineTo(-13, 4); p.lineTo(-16, -7);
  });
  for (const [x, angle] of [[-7, -.25], [9, .18]]) {
    oval(ctx, x, -8, 5.3, 5.6, '#3b3949', angle); oval(ctx, x + .7, -8.6, 2.5, 2.6, '#6dd9c0', angle);
    oval(ctx, x + .3, -9, .6, 1, '#d3fff0');
  }
  shape(ctx, '#655967', 0, p => { p.moveTo(2, -3); p.lineTo(-1, 3); p.lineTo(5, 2); });
  line(ctx, '#5d505e', 1.2, p => { p.moveTo(-3, 9); p.lineTo(9, 7); p.moveTo(0, 7); p.lineTo(1, 12); p.moveTo(4, 7); p.lineTo(5, 12); });
  for (let i = 0; i < 2; i++) {
    shape(ctx, wash(ctx, -39 + i * 6, -26 + i * 6, [[0, '#ceba96'], [1, '#857c7b']]), 1.2, p => {
      p.moveTo(-24, -30 + i * 6); p.quadraticCurveTo(-1, -42 + i * 7, 24, -26 + i * 6);
      p.lineTo(25, -21 + i * 6); p.quadraticCurveTo(0, -32 + i * 6, -23, -25 + i * 6);
    });
    line(ctx, '#ead6aa', .7, p => { p.moveTo(-20, -29 + i * 6); p.quadraticCurveTo(-5, -35 + i * 6, 10, -29 + i * 6); });
  }
  shape(ctx, '#baa476', 1.4, p => { p.moveTo(15, -15); p.lineTo(28, -12); p.lineTo(32, -3); p.lineTo(24, 4); p.lineTo(18, -2); });
  line(ctx, '#6c6068', 1.2, p => { p.moveTo(26, 3); p.lineTo(28 + sway, 32); p.lineTo(20 + sway, 42); });
  ctx.restore();
  arm(ctx, 1, sway, 0, false, hit);
  for (let i = 0; i < 4; i++) {
    line(ctx, i % 2 ? '#ab977a80' : '#d1bc9280', 1.2, p => {
      p.moveTo(-30 + i * 12, 1); p.quadraticCurveTo(-25 + i * 15 + sway, 10, -39 + i * 16 + sway, 10 + i % 2 * 4);
    });
  }
  ctx.restore();
}
