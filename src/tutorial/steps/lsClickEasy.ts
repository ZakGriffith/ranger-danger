import type { Step, StepContext } from '../Step';
import type { LevelSelectScene } from '../../scenes/LevelSelectScene';

/**
 * Difficulty-panel step — highlight the Easy button. Reads the live
 * panel geometry off LevelSelectScene so this step automatically tracks
 * any future layout change (e.g. another difficulty being added).
 */
export const lsClickEasy: Step = {
  name: 'ls_click_easy',

  render(ctx: StepContext) {
    const { H, p, lsP } = ctx;
    if (ctx.isMobile) {
      ctx.showPrompt('Tap Easy difficulty to start.', H - p(20), 1);
    } else {
      ctx.showPrompt('Select Easy difficulty to start.', p(80));
    }
    const ls = ctx.scene.scene.get('LevelSelect') as LevelSelectScene | null;
    const easyBtn = ls?.diffButtons.find(b => b.diff === 'easy');
    if (!easyBtn) return;
    const bounds = easyBtn.bg.getBounds();
    ctx.drawDimWithCutout(bounds.x, bounds.y, bounds.width, bounds.height);
    ctx.drawArrow(bounds.left - lsP(22), bounds.centerY, 'right');
  },

  onDiffClicked(ctx: StepContext, diff: string) {
    if (diff === 'easy') ctx.advanceTo('ls_click_start');
  },
};
