import { campaignMapPoint } from '../../assets/art/campaignMap';
import { LEVELS } from '../../levels';
import type { Step, StepContext } from '../Step';

/**
 * Level-select welcome — point at the Meadow node. Coords are computed in
 * LevelSelectScene's coord system (sf = nativeW/960), not the tutorial's
 * uiScale-based one.
 */
export const lsClickMeadow: Step = {
  name: 'ls_click_meadow',

  render(ctx: StepContext) {
    const verb = ctx.isMobile ? 'Tap' : 'Click';
    ctx.showPrompt(`Welcome, Ranger!\n${verb} the Meadow level to start your training.`, ctx.p(88));
    const { x, y } = campaignMapPoint(LEVELS[0].id);
    ctx.drawArrow(ctx.lsP(x), ctx.lsP(y - 34), 'down');
  },

  onLevelClicked(ctx: StepContext) {
    ctx.advanceTo('ls_click_easy');
  },
};
