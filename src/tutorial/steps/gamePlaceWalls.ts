import type { Step, StepContext } from '../Step';

export class GamePlaceWallsStep implements Step {
  readonly name = 'game_place_walls' as const;

  private wallsPlaced = 0;

  enter() {
    this.wallsPlaced = 0;
  }

  render(ctx: StepContext) {
    const { W, H, p } = ctx;
    const controlsHint = ctx.isMobile
      ? 'Tap open tiles to build.'
      : 'Drag across open tiles and release to build.';
    ctx.showPrompt(
      `Build three walls to guide enemies past your tower. (${this.wallsPlaced}/3)\nLeave a path open. ${controlsHint}`,
      p(150),
    );
    ctx.overlay.fillStyle(0x000000, 0.15);
    ctx.overlay.fillRect(0, 0, W, H);
  }

  onWallPlaced(ctx: StepContext) {
    this.wallsPlaced++;
    if (this.wallsPlaced >= 3) {
      ctx.advanceTo('game_sell_walls');
    } else {
      ctx.showStep();
    }
  }
}
