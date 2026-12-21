import { highlightSlot } from '../highlight';
import type { Step, StepContext } from '../Step';
import { getEvents } from '../../core/events';

export const gameSpeed: Step = {
  name: 'game_speed',

  enter(ctx: StepContext) {
    getEvents(ctx.scene.game.events).emit('tutorial-speed-unlocked');
  },

  render(ctx: StepContext) {
    const { H, p } = ctx;

    ctx.showClickPrompt(
      ctx.isMobile
        ? 'Want a faster wave?\nUse Speed to switch between 1×, 2× and 3×.'
        : 'Want a faster wave?\nPress Space to switch between 1×, 2× and 3×.',
      H - p(182),
      'game_level_upgrades',
    );

    highlightSlot(ctx, 'btnSpeed');
  },
};
