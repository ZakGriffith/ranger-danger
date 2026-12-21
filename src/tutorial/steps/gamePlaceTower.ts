import type { Step, StepContext } from '../Step';

export const gamePlaceTower: Step = {
  name: 'game_place_tower',

  render(ctx: StepContext) {
    const { p } = ctx;
    ctx.showPrompt(
      ctx.isMobile
        ? 'Tap an open spot inside the blue circle to build your tower.'
        : 'You can build inside the blue circle.\nClick when the tower turns green.',
      p(150),
    );
  },

  onTowerPlaced(ctx: StepContext) {
    ctx.advanceTo('game_watch_tower', 600);
  },
};
