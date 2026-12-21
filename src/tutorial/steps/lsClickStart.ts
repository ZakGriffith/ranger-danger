import type { Step, StepContext } from '../Step';
import type { LevelSelectScene } from '../../scenes/LevelSelectScene';

/** Highlight the START button on the difficulty panel. */
export const lsClickStart: Step = {
  name: 'ls_click_start',

  render(ctx: StepContext) {
    const { p } = ctx;
    const verb = ctx.isMobile ? 'Tap' : 'Click';
    ctx.showPrompt(`${verb} Start when you’re ready.`, p(80));
    // Read the live position from LevelSelectScene so the highlight
    // tracks any layout change (e.g. adding a difficulty) without us
    // having to mirror the math here.
    const ls = ctx.scene.scene.get('LevelSelect') as LevelSelectScene | null;
    if (!ls?.startBtnG) return;
    const bounds = ls.startBtnG.getBounds();
    ctx.drawDimWithCutout(bounds.x, bounds.y, bounds.width, bounds.height);
    ctx.drawArrow(bounds.centerX, bounds.top - p(22), 'down');
  },

  onGameReady(ctx: StepContext) {
    // Game loaded — suppress normal spawning, advance to game_move.
    const gameScene = ctx.gameScene;
    if (gameScene?.waveState) {
      gameScene.waveState.suspendInitialBuildPhase();
    }
    ctx.advanceTo('game_move');
  },
};
