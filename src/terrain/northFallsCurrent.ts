import { CFG } from '../config';
import { NORTH_FALLS_OUTLET_Y, NORTH_FALLS_SHORES, riverCenter } from './northFalls';

type Point = { x: number; y: number };
export type WaterStage = 'upstream' | 'drop' | 'splash' | 'pool' | 'land';
export type SwimmerPose = Point & { stage: WaterStage; tilt: number; immersion: number };

type WaterPose = SwimmerPose & (
  { stage: 'upstream' | 'drop' | 'splash' } | { stage: 'pool' | 'land'; drift: number }
);

export const NORTH_FALLS_SWIM_SPEED = 81;
const LANE_MERGE_DISTANCE = 114;
const lanes = [422, 511, 551] as const;
export const NORTH_FALLS_ENTRY = { x: lanes[1], y: -8 };
const LIP = 1100;
const IMPACT = LIP + 720;
const SURFACE = IMPACT + 64;
const POOL_CENTER = 502;
const MAX_FLIGHT_MS = 1450;
const PREDICTION_STEP_MS = 25;

export function northFallsBank(player: Point): 0 | 1 {
  return player.x < (player.y < NORTH_FALLS_OUTLET_Y ? POOL_CENTER : riverCenter(player.y)) ? 0 : 1;
}

export function landingPoint(bank: 0 | 1): Point {
  const [col, row] = NORTH_FALLS_SHORES[bank];
  return { x: (col + .5) * CFG.tile, y: (row + .5) * CFG.tile };
}

export class NorthFallsCurrent {
  private readonly lipX: number;
  private readonly baseX: number;
  private drift = 0;

  constructor(lane: number, private readonly startTime: number) {
    this.lipX = lanes[lane];
    this.baseX = this.lipX + (lane === 0 ? -13 : 12);
  }

  sample(time: number, delta: number, player: Point): SwimmerPose {
    const pose = this.predict(time, delta, player);
    if (pose.stage === 'pool' || pose.stage === 'land') this.drift = pose.drift;
    return pose;
  }

  intercept(time: number, player: Point, flightMs: (point: Point) => number): Point | null {
    // A cannonball can meet a falling target while it's approaching the tower
    // and miss it again near the bottom. Find the first reachable point.
    const elapsed = time - this.startTime;
    if (elapsed >= IMPACT && elapsed < SURFACE) return null;
    const horizon = elapsed < IMPACT ? Math.min(MAX_FLIGHT_MS, IMPACT - elapsed - 1) : MAX_FLIGHT_MS;
    for (let ms = 0; ms <= horizon; ms += PREDICTION_STEP_MS) {
      const pose = this.predict(time + ms, ms, player);
      if (flightMs(pose) <= ms) return { x: pose.x, y: pose.y };
    }
    return null;
  }

  private predict(time: number, delta: number, player: Point): WaterPose {
    const elapsed = time - this.startTime;
    if (elapsed < LIP) {
      const t = elapsed / LIP;
      return { stage: 'upstream', x: this.lipX + 5 * Math.sin(t * Math.PI), y: NORTH_FALLS_ENTRY.y + 91 * t,
        tilt: .15, immersion: .62 + .1 * Math.sin(t * 12) };
    }
    if (elapsed < IMPACT) {
      const t = (elapsed - LIP) / (IMPACT - LIP);
      return { stage: 'drop', x: this.lipX + (this.baseX - this.lipX) * t, y: 83 + 219 * (.23 * t + .77 * t * t),
        tilt: Math.sin(t * Math.PI) * 1.05, immersion: Math.max(0, .6 - t * 3) };
    }
    if (elapsed < SURFACE) {
      return { stage: 'splash', x: this.baseX, y: 302, tilt: 0, immersion: 1 };
    }

    // Keep the swimmer on one continuous curve when the Ranger changes sides mid-swim.
    const bank = northFallsBank(player);
    const to = landingPoint(bank);
    const offset = to.x - POOL_CENTER;
    const step = Math.min(delta, elapsed - SURFACE) * NORTH_FALLS_SWIM_SPEED / 1000;
    const drift = Math.abs(offset - this.drift) <= step ? offset : this.drift + Math.sign(offset - this.drift) * step;
    if (drift === offset) return { drift, stage: 'land', ...to, tilt: 0, immersion: 0 };
    const t = drift / (landingPoint(drift < 0 ? 0 : 1).x - POOL_CENTER);
    const arc = drift < 0 ? 15 : -14;
    // Merge the three lanes at swimming speed, even when crossing to the far bank.
    const swimmingMs = elapsed - SURFACE;
    const traveled = swimmingMs * NORTH_FALLS_SWIM_SPEED / 1000;
    const spread = Math.max(0, 1 - traveled / LANE_MERGE_DISTANCE);
    // Resurface in the foam, then ease out into the pool without a jump downstream.
    const foam = Math.max(0, 1 - swimmingMs / 240) ** 2;
    return {
      stage: 'pool', drift,
      x: POOL_CENTER + drift + (this.baseX - POOL_CENTER) * spread,
      y: 332 - 24 * foam + 68 * t + arc * Math.sin(Math.PI * t) + 1.6 * Math.sin(elapsed / 100),
      tilt: .04 * Math.sin(elapsed / 110),
      immersion: Math.min(.48 - .2 * foam, (1 - t) * 5),
    };
  }
}
