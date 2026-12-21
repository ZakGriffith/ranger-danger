import { highlightSlot } from '../highlight';
import type { Step, StepContext } from '../Step';

export const gamePress1: Step = {
  name: 'game_press_1',

  enter(ctx: StepContext) {
    ctx.pauseGame();
  },

  render(ctx: StepContext) {
    const { H, p } = ctx;
    ctx.showPrompt(
      ctx.isMobile
        ? 'Tap Arrow to build your first tower.'
        : 'Press 1 or click Arrow to build your first tower.',
      H - p(166),
    );
    highlightSlot(ctx, 'btnTower');
  },

  onBuildMode(ctx: StepContext, _active: boolean, kind: string) {
    if (kind === 'tower') {
      ctx.resumeGame();
      ctx.advanceTo('game_place_tower');
    }
  },
};
