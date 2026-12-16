import { ink, line, oval, shape, wash } from '../forestEnemies/paint';

const TAU = Math.PI * 2;

function paw(ctx: CanvasRenderingContext2D, x: number, y: number, swing: number, lift: number, front: boolean, far: boolean) {
  ctx.save();
  ctx.translate(x, y);
  const fur = far
    ? wash(ctx, -11, 18, [[0, '#69423b'], [1, '#412d37']])
    : wash(ctx, -11, 17, [[0, '#8f563e'], [.47, '#744637'], [1, '#422d37']]);
  const elbow = front ? -4 : -9;
  const toeX = swing + (front ? 4 : -2), toeY = 17 - lift;
  shape(ctx, fur, far ? 2.6 : 0, p => {
    p.moveTo(-9, -8); p.quadraticCurveTo(-1, -13, 9, -6);
    p.quadraticCurveTo(8, 1, elbow + 4, 6);
    p.quadraticCurveTo(toeX - 2, toeY - 4, toeX + 2, toeY - 4);
    p.quadraticCurveTo(toeX + 8, toeY - 4, toeX + 9, toeY + 1);
    p.quadraticCurveTo(toeX + 6, toeY + 4, toeX - 3, toeY + 2);
    p.quadraticCurveTo(toeX - 7, toeY + 1, elbow - 6, 7);
    p.quadraticCurveTo(elbow - 9, 4, -9, -8);
  });
  if (!far) {
    line(ctx, ink, 2.5, p => {
      p.moveTo(8, -4); p.quadraticCurveTo(7, 2, elbow + 4, 6);
      p.quadraticCurveTo(toeX - 2, toeY - 4, toeX + 2, toeY - 4);
      p.quadraticCurveTo(toeX + 8, toeY - 4, toeX + 9, toeY + 1);
      p.quadraticCurveTo(toeX + 6, toeY + 4, toeX - 3, toeY + 2);
      p.quadraticCurveTo(toeX - 7, toeY + 1, elbow - 6, 7); p.quadraticCurveTo(elbow - 8, 3, -9, -1);
    });
    shape(ctx, '#a36a48', 0, p => {
      p.moveTo(-4, -7); p.quadraticCurveTo(3, -10, 6, -7); p.quadraticCurveTo(5, -1, -3, 4);
      p.lineTo(-2, 0); p.quadraticCurveTo(-5, 2, -7, 1); p.quadraticCurveTo(-4, -3, -4, -7);
    });
    line(ctx, '#d3a975', 1.1, p => {
      p.moveTo(toeX + 2, toeY - 1); p.lineTo(toeX + 3.5, toeY + 1);
      p.moveTo(toeX + 5, toeY - 1); p.lineTo(toeX + 6.3, toeY + 1);
    });
  }
  ctx.restore();
}

export function drawRiverMink(ctx: CanvasRenderingContext2D, attacking: boolean, phase: number) {
  const stride = Math.sin(phase * TAU);
  const beat = Math.cos(phase * TAU);
  const pounce = attacking ? Math.sin(Math.PI * phase) ** 2 : 0;
  const rise = attacking ? -pounce * 4.2 : beat * beat * 1.6 - .8;
  const ripple = attacking ? -pounce * 3 : Math.sin((phase - .1) * TAU) * 2.5;

  ctx.translate(pounce * 3, 0);
  shape(ctx, wash(ctx, -20, 13, [[0, '#966044'], [.46, '#744538'], [1, '#48313a']]), 2.9, p => {
    p.moveTo(-23, -16); p.bezierCurveTo(-31, -16, -39, -9, -49, -10 + ripple);
    p.lineTo(-47, -8 + ripple); p.quadraticCurveTo(-56, -8 + ripple, -60, -3 + ripple);
    p.lineTo(-57, -3 + ripple); p.quadraticCurveTo(-63, 1 + ripple, -62, 7 + ripple);
    p.quadraticCurveTo(-57, 10 + ripple, -51, 7 + ripple); p.lineTo(-53, 10 + ripple);
    p.quadraticCurveTo(-43, 10 + ripple, -38, 5 + ripple); p.lineTo(-39, 8 + ripple);
    p.quadraticCurveTo(-23, 2, -17, -11);
  });
  shape(ctx, '#9f6244', 0, p => {
    p.moveTo(-53, -2 + ripple); p.quadraticCurveTo(-42, -4 + ripple, -35, -10); p.lineTo(-27, -10);
    p.quadraticCurveTo(-34, -6, -39, 0 + ripple); p.lineTo(-39, -3 + ripple);
    p.quadraticCurveTo(-46, 2 + ripple, -53, 4 + ripple); p.lineTo(-50, 0 + ripple);
  });

  paw(ctx, -21, -5, stride * 7 - pounce * 6, Math.max(0, beat) * 5, false, true);
  paw(ctx, 23, -5, -stride * 8 + pounce * 9, Math.max(0, -beat) * 5, true, true);

  ctx.save();
  ctx.translate(0, rise);
  const fur = wash(ctx, -32, 15, [[0, '#a96d4c'], [.34, '#90553e'], [.7, '#6c3e35'], [1, '#47313a']]);
  shape(ctx, fur, 3.1, p => {
    p.moveTo(-35, -13); p.bezierCurveTo(-34, -22, -24, -31, -10, -32);
    p.bezierCurveTo(5, -33 - pounce * 2, 13, -23, 23, -24);
    p.bezierCurveTo(33, -24, 37, -31, 46, -27); p.quadraticCurveTo(54, -25, 56, -18);
    p.quadraticCurveTo(57, -15, 63, -12); p.quadraticCurveTo(65, -8, 58, -6);
    p.quadraticCurveTo(55, 2, 42, 0); p.quadraticCurveTo(31, 1, 24, 8);
    p.quadraticCurveTo(12, 14, 1, 6); p.quadraticCurveTo(-7, 0, -13, 2);
    p.quadraticCurveTo(-24, 8, -33, 5); p.quadraticCurveTo(-37, -3, -35, -13);
  });
  shape(ctx, '#b67751', 0, p => {
    p.moveTo(-33, -12); p.bezierCurveTo(-29, -22, -20, -29, -9, -29);
    p.quadraticCurveTo(4, -28, 17, -21); p.quadraticCurveTo(22, -18, 29, -21);
    p.quadraticCurveTo(25, -15, 17, -16); p.lineTo(19, -18);
    p.quadraticCurveTo(9, -19, 4, -21); p.lineTo(6, -18);
    p.quadraticCurveTo(-8, -26, -22, -17); p.lineTo(-19, -21); p.quadraticCurveTo(-26, -19, -33, -12);
  });
  shape(ctx, '#55343a', 0, p => {
    p.moveTo(-32, 1); p.quadraticCurveTo(-23, -3, -12, -11); p.lineTo(-14, -7);
    p.quadraticCurveTo(-4, -10, 4, -4); p.quadraticCurveTo(13, 4, 24, 2);
    p.quadraticCurveTo(19, 10, 9, 8); p.quadraticCurveTo(6, 9, -3, 4);
    p.quadraticCurveTo(-12, -2, -18, 4); p.quadraticCurveTo(-26, 7, -32, 1);
  });
  shape(ctx, '#a96d49', 2.6, p => {
    p.moveTo(42, -25); p.quadraticCurveTo(40, -34, 47, -33); p.quadraticCurveTo(53, -31, 52, -25);
  });
  shape(ctx, '#af714d', 2.7, p => {
    p.moveTo(31, -21); p.bezierCurveTo(22, -24, 23, -35, 30, -34);
    p.quadraticCurveTo(36, -34, 39, -27); p.quadraticCurveTo(33, -27, 31, -21);
  });
  shape(ctx, '#59363a', 0, p => {
    p.moveTo(29, -24); p.quadraticCurveTo(26, -27, 29, -30); p.quadraticCurveTo(32, -32, 35, -28);
    p.quadraticCurveTo(31, -28, 29, -24);
  });
  line(ctx, '#d69466', 1.35, p => { p.moveTo(27, -27); p.quadraticCurveTo(27, -33, 32, -31.5); });
  shape(ctx, '#7a493a', 0, p => {
    p.moveTo(37, -25); p.quadraticCurveTo(46, -28, 52, -22);
    p.quadraticCurveTo(51, -19, 55, -16); p.quadraticCurveTo(45, -18, 37, -25);
  });

  shape(ctx, '#e8bd82', 0, p => {
    p.moveTo(20, 6); p.quadraticCurveTo(26, 0, 30, -4); p.lineTo(27, -3);
    p.quadraticCurveTo(30, -9, 37, -10); p.quadraticCurveTo(43, -8, 48, -10);
    p.quadraticCurveTo(57, -12, 61, -10); p.quadraticCurveTo(61, -7, 57, -6);
    p.quadraticCurveTo(54, -1, 44, -2); p.quadraticCurveTo(34, -3, 27, 3); p.lineTo(28, 0);
  });
  shape(ctx, '#f5d59c', 0, p => {
    p.moveTo(32, -5); p.quadraticCurveTo(38, -10, 45, -8); p.quadraticCurveTo(52, -10, 58, -9);
    p.quadraticCurveTo(54, -6, 47, -6); p.lineTo(43, -4); p.quadraticCurveTo(37, -6, 32, -5);
  });
  shape(ctx, '#382831', 0, p => {
    p.moveTo(39, -23); p.quadraticCurveTo(45, -23, 50, -19); p.quadraticCurveTo(49, -14, 44, -15);
    p.quadraticCurveTo(40, -16, 39, -23);
  });
  shape(ctx, '#edba6e', 0, p => {
    p.moveTo(41.5, -21); p.quadraticCurveTo(45, -22, 48, -19); p.quadraticCurveTo(48, -16.5, 45, -16.5);
    p.quadraticCurveTo(42, -17, 41.5, -21);
  });
  oval(ctx, 45.6, -19.2, 1.55, 1.9, '#3a2932');
  oval(ctx, 46.3, -19.8, .66, .68, '#f9e4b4');
  line(ctx, '#583439', 1.4, p => { p.moveTo(50, -6); p.quadraticCurveTo(54, -4, 58, -6); });
  oval(ctx, 60.2, -10.6, 3.4, 2.7, '#3a2933', -.18);
  oval(ctx, 60.9, -11.5, 1.3, .7, '#996958', -.18);
  ctx.restore();

  paw(ctx, -25, -3 + rise, -stride * 9 - pounce * 8, Math.max(0, -beat) * 5 + pounce * 2, false, false);
  paw(ctx, 15, -2 + rise, stride * 10 + pounce * 13, Math.max(0, beat) * 4 + pounce * 5, true, false);
}
