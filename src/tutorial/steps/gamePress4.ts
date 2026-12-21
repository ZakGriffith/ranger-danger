import { highlightSlot } from '../highlight';
import type { Step, StepContext } from '../Step';

export const gamePress4: Step = {
  name: 'game_press_4',

  enter(ctx: StepContext) {
    ctx.pauseGame();
  },

  render(ctx: StepContext) {
    const { H, p } = ctx;
    ctx.showPrompt(
      ctx.isMobile
        ? 'Use walls to steer enemies toward your tower.\nTap Wall.'
        : 'Use walls to steer enemies toward your tower.\nPress 4 or click Wall.',
      H - p(166),
    );
    highlightSlot(ctx, 'btnWall');
  },

  onBuildMode(ctx: StepContext, _active: boolean, kind: string) {
    if (kind === 'wall') {
      ctx.resumeGame();
      ctx.advanceTo('game_place_walls');
    }
  },
};
