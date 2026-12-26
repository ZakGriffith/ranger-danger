import type { CFG } from '../config';
import { campaignPosition } from '../levels';

export type TowerKind = keyof typeof CFG.tower.kinds;
export const TOWERS = {
  arrow:     { name: 'Arrow',     mission: 1, base: 't_base' },
  cannon:    { name: 'Cannon',    mission: 2, base: 'c_base' },
  laser:     { name: 'Laser',     mission: 3, base: 'laser_base' },
  lightning: { name: 'Lightning', mission: 5, base: 'lightning_base' },
} as const satisfies Record<TowerKind, { name: string; mission: number; base: string }>;

export const TOWER_KINDS = Object.keys(TOWERS) as TowerKind[];

export function unlockedTowers(levelIds: Iterable<number>): ReadonlySet<TowerKind> {
  // Older campaigns can have medals beyond missions inserted later in the route.
  const furthest = Math.max(...Array.from(levelIds, campaignPosition));
  return new Set(TOWER_KINDS.filter(kind => TOWERS[kind].mission <= furthest));
}
