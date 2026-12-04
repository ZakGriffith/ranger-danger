export const TEMPLE_ROTOR_FRAMES = 64;
const TAU = Math.PI * 2;

export function templeRotorKey(angle: number) {
  const index = Math.round(angle / TAU * TEMPLE_ROTOR_FRAMES);
  return `temple_rotor_${(index % TEMPLE_ROTOR_FRAMES + TEMPLE_ROTOR_FRAMES) % TEMPLE_ROTOR_FRAMES}`;
}

export function drawTempleRotor(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number) {
  ctx.save();
  ctx.translate(x, y);
  const ellipse = (rx: number, ry: number, at: number, fill: string | CanvasGradient, stroke = '#6c5037') => {
    ctx.beginPath();
    ctx.ellipse(0, at, rx, ry, 0, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.3; ctx.stroke(); }
  };
  ellipse(25, 8, 2, '#513a283f', '');
  ellipse(22, 10, -1, '#816244');
  ellipse(22, 10, -6, '#cfad7c');
  ellipse(18, 9, -11, '#94704d');
  ellipse(18, 9, -17, '#d3b485');
  ellipse(17, 8, -23, '#816044');
  const stone = ctx.createLinearGradient(-16, -31, 17, -15);
  stone.addColorStop(0, '#f0d7a9');
  stone.addColorStop(.55, '#c9a477');
  stone.addColorStop(1, '#a77e53');
  ellipse(18, 10, -28, stone);

  ctx.translate(0, -28);
  ctx.scale(1, .56);
  ctx.rotate(frame / TEMPLE_ROTOR_FRAMES * TAU);
  ctx.strokeStyle = '#775a3d';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate(i * TAU / 8);
    ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(16, 0); ctx.lineTo(14, 2); ctx.stroke();
    ctx.restore();
  }

  // The raised muzzle and inlaid arrow are part of the same rotating stone.
  ctx.beginPath();
  ctx.moveTo(-9, -7); ctx.lineTo(11, -9); ctx.lineTo(22, -6);
  ctx.lineTo(22, 6); ctx.lineTo(11, 9); ctx.lineTo(-9, 7); ctx.closePath();
  ctx.fillStyle = '#94714d'; ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-9, -7); ctx.lineTo(11, -9); ctx.lineTo(21, -5);
  ctx.lineTo(11, 3); ctx.lineTo(-8, 4); ctx.closePath();
  ctx.fillStyle = '#e6c89b'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-4, -1); ctx.lineTo(9, -1);
  ctx.moveTo(5, -4); ctx.lineTo(10, -1); ctx.lineTo(5, 2);
  ctx.strokeStyle = '#506556'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#342c24'; ctx.fillRect(16, -3, 6, 6);
  ctx.fillStyle = '#d7a45b'; ctx.fillRect(17, -1.5, 4, 3);
  ctx.restore();
}
