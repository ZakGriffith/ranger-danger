import { ink, line, oval, shape, wash } from '../forestEnemies/paint';

export { ink, line, oval, shape, wash };
export type DesertAction = 'move' | 'attack';
export const TAU = Math.PI * 2;

export function ease(a: number, b: number, phase: number): number {
  const t = Math.max(0, Math.min(1, (phase - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function motion(action: DesertAction, phase: number) {
  return {
    cycle: action === 'move' ? phase * TAU : .3,
    wind: action === 'attack' ? ease(.02, .28, phase) - ease(.32, .5, phase) : 0,
    hit: action === 'attack' ? ease(.3, .5, phase) - ease(.62, .98, phase) : 0,
  };
}

export function joint(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  oval(ctx, x, y, radius + 1.3, radius + .6, ink);
  oval(ctx, x - .5, y - .6, radius, radius * .78, color);
  oval(ctx, x - 1.2, y - 1.5, radius * .42, radius * .23, '#e4c498');
}

export function segment(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, width: number, top: string, shade: string) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  ctx.save(); ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
  shape(ctx, wash(ctx, -width, width, [[0, top], [.4, shade], [1, '#3a303b']]), 2, p => {
    p.moveTo(-2, -width * .65); p.quadraticCurveTo(length * .32, -width * 1.1, length + 1, -width * .38);
    p.lineTo(length + 2, width * .38); p.quadraticCurveTo(length * .35, width * .86, -2, width * .55);
  });
  line(ctx, top, 1, p => { p.moveTo(1, -width * .48); p.lineTo(length - 2, -width * .25); });
  ctx.restore();
}

export function thorn(ctx: CanvasRenderingContext2D, x: number, y: number, length: number, angle: number, width = 3) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  shape(ctx, wash(ctx, -length, 1, [[0, '#f1dfb1'], [.5, '#c5a781'], [1, '#76616a']]), 1.1, p => {
    p.moveTo(-width, 1); p.quadraticCurveTo(-width * .4, -length * .57, 2, -length);
    p.quadraticCurveTo(width * .35, -length * .42, width, 1);
  });
  ctx.restore();
}
