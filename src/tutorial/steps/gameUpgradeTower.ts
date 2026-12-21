import type { Step, StepContext } from '../Step';

export const gameUpgradeTower: Step = {
  name: 'game_upgrade_tower',

  render(ctx: StepContext) {
    const game = ctx.gameScene;
    const { worldView, zoom } = game.cameras.main;
    const top = (game.towerPanelBounds.y - worldView.y) * zoom;
    const button = game.towerSelect.upgradeButtonBounds;
    const left = (button.left - worldView.x) * zoom;
    if (left > ctx.p(40)) {
      ctx.drawArrow(left - ctx.p(4), (button.centerY - worldView.y) * zoom, 'right');
    } else {
      ctx.drawArrow((button.centerX - worldView.x) * zoom, (button.bottom - worldView.y) * zoom + ctx.p(4), 'up');
    }
    const promptY = top > ctx.p(165) ? ctx.p(120) : ctx.H - ctx.p(123);
    const verb = ctx.isMobile ? 'Tap' : 'Click';
    ctx.showPrompt(
      `The blue circle shows how far your tower can shoot.\n${verb} Upgrade to hit harder and fire faster.`,
      promptY,
    );
  },

  onTowerDeselected(ctx: StepContext) {
    if (!ctx.pendingStep) ctx.advanceTo('game_click_tower');
  },

  onTowerUpgraded(ctx: StepContext) {
    ctx.advanceTo('game_deselect_tower', 900);
  },
};
