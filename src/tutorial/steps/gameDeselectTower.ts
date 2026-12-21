import type { Step, StepContext } from '../Step';

export const gameDeselectTower: Step = {
  name: 'game_deselect_tower',

  render(ctx: StepContext) {
    if (!ctx.gameScene?.selectedTower) {
      ctx.advanceTo('game_speed');
      return;
    }
    ctx.showPrompt(
      ctx.isMobile
        ? 'Tap outside the panel to close it.'
        : 'Click outside the panel to close it.',
      ctx.p(150),
    );
  },

  onTowerDeselected(ctx: StepContext) {
    ctx.advanceTo('game_speed', 400);
  },
};
