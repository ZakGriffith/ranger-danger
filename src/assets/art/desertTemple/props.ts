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
  if (variant === 4) {
    shape(ctx, '#8e785a', p => { p.moveTo(-16, -1); p.lineTo(-16, -30); p.lineTo(16, -30); p.lineTo(16, -1); });
    shape(ctx, wash(ctx, -45, -25, '#e9d6ad', '#bca277'), p => {
      p.moveTo(-16, -30); p.lineTo(-16, -45); p.lineTo(16, -45); p.lineTo(16, -30);
    });
    line(ctx, '#c1a77c', 2, p => { p.moveTo(-15, -19); p.lineTo(15, -19); });
    line(ctx, '#725c44', 1.3, p => { p.moveTo(-15, -9); p.lineTo(15, -9); p.moveTo(-4, -9); p.lineTo(-4, -19); });
    line(ctx, '#f0dcb2', 1.3, p => { p.moveTo(-15, -43); p.lineTo(15, -43); });
    line(ctx, '#9d825f', 1, p => { p.moveTo(7, -45); p.lineTo(4, -39); p.lineTo(8, -35); });
    ctx.restore();
    return;
  } else if (variant === 5) {
    shape(ctx, '#917556', p => {
      p.moveTo(-15, 0); p.lineTo(-19, -12); p.lineTo(-19, -39); p.lineTo(18, -39); p.lineTo(19, -11); p.lineTo(15, 0);
    });
    shape(ctx, wash(ctx, -52, -8, '#ebd3a5', '#b0936a'), p => {
      p.moveTo(-17, -42); p.lineTo(-10, -52); p.lineTo(9, -52); p.lineTo(17, -42);
      p.lineTo(14, -17); p.lineTo(8, -10); p.lineTo(-8, -10); p.lineTo(-14, -17);
    });
    line(ctx, '#617c6d', 3, p => { p.moveTo(-11, -25); p.lineTo(11, -25); p.moveTo(-10, -21); p.lineTo(10, -21); });
    line(ctx, '#8c6b49', 1.4, p => { p.moveTo(-6, -41); p.lineTo(0, -46); p.lineTo(6, -41); p.lineTo(0, -36); p.closePath(); });
  } else if (variant === 0) {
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
  } else {
    shape(ctx, wash(ctx, -76, 1, '#d7c19a', '#a38d6d'), p => {
      p.moveTo(-25, 0); p.lineTo(-25, -59); p.lineTo(-18, -75); p.lineTo(16, -77); p.lineTo(26, -61); p.lineTo(26, 0);
    });
    shape(ctx, '#766b57', p => { p.moveTo(-17, -1); p.lineTo(-17, -55); p.quadraticCurveTo(0, -76, 18, -55); p.lineTo(18, 0); });
    shape(ctx, wash(ctx, -58, 0, '#b8a781', '#8f8062'), p => { p.moveTo(-12, 0); p.lineTo(-12, -52); p.quadraticCurveTo(0, -65, 12, -52); p.lineTo(12, 0); });
    line(ctx, '#d3c199', 1.4, p => { p.moveTo(-9, -48); p.quadraticCurveTo(0, -56, 9, -48); p.moveTo(0, -51); p.lineTo(0, -5); });
    line(ctx, '#665b48', 2, p => { p.moveTo(-10, -32); p.lineTo(9, -32); p.moveTo(-11, -16); p.lineTo(9, -16); });
    shape(ctx, '#70968c', p => { p.moveTo(0, -44); p.lineTo(5, -39); p.lineTo(0, -34); p.lineTo(-5, -39); });
    line(ctx, '#f2ddb4', 2, p => { p.moveTo(-22, -4); p.lineTo(-22, -57); p.lineTo(-16, -70); });
  }
  ctx.fillStyle = '#dcc391'; ctx.beginPath(); ctx.ellipse(-6, 2, 15, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawTempleVent(ctx: CanvasRenderingContext2D, x: number, y: number, phase: 'dormant' | 'warning' | 'active') {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#77694d38'; ctx.beginPath(); ctx.ellipse(1, 2, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
  shape(ctx, wash(ctx, -14, 12, '#d8c19a', '#a38d66'), p => { p.roundRect(-17, -14, 34, 27, 4); });
  shape(ctx, phase === 'dormant' ? '#494a3e' : '#9c5329', p => { p.roundRect(-12, -10, 24, 18, 2); }, '');
  for (let i = -8; i <= 8; i += 5) line(ctx, '#9a957b', 2.3, p => { p.moveTo(i, -9); p.lineTo(i, 7); });
  line(ctx, '#f0dab0', 1, p => { p.moveTo(-14, 9); p.lineTo(-14, -11); p.lineTo(12, -11); });
  if (phase === 'warning') {
    const glow = ctx.createRadialGradient(0, -1, 2, 0, -1, 19);
    glow.addColorStop(0, '#ee954e70'); glow.addColorStop(1, '#ef8e3500');
    ctx.fillStyle = glow; ctx.fillRect(-28, -28, 56, 56);
    for (let i = 0; i < 3; i++) { const sway = Math.sin(i) * 2;
      line(ctx, '#e6d1a180', 1.5, p => { p.moveTo(-8 + i * 8, -8); p.bezierCurveTo(-13 + i * 8, -15, -4 + i * 8 + sway, -16, -8 + i * 8, -23); }); }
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
  line(ctx, '#695740', 1, p => {
    p.moveTo(-17, -11); p.lineTo(-10, -12); p.lineTo(-7, -8);
    p.moveTo(8, -32); p.lineTo(10, -27); p.lineTo(16, -26);
  });
  ctx.save(); ctx.translate(0, -16); ctx.scale(1, .64); ctx.rotate(direction * Math.PI / 2);
  shape(ctx, '#a68a5e', p => {
    p.moveTo(-15, -12); p.lineTo(11, -12); p.lineTo(23, -7);
    p.lineTo(23, 7); p.lineTo(11, 12); p.lineTo(-15, 12);
  }, '#644c35');
  shape(ctx, '#dbc39a', p => { p.moveTo(-14, -11); p.lineTo(11, -11); p.lineTo(21, -6); p.lineTo(4, -5); p.lineTo(-14, -6); }, '');
  shape(ctx, '#745739', p => { p.moveTo(10, -6); p.lineTo(22, -5); p.lineTo(22, 5); p.lineTo(10, 6); }, '');
  shape(ctx, '#30271e', p => { p.moveTo(13, -3); p.lineTo(23, -3); p.lineTo(23, 3); p.lineTo(13, 3); }, '');
  line(ctx, phase === 'dormant' ? '#998361' : '#f3af58', 1.6, p => { p.moveTo(15, 4); p.lineTo(23, 4); });
  for (const offset of [-9, -4, 1]) {
    line(ctx, '#6d563a', 1.15, p => { p.moveTo(offset, -5); p.lineTo(offset + 3, 0); p.lineTo(offset, 5); });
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
