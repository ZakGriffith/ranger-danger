import { highlightSlot } from '../highlight';
import type { Step, StepContext } from '../Step';

/**
 * "Time to build defenses — select the Arrow Tower." Highlights hotbar
 * slot 1. Pauses the world while the tooltip is up. Advances to
 * game_place_tower when build-mode flips to 'tower'.
 */
export const gamePress1: Step = {
  name: 'game_press_1',

  enter(ctx: StepContext) {
    ctx.pauseGame();
  },

  render(ctx: StepContext) {
    const { H, p } = ctx;
    ctx.showPrompt(
      ctx.isMobile
        ? 'Time to build defenses!\nTap the hotbar to select the Arrow Tower.'
        : 'Time to build defenses!\nPress 1 or click the hotbar to select the Arrow Tower.',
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
