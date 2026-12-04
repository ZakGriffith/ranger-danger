import { drawDunesProp } from '../sandDunes/props';

type Trace = (ctx: CanvasRenderingContext2D) => void;
function shape(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient, trace: Trace, stroke = '#75634b') {
  ctx.beginPath(); trace(ctx); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function wash(ctx: CanvasRenderingContext2D, top: number, bottom: number, light: string, dark: string) {
  const g = ctx.createLinearGradient(-16, top, 20, bottom); g.addColorStop(0, light); g.addColorStop(1, dark); return g;
}
function line(ctx: CanvasRenderingContext2D, color: string, width: number, trace: Trace) {
  ctx.beginPath(); trace(ctx); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
}

export function drawTempleProp(ctx: CanvasRenderingContext2D, x: number, y: number, variant: number) {
  if (variant === 1) { drawDunesProp(ctx, x, y, 4); return; }
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#544a3938'; ctx.beginPath(); ctx.ellipse(3, 1, 25, 7, 0, 0, Math.PI * 2); ctx.fill();
  if (variant === 0) {
    shape(ctx, wash(ctx, -12, 2, '#e2cba2', '#9b8767'), p => { p.moveTo(-21, -12); p.lineTo(18, -13); p.lineTo(22, -3); p.lineTo(15, 3); p.lineTo(-21, 1); });
    shape(ctx, wash(ctx, -84, -12, '#e9d6b2', '#b09b77'), p => { p.moveTo(-13, -12); p.lineTo(-13, -82); p.lineTo(12, -82); p.lineTo(13, -13); });
    shape(ctx, '#968369', p => { p.moveTo(6, -79); p.lineTo(12, -81); p.lineTo(13, -13); p.lineTo(6, -14); }, '');
    shape(ctx, wash(ctx, -98, -78, '#f2dfb9', '#b19a73'), p => {
      p.moveTo(-21, -95); p.lineTo(-12, -99); p.lineTo(20, -94); p.lineTo(19, -84); p.lineTo(10, -78); p.lineTo(-13, -79); p.lineTo(-21, -85);
    });
    line(ctx, '#fae8c4', 2, p => { p.moveTo(-9, -75); p.lineTo(-9, -18); p.moveTo(-17, -92); p.lineTo(14, -90); });
    line(ctx, '#8e7b5c', 1.2, p => { p.moveTo(-3, -73); p.lineTo(-3, -21); p.moveTo(2, -73); p.lineTo(2, -21); });
    ctx.fillStyle = '#6f9186'; ctx.fillRect(-12, -64, 23, 10);
    line(ctx, '#c3c8a3', 1, p => { p.moveTo(-9, -60); p.lineTo(-5, -57); p.lineTo(0, -61); p.lineTo(5, -57); p.lineTo(9, -60); });
    line(ctx, '#7b6953', 1, p => { p.moveTo(12, -38); p.lineTo(4, -41); p.lineTo(0, -37); });
  } else if (variant === 2) {
    shape(ctx, wash(ctx, -76, 1, '#d7c19a', '#a38d6d'), p => {
      p.moveTo(-25, 0); p.lineTo(-25, -59); p.lineTo(-18, -75); p.lineTo(16, -77); p.lineTo(26, -61); p.lineTo(26, 0);
    });
    shape(ctx, '#766b57', p => { p.moveTo(-17, -1); p.lineTo(-17, -55); p.quadraticCurveTo(0, -76, 18, -55); p.lineTo(18, 0); });
    shape(ctx, wash(ctx, -58, 0, '#b8a781', '#8f8062'), p => { p.moveTo(-12, 0); p.lineTo(-12, -52); p.quadraticCurveTo(0, -65, 12, -52); p.lineTo(12, 0); });
    line(ctx, '#d3c199', 1.4, p => { p.moveTo(-9, -48); p.quadraticCurveTo(0, -56, 9, -48); p.moveTo(0, -51); p.lineTo(0, -5); });
    line(ctx, '#665b48', 2, p => { p.moveTo(-10, -32); p.lineTo(9, -32); p.moveTo(-11, -16); p.lineTo(9, -16); });
    shape(ctx, '#70968c', p => { p.moveTo(0, -44); p.lineTo(5, -39); p.lineTo(0, -34); p.lineTo(-5, -39); });
    line(ctx, '#f2ddb4', 2, p => { p.moveTo(-22, -4); p.lineTo(-22, -57); p.lineTo(-16, -70); });
  } else {
    shape(ctx, wash(ctx, -9, 4, '#dfc39a', '#9a805b'), p => { p.moveTo(-22, -9); p.lineTo(19, -10); p.lineTo(22, 0); p.lineTo(11, 5); p.lineTo(-19, 3); });
    shape(ctx, '#b99c70', p => { p.moveTo(-16, -9); p.lineTo(-14, -26); p.lineTo(13, -26); p.lineTo(17, -9); });
    ctx.fillStyle = '#715d42'; ctx.beginPath(); ctx.ellipse(0, -19, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cfa856'; ctx.beginPath(); ctx.ellipse(0, -20, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
    const glow = ctx.createRadialGradient(-2, -18, 1, 0, -17, 13); glow.addColorStop(0, '#fff0b6'); glow.addColorStop(.4, '#e8b95c'); glow.addColorStop(1, '#a07d3a');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(0, -16, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
    line(ctx, '#f0d6a1', 1.5, p => { p.moveTo(-18, -8); p.lineTo(16, -8); });
  }
  ctx.fillStyle = '#dcc391'; ctx.beginPath(); ctx.ellipse(-6, 2, 15, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawTempleVent(ctx: CanvasRenderingContext2D, x: number, y: number, phase: 'dormant' | 'warning' | 'active', frame = 0) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#77694d38'; ctx.beginPath(); ctx.ellipse(1, 2, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
  shape(ctx, wash(ctx, -14, 12, '#d8c19a', '#a38d66'), p => { p.roundRect(-17, -14, 34, 27, 4); });
  shape(ctx, phase === 'dormant' ? '#494a3e' : '#9c5329', p => { p.roundRect(-12, -10, 24, 18, 2); }, '');
  for (let i = -8; i <= 8; i += 5) line(ctx, '#9a957b', 2.3, p => { p.moveTo(i, -9); p.lineTo(i, 7); });
  line(ctx, '#f0dab0', 1, p => { p.moveTo(-14, 9); p.lineTo(-14, -11); p.lineTo(12, -11); });
  if (phase !== 'dormant') {
    const glow = ctx.createRadialGradient(0, -1, 2, 0, -1, phase === 'active' ? 25 : 19);
    glow.addColorStop(0, phase === 'active' ? '#ffb13c9e' : '#ee954e70'); glow.addColorStop(1, '#ef8e3500');
    ctx.fillStyle = glow; ctx.fillRect(-28, -28, 56, 56);
  }
  if (phase === 'warning') {
    for (let i = 0; i < 3; i++) { const sway = Math.sin(frame + i) * 2;
      line(ctx, '#e6d1a180', 1.5, p => { p.moveTo(-8 + i * 8, -8); p.bezierCurveTo(-13 + i * 8, -15, -4 + i * 8 + sway, -16, -8 + i * 8, -23); }); }
  }
  if (phase === 'active') {
    for (let i = 0; i < 3; i++) {
      const xx = (i - 1) * 8, height = 42 + Math.sin(frame * Math.PI / 4 + i * 2) * 10, sway = Math.sin(frame * Math.PI / 4 + i) * 6;
      shape(ctx, wash(ctx, -height, 2, '#f5bf5a', '#ce6031'), p => {
        p.moveTo(xx - 7, -1); p.bezierCurveTo(xx - 12, -15, xx + sway + 4, -height + 17, xx + sway, -height);
        p.bezierCurveTo(xx + 15, -height + 15, xx + 10, -19, xx + 7, -1);
      }, '#aa5d34');
      shape(ctx, '#ffe4a0', p => { p.moveTo(xx - 3, -1); p.quadraticCurveTo(xx - 5, -14, xx + 2, -29); p.quadraticCurveTo(xx + 3, -13, xx + 5, -1); }, '');
    }
  }
  ctx.restore();
}

export function drawTempleDartLauncher(ctx: CanvasRenderingContext2D, x: number, y: number, direction: number, phase: 'dormant' | 'warning' | 'active') {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#544a3938'; ctx.beginPath(); ctx.ellipse(2, 1, 23, 7, 0, 0, Math.PI * 2); ctx.fill();
  shape(ctx, wash(ctx, -33, 2, '#e0cba4', '#a08b68'), p => {
    p.moveTo(-19, -1); p.lineTo(-19, -24); p.lineTo(-11, -35); p.lineTo(15, -34); p.lineTo(21, -24); p.lineTo(20, 0);
  });
  shape(ctx, '#f0dbb3', p => { p.moveTo(-19, -24); p.lineTo(-11, -35); p.lineTo(15, -34); p.lineTo(20, -24); p.lineTo(0, -20); }, '');
  shape(ctx, '#917a57', p => { p.moveTo(0, -20); p.lineTo(20, -24); p.lineTo(20, 0); p.lineTo(0, 2); }, '');
  line(ctx, '#f5dfb3', 1.5, p => { p.moveTo(-15, -3); p.lineTo(-15, -19); });
  line(ctx, '#719184', 2, p => { p.moveTo(-13, -29); p.lineTo(-7, -31); p.lineTo(-2, -27); p.lineTo(5, -29); });
  const angle = direction * Math.PI / 2, px = Math.cos(angle) * 11, py = -16 + Math.sin(angle) * 7;
  ctx.save(); ctx.translate(px, py); ctx.rotate(angle);
  shape(ctx, '#8b754b', p => { p.roundRect(-8, -8, 16, 16, 3); });
  shape(ctx, phase === 'dormant' ? '#393c32' : '#a46536', p => { p.roundRect(-4, -5, 9, 10, 2); }, '');
  line(ctx, '#d1b377', 1.5, p => { p.moveTo(-7, -6); p.lineTo(5, -6); });
  if (phase !== 'dormant') {
    const glow = ctx.createRadialGradient(2, 0, 1, 2, 0, 14); glow.addColorStop(0, '#f2c077b0'); glow.addColorStop(1, '#f2c07700');
    ctx.fillStyle = glow; ctx.fillRect(-13, -15, 30, 30);
  }
  ctx.restore();
  ctx.fillStyle = '#dcc391'; ctx.beginPath(); ctx.ellipse(-5, 2, 15, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawTempleDart(ctx: CanvasRenderingContext2D) {
  line(ctx, '#4c4938', 3.5, p => { p.moveTo(6, 8); p.lineTo(31, 8); });
  line(ctx, '#e5d9b6', 1.8, p => { p.moveTo(7, 7.5); p.lineTo(29, 7.5); });
  shape(ctx, '#d4d5be', p => { p.moveTo(33, 8); p.lineTo(25, 4); p.lineTo(27, 8); p.lineTo(25, 12); }, '#555743');
  shape(ctx, '#9d7250', p => { p.moveTo(8, 8); p.lineTo(3, 4); p.lineTo(3, 11); p.lineTo(9, 10); }, '');
}
