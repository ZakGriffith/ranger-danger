import type { Step, StepContext } from '../Step';
import type { LevelSelectScene } from '../../scenes/LevelSelectScene';

export const lsClickStart: Step = {
  name: 'ls_click_start',

  render(ctx: StepContext) {
    const { p } = ctx;
    const verb = ctx.isMobile ? 'Tap' : 'Click';
    ctx.showPrompt(`${verb} Start when you’re ready.`, p(80));
    const ls = ctx.scene.scene.get('LevelSelect') as LevelSelectScene | null;
    if (!ls?.startBtnG) return;
    const bounds = ls.startBtnG.getBounds();
    ctx.drawArrow(bounds.left - ctx.p(4), bounds.centerY, 'right');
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
