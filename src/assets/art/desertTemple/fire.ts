export const TEMPLE_FIRE_FRAMES = 40;
const TAU = Math.PI * 2;

export function drawVentFire(ctx: CanvasRenderingContext2D, frame: number) {
  const time = frame / TEMPLE_FIRE_FRAMES * TAU;
  const glow = ctx.createRadialGradient(0, -13, 3, 0, -15, 29);
  glow.addColorStop(0, '#ffc45c81');
  glow.addColorStop(1, '#ef802000');
  ctx.fillStyle = glow;
  ctx.fillRect(-30, -45, 60, 60);

  // Blades share a broad root and curve independently as the hot gas rises.
  for (const [index, root, tall, wide] of [[0, -9, 34, 7], [1, 8, 43, 9], [2, -2, 58, 12], [3, 3, 32, 10]]) {
    const phase = time + index * 2.13;
    const height = tall + Math.sin(phase * 2) * 5 + Math.sin(phase * 3 + 1) * 3;
    const lean = Math.sin(phase) * 10 + Math.cos(phase * 3) * 3;
    const curl = Math.sin(phase * 2 + 1) * 7;
    const flame = ctx.createLinearGradient(0, -height, 0, 5);
    flame.addColorStop(0, '#c9552455');
    flame.addColorStop(.26, '#e77325d9');
    flame.addColorStop(.6, '#ffac38');
    flame.addColorStop(.87, '#ffe18a');
    flame.addColorStop(1, '#ffb644');
    ctx.beginPath();
    ctx.moveTo(root - wide, 2);
    ctx.bezierCurveTo(root - wide * 1.6, -height * .32, root + curl * .6, -height * .59, root + lean - 1, -height);
    ctx.bezierCurveTo(root + lean + 10, -height * .84, root + curl - 6, -height * .64, root + curl + 4, -height * .49);
    ctx.bezierCurveTo(root + wide * 1.7, -height * .27, root + wide * 1.5, -height * .05, root + wide, 3);
    ctx.quadraticCurveTo(root, 8, root - wide, 2);
    ctx.fillStyle = flame;
    ctx.fill();
  }

  const heart = ctx.createLinearGradient(0, -34, 0, 4);
  heart.addColorStop(0, '#ffc34e00');
  heart.addColorStop(.47, '#fff0a1d9');
  heart.addColorStop(1, '#fff8cd');
  ctx.beginPath();
  ctx.moveTo(-10, 1);
  ctx.bezierCurveTo(-13, -12, 5 + Math.sin(time * 2) * 8, -19, -1 + Math.sin(time) * 7, -34);
  ctx.bezierCurveTo(23, -20, 3, -13, 12, 1);
  ctx.quadraticCurveTo(2, 7, -10, 1);
  ctx.fillStyle = heart;
  ctx.fill();

  for (let i = 0; i < 8; i++) {
    const age = (frame / TEMPLE_FIRE_FRAMES + i * .381966) % 1;
    const x = Math.sin(i * 13 + age * 5) * (6 + age * 17);
    const y = -10 - age * (51 + i % 3 * 7);
    ctx.globalAlpha = Math.sin(age * Math.PI) * .85;
    ctx.fillStyle = i % 2 ? '#ffd57c' : '#ff9d46';
    ctx.beginPath();
    ctx.ellipse(x, y, 1.1 - age * .55, 1.6 - age * .7, .24, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
