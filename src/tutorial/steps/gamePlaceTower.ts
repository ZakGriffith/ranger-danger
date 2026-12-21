import type { Step, StepContext } from '../Step';

export const gamePlaceTower: Step = {
  name: 'game_place_tower',

  render(ctx: StepContext) {
    const { W, H, p } = ctx;
    ctx.showPrompt(
      ctx.isMobile
        ? 'Tap an open spot inside the blue circle to build your tower.'
        : 'You can build inside the blue circle.\nClick when the tower turns green.',
      p(150),
    );
    // Light dim, no specific hole — player needs to see the grid
    ctx.overlay.fillStyle(0x000000, 0.2);
    ctx.overlay.fillRect(0, 0, W, H);
  },

  onTowerPlaced(ctx: StepContext) {
    ctx.advanceTo('game_watch_tower', 600);
  },
};
