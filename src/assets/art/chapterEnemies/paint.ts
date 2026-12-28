import { ink, oval, wash } from '../forestEnemies/paint';

export { ink };
export type Brush = ReturnType<typeof brushes>;
export type Motion = ReturnType<typeof pose>;

export function pose(phase: number, attacking: boolean) {
  const cycle = phase * 2 * Math.PI;
  const pulse = (at: number, spread: number) =>
    attacking ? Math.max(0, 1 - Math.abs(phase - at) / spread) ** 2 : 0;
  return { phase, cycle, attacking, wind: pulse(.22, .24), hit: pulse(.5, .27) };
}

export function brushes(ctx: CanvasRenderingContext2D) {
  ctx.lineCap = ctx.lineJoin = 'round';
  function path(d: string, fill: string | CanvasGradient | null, width = 0, edge = ink) {
    const p = new Path2D(d);
    if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
    if (width) { ctx.lineWidth = width; ctx.strokeStyle = edge; ctx.stroke(p); }
  }
  function shade(top: number, bottom: number, light: string, mid: string, dark: string) {
    return wash(ctx, top, bottom, [[0, light], [.48, mid], [1, dark]]);
  }
  function dot(x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
    oval(ctx, x, y, rx, ry, color, angle);
  }
  function joint(x: number, y: number, angle: number, draw: () => void) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    draw();
    ctx.restore();
  }
  return { ctx, path, dot, shade, joint };
}
