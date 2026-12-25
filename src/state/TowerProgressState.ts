import { TOWER_KINDS, type TowerKind } from './towers';

export const TIER_2_XP = 600;
export const TIER_3_XP = 3000;
export const KILL_BONUS = 5;
export type TowerXp = Record<TowerKind, number>;

export function emptyTowerXp(): TowerXp {
  return { arrow: 0, cannon: 0, laser: 0, lightning: 0 };
}

export class TowerProgressState {
  private earned = emptyTowerXp();

  get xp(): Readonly<TowerXp> { return this.earned; }

  tier(kind: TowerKind): 1 | 2 | 3 {
    if (this.earned[kind] >= TIER_3_XP) return 3;
    // The Meadow tutorial teaches a paid Arrow upgrade before the first real wave.
    return kind === 'arrow' || this.earned[kind] >= TIER_2_XP ? 2 : 1;
  }

  nextThreshold(kind: TowerKind): number | undefined {
    const tier = this.tier(kind);
    return tier === 3 ? undefined : tier === 2 ? TIER_3_XP : TIER_2_XP;
  }

  recordHit(kind: TowerKind, before: number, after: number): number {
    const damage = before - Math.max(0, after);
    if (damage <= 0) return 0;
    const gain = damage + (after <= 0 ? KILL_BONUS : 0);
    this.earned[kind] += gain;
    return gain;
  }

  restore(saved: Partial<TowerXp>) {
    for (const kind of TOWER_KINDS) {
      const xp = saved[kind];
      if (xp !== undefined && Number.isSafeInteger(xp) && xp >= 0) this.earned[kind] = xp;
    }
  }
}
