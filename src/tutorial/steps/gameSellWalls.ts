import { CFG } from '../../config';
import { tutorialUI } from '../highlight';
import type { Step } from '../Step';

export const gameSellWalls: Step = {
  name: 'game_sell_walls',

  render(ctx) {
    const ui = tutorialUI(ctx);
    const verb = ctx.isMobile ? 'Tap' : 'Click';
    const finish = ctx.isMobile ? 'Tap Wall' : 'Press Esc or click Wall';
    ctx.showPrompt(
      `You can keep all three walls.\n${verb} a wall to mark it for sale. ${verb} again to undo.\n${finish} to continue.`,
      ctx.p(150),
    );
    ui.buildHintText.setText(ctx.isMobile
      ? 'Sales start when play resumes'
      : 'Shift-drag to mark several walls • Sales start when play resumes');
    const button = ui.btnWall.getBounds();
    const pad = ctx.p(4);
    ctx.overlay.lineStyle(ctx.p(2), 0x4ad96a, 0.9);
    ctx.overlay.strokeRoundedRect(button.x - pad, button.y - pad, button.width + 2 * pad, button.height + 2 * pad, pad);
  },

  onBuildMode(ctx, active) {
    if (active) return;
    ctx.spawnTutorialEnemies(6);
    const cost = CFG.tower.kinds.arrow.levels[0].upgradeCost;
    ctx.advanceTo(ctx.gameScene.player.money >= cost ? 'game_click_tower' : 'game_collect_60');
  },
};
