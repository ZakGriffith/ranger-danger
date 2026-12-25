import type { MeadowEnemyPose } from '../meadowEnemies/pose';

export function drawStoneGuardian(c: CanvasRenderingContext2D, pose: MeadowEnemyPose) {
  const { phase, strike, anticipation, lunge } = pose;
  const step = pose.mode === 'move' ? Math.sin(phase * Math.PI * 2) : 0;
  const swing = pose.mode === 'move' ? Math.cos(phase * Math.PI * 2) : 0;
  c.lineJoin = 'round';
  function fill(d: string, color: string, stroke = 0) {
    const p = new Path2D(d);
    c.fillStyle = color; c.fill(p);
    if (stroke) { c.lineWidth = stroke; c.strokeStyle = '#22202b'; c.stroke(p); }
  }
  function block(x: number, y: number, w: number, h: number, moss = false) {
    c.save(); c.translate(x, y); c.scale(w / 20, h / 20);
    fill('M-10 -7L-5 -10H7L10 -5L9 7L4 10H-7L-10 5Z', '#524c56', 1.7);
    fill('M-9 -6L-5 -9L6 -9L8 -5L4 6L-6 7L-9 3Z', '#8c8576');
    fill('M-9 -6L-4 -9L6 -9L8 -6L-4 -4Z', '#d0c3a0');
    fill('M-8 -5L-4 -3L-5 6L-9 3Z', '#aca48c');
    fill('M4 7L1 2L3 -2L2 2L6 6Z', '#635653');
    if (moss) {
      fill('M-10 -4L-7 -9L-2 -11L5 -9L1 -6L-1 -2L-4 -5L-8 -2Z', '#535e34');
      fill('M-9 -5L-6 -9L-1 -10L3 -9L-3 -7L-5 -7Z', '#a4ac57');
    }
    c.restore();
  }

  for (const side of [1, -1]) {
    const x = side * (8 + step * 6);
    const y = -6 - 5 * Math.max(0, side * swing);
    block(x - 2, y - 7, 13, 15);
    block(x + 1, y, 17, 11);
  }
  c.translate(3 * lunge - 3 * anticipation, 2 * Math.abs(step) + 2 * lunge);
  block(16 + swing * 4, -24, 14, 18);
  block(18 + 7 * lunge + swing * 3, -18, 14, 15);
  block(0, -19, 24, 15);
  block(0, -29, 34, 23, true);
  fill('M-1 -33L8 -38L15 -30L8 -20Z', '#41333b', 1.4);
  fill('M3 -31L8 -35L12 -30L8 -24Z', '#d87334');
  fill('M6 -31L8 -34L10 -30L8 -27Z', '#fff195');
  block(5, -42, 22, 17, true);
  fill('M-3 -43L7 -40L15 -43L14 -38L7 -37L-2 -39Z', '#2f2330');
  fill('M0 -41L6 -40L5 -38.5L1 -39Z M9 -40L14 -41L13 -39L9 -38Z', '#ffdb67');
  c.translate(-15 + 13 * strike, -30);
  c.rotate(.38 * swing - 1.28 * strike + .46 * anticipation);
  block(-1, 8, 14, 19);
  block(0, -2, 20, 18, true);
  block(0, 16, 19, 17);
  fill('M-6 13L-5 22L-4 14Z M0 14L1 23L2 14Z', '#4c4547');
}
