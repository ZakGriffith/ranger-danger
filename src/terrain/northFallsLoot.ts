import { NORTH_FALLS_FORD_Y, NORTH_FALLS_OUTLET_Y, riverCenter } from './northFalls';
import { landingPoint, northFallsBank, NORTH_FALLS_SWIM_SPEED } from './northFallsCurrent';

type Point = { x: number; y: number };
const DRIFT_SPEED = NORTH_FALLS_SWIM_SPEED / 2;
const LIP_Y = 83;
const FOAM_Y = 310;
const POOL_Y = 335;
const TAU = 2 * Math.PI;

export class NorthFallsLoot {
  private readonly upstreamMs: number;
  private readonly fallMs: number;
  private readonly impactX: number;
  private x: number;
  private y: number;
  private age = 0;

  constructor(private readonly start: Point, private readonly scatter: Point) {
    this.upstreamMs = Math.max(0, LIP_Y - start.y) * 5;
    const height = Math.max(0, FOAM_Y - Math.max(start.y, LIP_Y));
    this.fallMs = Math.sqrt(height) * 39;
    // The outer cliff faces drain into the edges of the plunge pool.
    this.impactX = height ? Math.max(355, Math.min(648, start.x + scatter.x)) : start.x;
    this.x = this.impactX;
    this.y = height ? POOL_Y : start.y;
  }

  private driftToFord() {
    const stopY = NORTH_FALLS_FORD_Y + this.scatter.y;
    const y = Math.min(stopY, this.start.y + this.age * DRIFT_SPEED / 1000);
    // Follow the bend in the same part of the channel, easing bank drops
    // inward so they clear the narrower stretches of river.
    const offset = this.start.x - riverCenter(this.start.y);
    const lane = offset * .35 + this.scatter.x;
    const x = riverCenter(y) + lane + (offset - lane) * Math.exp((this.start.y - y) / 40);
    if (y === stopY) return { x, y, angle: 0, stage: 'shore' as const };
    const bob = Math.sin(this.age / 92) * Math.min(1, (stopY - y) / 16);
    return { x, y, angle: bob * .28, stage: 'float' as const };
  }

  advance(delta: number, player: Point) {
    this.age += delta;
    if (this.start.y >= NORTH_FALLS_OUTLET_Y) return this.driftToFord();

    const falling = this.age - this.upstreamMs;
    if (falling < 0) {
      const t = this.age / this.upstreamMs;
      return { x: this.start.x + 3 * Math.sin(t * Math.PI), y: this.start.y + (LIP_Y - this.start.y) * t,
        angle: .3 * Math.sin(t * TAU), stage: 'float' as const };
    }
    if (falling < this.fallMs) {
      const t = falling / this.fallMs;
      const top = Math.max(LIP_Y, this.start.y);
      return { x: this.start.x + (this.impactX - this.start.x) * t,
        y: top + (FOAM_Y - top) * t * (.22 + .78 * t), angle: t * TAU, stage: 'fall' as const };
    }
    const wet = falling - this.fallMs;
    const splashMs = this.fallMs ? 190 : 0;
    if (wet < splashMs) {
      const t = wet / splashMs;
      return { x: this.impactX, y: FOAM_Y + (POOL_Y - FOAM_Y) * t - 9 * Math.sin(Math.PI * t),
        angle: 0, stage: 'splash' as const };
    }

    // Steer from the current position so changing banks never teleports the coin.
    const bank = northFallsBank(player);
    const shore = landingPoint(bank);
    // The banks slope in opposite directions. Keep the spread on dry sand
    // inside the one tile that builders must leave open on each side.
    const slope = bank === 0 ? .65 : -.65;
    const dx = shore.x + this.scatter.x - this.x;
    const dy = shore.y + slope * this.scatter.x + 3 + this.scatter.y * .4 - this.y;
    const distance = Math.hypot(dx, dy);
    const step = Math.min(delta, wet - splashMs) * DRIFT_SPEED / 1000;
    if (distance <= step) return { x: this.x + dx, y: this.y + dy, angle: 0, stage: 'shore' as const };
    this.x += dx * step / distance;
    this.y += dy * step / distance;
    const bob = Math.sin((wet - splashMs) / 92) * Math.min(1, distance / 16);
    return { x: this.x, y: this.y + bob * 2, angle: bob * .28, stage: 'float' as const };
  }
}
