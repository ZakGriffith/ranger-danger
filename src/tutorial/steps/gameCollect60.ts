import type { Step, StepContext } from '../Step';
import { CFG } from '../../config';

const upgradeCost = CFG.tower.kinds.arrow.levels[0].upgradeCost;

export const gameCollect60: Step = {
  name: 'game_collect_60',

  render(ctx: StepContext) {
    const needed = upgradeCost - ctx.gameScene.player.money;
    ctx.showPrompt(`Pick up coins for your tower upgrade.\nYou need ${needed} more gold.`, ctx.p(150));
  },

  onCoinCollected(ctx: StepContext) {
    if (ctx.gameScene.player.money < upgradeCost) ctx.showStep();
  },

  update(ctx: StepContext) {
    if (ctx.gameScene.player.money >= upgradeCost) {
      ctx.advanceTo('game_click_tower', 400);
    } else if (ctx.gameScene.enemies.countActive() < 2) {
      ctx.spawnTutorialEnemies(2);
    }
  },
};
