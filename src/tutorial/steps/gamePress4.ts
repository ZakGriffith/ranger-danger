import { highlightSlot } from '../highlight';
import type { Step, StepContext } from '../Step';

/**
 * "Walls block enemy paths — select Wall." Highlights hotbar slot 4.
 * Pauses the world. Advances to game_place_walls when build-mode flips
 * to 'wall'.
 */
export const gamePress4: Step = {
  name: 'game_press_4',

  enter(ctx: StepContext) {
    ctx.pauseGame();
  },

  render(ctx: StepContext) {
    const { H, p } = ctx;
    ctx.showPrompt(
      ctx.isMobile
        ? 'Walls block enemy paths!\nTap the hotbar to select Wall.'
        : 'Walls block enemy paths!\nPress 4 or click the hotbar to select Wall.',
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
