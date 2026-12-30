import type { EnemyKind } from '../entities/Enemy';
import type { WaveState } from './WaveState';
import { campaignPacks, type PackPlan, type Route } from './campaignPacks';

export type PackEntry = { x: number; y: number } & (
  { type: 'falls'; lane: number } | { type: 'bridge'; bank: 0 | 1 } | { type: 'alley' }
);

export type IncomingPack = {
  angle: number;
  groups: { kind: EnemyKind; count: number }[];
  entry?: PackEntry;
  members: readonly EnemyKind[];
};

// The HUD's 1× speed advances the simulation by 1.25 seconds per second.
const SECOND = 1250;
const PACK_WARNING_MS = 4 * SECOND;

export class CampaignPackState {
  private wave = -1;
  private index = 0;
  private nextAt = 0;
  private plans: PackPlan[] = [];
  private inRecovery = false;
  incoming?: IncomingPack;

  constructor(private levelId: number, private resolve: (route: Route, kind: EnemyKind) => PackEntry) {}

  get recovering() { return this.inRecovery; }

  advance(time: number, state: WaveState, quota: number): IncomingPack | undefined {
    const { wave, waveStartAt, waveBreakUntil, waveSpawned } = state;
    if (waveStartAt === Infinity || waveSpawned >= quota) return;
    if (wave !== this.wave) {
      this.wave = wave;
      this.index = 0;
      this.incoming = undefined;
      this.inRecovery = false;
      this.plans = campaignPacks(this.levelId, wave, quota);
      // Finishing training skips the build break. Still give the full first warning.
      this.nextAt = Math.max(waveStartAt, waveBreakUntil, time + PACK_WARNING_MS);
    }
    const plan = this.plans[this.index];
    if (!this.incoming && time >= this.nextAt - PACK_WARNING_MS) {
      // A skipped update must not release an unannounced pack.
      this.nextAt = time + PACK_WARNING_MS;
      const counts = new Map<EnemyKind, number>();
      for (const kind of plan.members) counts.set(kind, (counts.get(kind) ?? 0) + 1);
      this.incoming = {
        angle: plan.angle ?? Math.random() * 2 * Math.PI,
        groups: Array.from(counts, ([kind, count]) => ({ kind, count })),
        entry: plan.route && this.resolve(plan.route, plan.members[0]),
        members: plan.members,
      };
    }
    if (!this.incoming || time < this.nextAt) return;

    const pack = this.incoming;
    this.incoming = undefined;
    this.index++;
    this.inRecovery = !!plan.recoveryMs;
    const progress = waveSpawned / quota;
    const seconds = this.levelId === 1
      ? (wave === 0 ? 11 - 4 * progress : 8 - 2.5 * progress)
      : Math.max(4.5, 8 - wave * .65 - progress * 2.5 - (plan.route ? 2 : 0));
    this.nextAt = time + (plan.recoveryMs ?? Math.round(seconds * SECOND));
    return pack;
  }
}
