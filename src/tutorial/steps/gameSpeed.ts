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
        ? 'This slot cycles game speed: 1x → 2x → 3x.\nUse it when you want a faster wave.'
        : 'This slot cycles game speed: 1x → 2x → 3x.\nPress SPACE to try it now.',
      H - p(182),
      'game_level_upgrades',
    );

    highlightSlot(ctx, 'btnSpeed');
  },
};
