import type { Step, StepContext } from '../Step';
import type { LevelSelectScene } from '../../scenes/LevelSelectScene';

export const lsClickEasy: Step = {
  name: 'ls_click_easy',

  render(ctx: StepContext) {
    const { H, p } = ctx;
    if (ctx.isMobile) {
      ctx.showPrompt('Tap Easy for training.', H - p(20), 1);
    } else {
      ctx.showPrompt('Choose Easy for training.', p(80));
    }
    const ls = ctx.scene.scene.get('LevelSelect') as LevelSelectScene | null;
    const easyBtn = ls?.diffButtons.find(b => b.diff === 'easy');
    if (!easyBtn) return;
    const bounds = easyBtn.bg.getBounds();
    ctx.drawArrow(bounds.left - ctx.p(4), bounds.centerY, 'right');
  },

  onDiffClicked(ctx: StepContext, diff: string) {
    if (diff === 'easy') ctx.advanceTo('ls_click_start');
  },
};
