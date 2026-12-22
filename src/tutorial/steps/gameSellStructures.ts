import { CFG } from '../../config';
import type { Step, StepContext } from '../Step';

export class GameSellStructuresStep implements Step {
  readonly name = 'game_sell_structures' as const;
  private advanceAt = 0;

  enter(ctx: StepContext) {
    this.advanceAt = ctx.scene.time.now + 5000;
  }

  render(ctx: StepContext) {
    ctx.showPrompt(
      ctx.isMobile
        ? 'After training, tap a tower and choose Sell.\nTo sell a wall, select Wall and tap the wall.'
        : 'After training, hold X and click a wall or tower to sell it.',
      ctx.p(150),
    );
  }

  update(ctx: StepContext, time: number) {
    if (time < this.advanceAt) return;
    const cost = CFG.tower.kinds.arrow.levels[0].upgradeCost;
    ctx.advanceTo(ctx.gameScene.player.money >= cost ? 'game_click_tower' : 'game_collect_60');
  }

  exit(ctx: StepContext) {
    ctx.spawnTutorialEnemies(6);
  }
}
