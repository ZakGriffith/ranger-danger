import type { Step, StepContext } from '../Step';

export const gameUpgradeTower: Step = {
  name: 'game_upgrade_tower',

  render(ctx: StepContext) {
    const game = ctx.gameScene;
    const { x, y, w, h } = game.towerPanelBounds;
    const camera = game.cameras.main;
    const left = (x - camera.worldView.x) * camera.zoom;
    const top = (y - camera.worldView.y) * camera.zoom;
    ctx.drawDimWithRect(left, top, w * camera.zoom, h * camera.zoom);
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
