import { CFG } from '../../config';
import type { Step } from '../Step';

export const gameRemoveStructures: Step = {
  name: 'game_remove_structures',

  render(ctx) {
    const cost = CFG.tower.kinds.arrow.levels[0].upgradeCost;
    const next = ctx.gameScene.player.money >= cost ? 'game_click_tower' : 'game_collect_60';
    ctx.showClickPrompt(
      ctx.isMobile
        ? 'After training, tap a tower and choose Sell to remove it.\nTo remove a wall, select Wall and tap the wall.'
        : 'After training, hold X and click a wall or tower\nto mark it for destruction.\nThis works in and out of build mode.',
      ctx.p(150),
      next,
    );
  },

  exit(ctx) {
    // Give players time to read before the next group attacks.
    ctx.spawnTutorialEnemies(6);
  },
};
