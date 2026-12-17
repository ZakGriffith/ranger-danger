export const UPGRADABLE_STATS = ['atkSpeed', 'atkPower', 'atkRange', 'runSpeed'] as const;
export type UpgradableStat = typeof UPGRADABLE_STATS[number];

export const UPGRADE_INFO: Record<UpgradableStat, { label: string; percent: number }> = {
  atkSpeed: { label: 'Attack Speed', percent: 15 },
  atkPower: { label: 'Attack Power', percent: 20 },
  atkRange: { label: 'Attack Range', percent: 10 },
  runSpeed: { label: 'Run Speed', percent: 10 },
};

export type RangerPoints = Record<UpgradableStat, number>;
export const emptyPoints = (): RangerPoints => ({ atkSpeed: 0, atkPower: 0, atkRange: 0, runSpeed: 0 });
export const POINT_PERCENT = 5;
export const POINTS_PER_STAT = 4;
export const POINT_CAP = POINTS_PER_STAT * UPGRADABLE_STATS.length;

const COSTS = [20, 30, 40, 55] as const;
export const MAX_UPGRADE_LEVEL = COSTS.length;

export class PlayerUpgradeState {
  private counts = emptyPoints();
  private permanent: Readonly<RangerPoints> = emptyPoints();

  level(stat: UpgradableStat): number {
    return this.counts[stat];
  }

  bonusPercent(stat: UpgradableStat): number {
    return this.permanent[stat] * POINT_PERCENT + UPGRADE_INFO[stat].percent * this.level(stat);
  }

  multiplier(stat: UpgradableStat): number {
    return 1 + this.bonusPercent(stat) / 100;
  }

  cost(stat: UpgradableStat): number | undefined {
    return COSTS[this.level(stat)];
  }

  tryBuy(stat: UpgradableStat, player: { money: number }): boolean {
    const cost = this.cost(stat);
    if (cost === undefined || player.money < cost) return false;
    player.money -= cost;
    this.counts[stat]++;
    return true;
  }

  reset(permanent: Readonly<RangerPoints> = emptyPoints()): void {
    this.permanent = permanent;
    for (const stat of UPGRADABLE_STATS) this.counts[stat] = 0;
  }
}
