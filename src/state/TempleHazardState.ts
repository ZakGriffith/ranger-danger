export type TempleHazardPhase = 'dormant' | 'warning' | 'active';
export const TEMPLE_HAZARDS = {
  vent: { warning: 1600, active: 1900, rest: 8500, damage: 14 },
  beam: { warning: 2000, active: 1500, rest: 6500, damage: 12, enemyDamage: 10, bossDamage: 6, reach: 150, width: 5 },
  dart: { warning: 1700, active: 1400, rest: 9500, damage: 10, reach: 240, speed: 230, count: 3, shotInterval: 420 },
  damageInterval: 850,
};

export class TempleHazardState {
  private startAt: number | null = null;
  constructor(readonly kind: 'vent' | 'beam' | 'dart', private delay: number) {}

  reveal(time: number) {
    if (this.startAt === null) this.startAt = time + 1800 + this.delay;
  }

  hasStarted(time: number) { return this.startAt !== null && time >= this.startAt; }

  sample(time: number): { phase: TempleHazardPhase; elapsed: number; cycle: number } {
    if (this.startAt === null || time < this.startAt) return { phase: 'dormant', elapsed: 0, cycle: 0 };
    const timing = TEMPLE_HAZARDS[this.kind], duration = timing.warning + timing.active + timing.rest;
    const since = time - this.startAt, elapsed = since % duration, cycle = Math.floor(since / duration);
    if (elapsed < timing.warning) return { phase: 'warning', elapsed, cycle };
    if (elapsed < timing.warning + timing.active) return { phase: 'active', elapsed: elapsed - timing.warning, cycle };
    return { phase: 'dormant', elapsed: elapsed - timing.warning - timing.active, cycle };
  }

  activeWindows(from: number, to: number) {
    const windows: { cycle: number; from: number; to: number }[] = [];
    if (this.startAt === null || to < this.startAt) return windows;
    const timing = TEMPLE_HAZARDS[this.kind], period = timing.warning + timing.active + timing.rest;
    const first = Math.max(0, Math.floor((from - this.startAt) / period)), last = Math.floor((to - this.startAt) / period);
    for (let cycle = first; cycle <= last; cycle++) {
      const start = this.startAt + cycle * period + timing.warning, end = start + timing.active;
      if (to >= start && from < end) windows.push({ cycle, from: Math.max(0, from - start) / timing.active,
        to: Math.min(timing.active, to - start) / timing.active });
    }
    return windows;
  }
}
