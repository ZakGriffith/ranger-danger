import { pointAtSlot, tutorialUI } from '../highlight';
import type { Step } from '../Step';

export const gameFinishWalls: Step = {
  name: 'game_finish_walls',

  render(ctx) {
    const finish = ctx.isMobile ? 'Tap Wall' : 'Press Esc or click Wall';
    ctx.showPrompt(`${finish} to resume play.`, ctx.p(150));
    tutorialUI(ctx).buildHintText.setVisible(false);
    pointAtSlot(ctx, 'btnWall');
  },

  onBuildMode(ctx, active) {
    if (!active) ctx.advanceTo('game_sell_structures');
  },
};
