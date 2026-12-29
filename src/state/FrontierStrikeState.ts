import type { Strike } from './frontier';

export const STRIKES = {
  spores: { radius: 48, damage: 9, rest: 14500, color: 0xccf35b },
  ice: { radius: 40, damage: 13, rest: 13500, color: 0x70faff },
  fire: { radius: 45, damage: 16, rest: 12000, color: 0xff922a },
} as const;

type Phase = 'rest' | 'warning' | 'impact';
const WARNING = 2100;
const IMPACT = 470;

export class FrontierStrikeState {
  phase: Phase = 'rest';
  x = 0;
  y = 0;
  private elapsed = 0;

  constructor(readonly kind: Strike) { }

  get progress() { return this.elapsed / (this.phase === 'warning' ? WARNING : IMPACT); }

  reset() {
    this.phase = 'rest';
    this.elapsed = 0;
  }

  advance(delta: number, speed: number, x: number, y: number): boolean {
    // Give at least a second of real warning even during a speed change.
    this.elapsed += this.phase === 'warning' ? delta * Math.min(1, 2 / speed) : delta;
    if (this.phase === 'rest' && this.elapsed >= STRIKES[this.kind].rest) {
      this.phase = 'warning';
      this.elapsed = 0;
      this.x = x;
      this.y = y;
    } else if (this.phase === 'warning' && this.elapsed >= WARNING) {
      this.phase = 'impact';
      this.elapsed = 0;
      return Math.hypot(x - this.x, y - this.y) <= STRIKES[this.kind].radius;
    } else if (this.phase === 'impact' && this.elapsed >= IMPACT) this.reset();
    return false;
  }
}
