import { tutorialUI } from '../highlight';
import type { Step, StepContext } from '../Step';

export const gameHud: Step = {
  name: 'game_hud',

  enter(ctx: StepContext) {
    ctx.pauseGame();
  },

  render(ctx: StepContext) {
    const { W, H, p, fs } = ctx;
    const { health, wave, gold } = tutorialUI(ctx).tutorialHud;
    const labelY = Math.max(health.bottom, wave.bottom, gold.bottom) + p(48);
    for (const [bounds, title, color] of [
      [health, 'HEALTH', '#ffaaa0'],
      [wave, 'WAVE PROGRESS', '#a3ddff'],
      [gold, 'GOLD', '#ffdf81'],
    ] as const) {
      ctx.drawArrow(bounds.centerX, bounds.bottom + p(4), 'up');
      const label = ctx.scene.add.text(bounds.centerX, labelY, title, {
        fontFamily: 'monospace', fontSize: fs(12), fontStyle: 'bold', color,
        stroke: '#241b13', strokeThickness: p(3),
      }).setOrigin(0.5).setDepth(102);
      ctx.trackObject(label);
    }

    const verb = ctx.isMobile ? 'Tap' : 'Click';
    const hint = ctx.scene.add.text(W / 2, H - p(140), `${verb} anywhere to continue.`, {
      fontFamily: 'system-ui, sans-serif', fontSize: fs(13), fontStyle: 'bold',
      color: '#f6e7bf', stroke: '#241b13', strokeThickness: p(3),
    }).setOrigin(0.5).setDepth(102);
    ctx.trackObject(hint);

    // Click-anywhere-to-advance zone
    const zone = ctx.scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0)
      .setInteractive({ useHandCursor: true }).setDepth(100);
    zone.on('pointerdown', () => {
      ctx.resumeGame();
      ctx.advanceTo('game_stand_still');
    });
    ctx.trackObject(zone);
  },
};
