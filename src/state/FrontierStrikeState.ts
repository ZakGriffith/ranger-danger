import { groundDistance } from './groundImpact';
import type { Strike } from './frontier';

// Normal play advances 1.25 game seconds per second. Take the lead-in out of the cooldown.
const VENT_CRACK_MS = 5000 * 1.25;

export const STRIKES = {
  spores: { radius: 48, damage: 9, rest: 14500, color: 0xccf35b },
  vent: { radius: 58, damage: 8, rest: 14500 - VENT_CRACK_MS, color: 0x70faff },
  fracture: { radius: 46, damage: 11, rest: 15500, color: 0x70faff },
  spikes: { radius: 40, damage: 13, rest: 13500, color: 0x70faff },
  wave: { radius: 32, damage: 15, rest: 9500, color: 0x70faff },
  fire: { radius: 45, damage: 16, rest: 12000, color: 0xff922a },
} as const;

type Phase = 'rest' | 'cracking' | 'warning' | 'impact';
type Point = { x: number; y: number };
const WARNING = 2100;
const WAVE_SPEED = .26;

export class FrontierStrikeState {
  phase: Phase = 'rest';
  x = 0;
  y = 0;
  angle = 0;
  length = 0;
  private elapsed = 0;
  private waveHit = false;

  constructor(readonly kind: Strike) { }

  private get impactMs() {
    if (this.kind === 'wave') return this.length / WAVE_SPEED;
    if (this.kind === 'fracture') return 1250;
    if (this.kind === 'spikes' || this.kind === 'vent') return 780;
    return 470;
  }

  get progress() {
    if (this.phase === 'rest') return 0;
    if (this.phase === 'cracking') return this.elapsed / VENT_CRACK_MS;
    return this.elapsed / (this.phase === 'warning' ? WARNING : this.impactMs);
  }

  reset() {
    this.phase = 'rest';
    this.elapsed = 0;
    this.waveHit = false;
  }

  private beginStrike(source: Point, x: number, y: number) {
    this.phase = this.kind === 'vent' ? 'cracking' : 'warning';
    this.elapsed = 0;
    this.x = source.x;
    this.y = source.y;
    if (this.kind === 'wave') {
      this.angle = Math.atan2(y - source.y, x - source.x);
      this.length = Math.hypot(x - source.x, y - source.y) + 128;
    }
  }

  private crossesWave(x: number, y: number, from: number, to: number) {
    if (this.waveHit) return false;
    const dx = x - this.x, dy = y - this.y;
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    const along = dx * c + dy * s;
    // Sweep between frames so a fast-forwarded wave cannot skip the Ranger.
    this.waveHit = along >= from - 10 && along <= to + 10 && Math.abs(dy * c - dx * s) <= STRIKES.wave.radius;
    return this.waveHit;
  }

  advance(delta: number, speed: number, x: number, y: number, findSource?: () => Point | undefined): boolean {
    const before = this.elapsed;
    // Give at least a second of real warning even during a speed change.
    this.elapsed += this.phase === 'warning' ? delta * Math.min(1, 2 / speed) : delta;
    if (this.phase === 'rest' && this.elapsed >= STRIKES[this.kind].rest) {
      const source = findSource ? findSource() : { x, y };
      if (source) this.beginStrike(source, x, y);
    } else if (this.phase === 'cracking' && this.elapsed >= VENT_CRACK_MS) {
      this.phase = 'warning';
      this.elapsed = 0;
    } else if (this.phase === 'warning' && this.elapsed >= WARNING) {
      this.phase = 'impact';
      this.elapsed = 0;
      return this.kind === 'wave' ? this.crossesWave(x, y, 0, 0)
        : groundDistance(x, y, this.x, this.y) <= STRIKES[this.kind].radius;
    } else if (this.phase === 'impact') {
      const hit = this.kind === 'wave' && this.crossesWave(x, y, before * WAVE_SPEED, Math.min(this.length, this.elapsed * WAVE_SPEED));
      if (this.elapsed >= this.impactMs) this.reset();
      return hit;
    }
    return false;
  }
}
