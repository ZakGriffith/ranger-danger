type Draw = (ctx: CanvasRenderingContext2D) => void;
const INK = '#725942';
function shape(ctx: CanvasRenderingContext2D, color: string | CanvasGradient, draw: Draw, stroke = true) {
  ctx.beginPath(); draw(ctx); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  if (stroke) { ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function wash(ctx: CanvasRenderingContext2D, top: number, bottom: number, light: string, dark: string) {
  const gradient = ctx.createLinearGradient(-16, top, 20, bottom);
  gradient.addColorStop(0, light); gradient.addColorStop(1, dark); return gradient;
}
function line(ctx: CanvasRenderingContext2D, color: string, width: number, draw: Draw) {
  ctx.beginPath(); draw(ctx); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
}

export function drawDunesProp(ctx: CanvasRenderingContext2D, x: number, y: number, variant: number) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#66513c35'; ctx.beginPath(); ctx.ellipse(3, 0, 25, 7, 0, 0, Math.PI * 2); ctx.fill();
  if (variant < 3) drawOutcrop(ctx, variant);
  else if (variant === 3) drawPillar(ctx);
  else if (variant === 4) drawRuinWall(ctx);
  else drawFallenStone(ctx);
  ctx.fillStyle = '#e4c98e';
  ctx.beginPath(); ctx.ellipse(-5, 2, 19, 3.5, -.07, 0, Math.PI * 2); ctx.fill();
  line(ctx, '#f3dfb0', 1, p => { p.moveTo(-20, 0); p.quadraticCurveTo(-8, -2, -1, 0); });
  ctx.restore();
}

function drawOutcrop(ctx: CanvasRenderingContext2D, variant: number) {
  const top = [-48, -35, -42][variant];
  shape(ctx, wash(ctx, top, 0, '#e4c393', '#a0805d'), p => {
    p.moveTo(-25, -4); p.quadraticCurveTo(-27, -14, -21, -22); p.lineTo(-18, top + 11);
    p.quadraticCurveTo(-17, top + 3, -9, top + 2); p.lineTo(5, top);
    p.quadraticCurveTo(16, top + 1, 18, top + 12); p.lineTo(23, -16);
    p.quadraticCurveTo(29, -9, 24, -3); p.quadraticCurveTo(3, 5, -25, -4);
  });
  shape(ctx, '#f0d6a5', p => {
    p.moveTo(-18, top + 11); p.lineTo(-8, top + 3); p.lineTo(5, top + 1); p.lineTo(15, top + 10);
    p.lineTo(4, top + 16); p.lineTo(-7, top + 13); p.lineTo(-14, top + 18);
  }, false);
  shape(ctx, '#8f7156', p => {
    p.moveTo(15, top + 10); p.lineTo(21, -17); p.lineTo(25, -9); p.lineTo(22, -3);
    p.lineTo(9, 0); p.lineTo(5, -17); p.lineTo(9, top + 17);
  }, false);
  shape(ctx, '#c3a174', p => {
    p.moveTo(-21, -22); p.lineTo(-8, -20); p.lineTo(-12, -5); p.lineTo(-24, -4);
  }, false);
  for (let i = 0; i < 3; i++) {
    const yy = top + 21 + i * 8;
    if (yy > -7) break;
    line(ctx, i % 2 ? '#886c50' : '#f1d4a0', 1.3, p => {
      p.moveTo(-19 - i, yy); p.bezierCurveTo(-10, yy + 3, -2, yy - 1, 8, yy + 1);
      p.lineTo(18, yy - 2);
    });
  }
  line(ctx, '#715943', 1, p => { p.moveTo(-4, top + 16); p.lineTo(-7, top + 25); p.lineTo(-3, top + 28); });
}

function drawPillar(ctx: CanvasRenderingContext2D) {
  shape(ctx, wash(ctx, -9, 2, '#d9bc8d', '#9f8060'), p => {
    p.moveTo(-21, -9); p.lineTo(19, -10); p.lineTo(22, -2); p.lineTo(14, 3); p.lineTo(-20, 1);
  });
  shape(ctx, wash(ctx, -62, -8, '#e9d0a2', '#b59770'), p => {
    p.moveTo(-13, -9); p.lineTo(-13, -53); p.lineTo(-8, -58); p.lineTo(-6, -65);
    p.lineTo(3, -60); p.lineTo(9, -64); p.lineTo(14, -55); p.lineTo(13, -10);
  });
  shape(ctx, '#927659', p => { p.moveTo(7, -60); p.lineTo(14, -55); p.lineTo(13, -10); p.lineTo(6, -10); }, false);
  line(ctx, '#f5dfb6', 2, p => { p.moveTo(-9, -51); p.lineTo(-9, -17); });
  line(ctx, '#9e805e', 1.3, p => { p.moveTo(-3, -53); p.lineTo(-3, -17); p.moveTo(2, -51); p.lineTo(2, -18); });
  shape(ctx, '#f2dcaf', p => { p.moveTo(-13, -53); p.lineTo(-8, -58); p.lineTo(-6, -65); p.lineTo(3, -60); p.lineTo(9, -64); p.lineTo(14, -55); p.lineTo(5, -53); p.lineTo(-3, -57); }, false);
  line(ctx, INK, 1.3, p => { p.moveTo(12, -33); p.lineTo(3, -36); p.lineTo(-1, -32); p.lineTo(-12, -34); });
}

function drawRuinWall(ctx: CanvasRenderingContext2D) {
  shape(ctx, wash(ctx, -37, 0, '#d8bc8b', '#a1835e'), p => {
    p.moveTo(-24, -1); p.lineTo(-24, -26); p.lineTo(-17, -26); p.lineTo(-17, -38);
    p.lineTo(-6, -38); p.lineTo(-6, -33); p.lineTo(8, -32); p.lineTo(8, -23);
    p.lineTo(22, -21); p.lineTo(23, 0); p.quadraticCurveTo(0, 4, -24, -1);
  });
  shape(ctx, '#f0d7a5', p => { p.moveTo(-23, -26); p.lineTo(-17, -26); p.lineTo(-17, -38); p.lineTo(-6, -38); p.lineTo(-6, -33); p.lineTo(8, -32); p.lineTo(8, -27); p.lineTo(-11, -29); p.lineTo(-11, -23); p.lineTo(-23, -22); }, false);
  line(ctx, '#826747', 1.5, p => {
    p.moveTo(-22, -15); p.lineTo(22, -13); p.moveTo(-2, -14); p.lineTo(-2, -1);
    p.moveTo(-12, -25); p.lineTo(-12, -15); p.moveTo(9, -22); p.lineTo(9, -14);
  });
  line(ctx, '#ead3a5', 1, p => { p.moveTo(-20, -13); p.lineTo(-5, -12); p.moveTo(3, -11); p.lineTo(19, -10); });
}

function drawFallenStone(ctx: CanvasRenderingContext2D) {
  shape(ctx, '#9d805e', p => { p.moveTo(-23, -13); p.lineTo(12, -23); p.lineTo(24, -14); p.lineTo(20, -3); p.lineTo(-16, 4); p.lineTo(-24, -3); });
  shape(ctx, '#e3c99a', p => { p.moveTo(-23, -13); p.lineTo(12, -23); p.lineTo(24, -14); p.lineTo(-11, -4); }, false);
  shape(ctx, '#bd9c70', p => { p.moveTo(-11, -4); p.lineTo(24, -14); p.lineTo(20, -3); p.lineTo(-16, 4); }, false);
  line(ctx, '#826747', 1.2, p => { p.moveTo(-5, -17); p.lineTo(3, -10); p.lineTo(1, 0); });
  line(ctx, '#f1dbb1', 1.2, p => { p.moveTo(-20, -12); p.lineTo(10, -21); });
}
