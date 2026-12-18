import { getEvents } from '../../core/events';
import { tutorialUI } from '../highlight';
import type { Step, StepContext } from '../Step';

export class GameLevelUpgradesStep implements Step {
  readonly name = 'game_level_upgrades';
  private opened = false;

  enter(ctx: StepContext) {
    getEvents(ctx.scene.game.events).emit('tutorial-upgrades-unlocked');
  }

  render(ctx: StepContext) {
    if (this.opened) return;
    const button = tutorialUI(ctx).tutorialHud.upgrades;
    ctx.drawDimWithRect(button.x, button.y, button.width, button.height);
    ctx.drawArrow(button.centerX, button.bottom + ctx.p(22), 'up');
    ctx.showPrompt(
      'Open Level Upgrades to see your Ranger bonuses.\nSpend coins here for this run only.\nClose the panel to continue. No purchase needed.',
      ctx.p(157),
    );
  }

  update(ctx: StepContext) {
    const open = tutorialUI(ctx).levelUpgradesOpen;
    if (open && !this.opened) {
      this.opened = true;
      ctx.showStep();
    } else if (this.opened && !open) {
      ctx.advanceTo('game_done');
    }
  }
}
