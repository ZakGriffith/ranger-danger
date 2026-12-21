import { CFG } from '../../config';
import { tutorialUI } from '../highlight';
import type { Step, StepContext } from '../Step';

export class GameSellWallsStep implements Step {
  readonly name = 'game_sell_walls' as const;
  private marked = 0;

  render(ctx: StepContext) {
    this.marked = ctx.gameScene.sellTimers.size;
    const ui = tutorialUI(ctx);
    const verb = ctx.isMobile ? 'Tap' : 'Click';
    const finish = ctx.isMobile ? 'Tap Wall' : 'Press Esc or click Wall';
    const status = this.marked === 1 ? 'One wall is marked for sale.' : `${this.marked} walls are marked for sale.`;
    const prompt = this.marked
      ? `${status}\n${verb} a marked wall to cancel its sale.\n${finish} to resume play.`
      : `${finish} to keep all three walls.\n${verb} a wall to mark it for sale.\nYou get ${CFG.wall.sellPrice} gold back per wall sold.`;
    ctx.showPrompt(prompt, ctx.p(150));
    ui.buildHintText.setText(ctx.isMobile
      ? 'The sale countdown starts when you resume.'
      : 'Shift-drag to mark several walls • The sale countdown starts when you resume');
    const button = ui.btnWall.getBounds();
    const pad = ctx.p(4);
    ctx.overlay.lineStyle(ctx.p(2), 0x4ad96a, 0.9);
    ctx.overlay.strokeRoundedRect(button.x - pad, button.y - pad, button.width + 2 * pad, button.height + 2 * pad, pad);
  }

  update(ctx: StepContext) {
    if (ctx.gameScene.sellTimers.size !== this.marked) ctx.showStep();
  }

  onBuildMode(ctx: StepContext, active: boolean) {
    if (!active) ctx.advanceTo('game_remove_structures');
  }
}
