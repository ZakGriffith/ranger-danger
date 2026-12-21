import type { Step, StepContext } from '../Step';

export const gameDone: Step = {
  name: 'game_done',

  render(ctx: StepContext) {
    ctx.showClickPrompt(
      'Training’s over, Ranger.\nSurvive the waves and defeat the Ancient Ram!',
      ctx.p(150),
      'complete',
    );
  },
};
