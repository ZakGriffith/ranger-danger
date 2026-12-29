import type { ChapterEnemy } from './chapterEnemies';

export type Formation = { kind: ChapterEnemy; angle: number };
type Slot = { delay: number; formation?: Formation; recovery?: boolean };

export class FrontierWaveState {
  private wave = -1;
  private slots: Slot[] = [];
  private nextAt = 0;
  private inRecovery = false;

  constructor(
    private readonly assaults: readonly ChapterEnemy[],
    private readonly quota: number,
    private readonly minInterval: number,
    private readonly ramp: number,
  ) {}

  private beginWave(wave: number) {
    this.wave = wave;
    this.nextAt = 0;
    // Ramp by wave here. The shared timer would also accelerate during the lulls.
    const interval = this.minInterval * (1 + 4.6 * this.ramp ** (2 * wave));
    this.slots = Array.from({ length: this.quota }, (_, i) => ({
      delay: interval * (1.1 - .25 * i / this.quota),
    }));

    const direction = Math.random() * Math.PI * 2;
    const groups = this.assaults.length;
    for (let i = 0; i < groups; i++) {
      const kind = this.assaults[(i + wave) % groups];
      const heavy = kind === 'woolly_mammoth' || kind === 'basalt_knight';
      const count = heavy ? 2 + Math.min(2, Math.floor(wave / 2)) : 4 + Math.min(3, wave);
      const start = Math.floor(this.quota * (i + 1) / (groups + 1));
      const bearing = direction + i * 2.4;
      for (let j = 0; j < count; j++) {
        const angle = bearing + (j - (count - 1) / 2) * (heavy ? .21 : .1);
        this.slots[start + j] = {
          delay: j === 0 ? interval + 1200 : heavy ? 1350 : 340,
          formation: { kind, angle },
        };
      }
      // Slower walkers need a head start or the next pack reaches the Ranger first.
      this.slots[start + count] = { delay: heavy ? 9500 : 5800, recovery: true };
    }
  }

  get recovering() { return this.inRecovery; }

  next(wave: number, spawned: number, time: number): Slot | undefined {
    if (wave !== this.wave) this.beginWave(wave);
    if (spawned >= this.quota || time < this.nextAt) return;
    const following = this.slots[spawned + 1];
    this.inRecovery = !!following?.recovery;
    // Advance from the actual release so a slow frame never dumps a backlog.
    if (following) this.nextAt = time + following.delay;
    return this.slots[spawned];
  }
}
