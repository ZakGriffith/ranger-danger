import Phaser from 'phaser';
import { getRegistry } from '../core/registry';
import type { UIScene } from '../scenes/UIScene';
import type { GameScene } from '../scenes/GameScene';
import { MAX_UPGRADE_LEVEL, UPGRADABLE_STATS, UPGRADE_INFO } from '../state/PlayerUpgradeState';
import { menuTexture, menuTextStyle, menuButtonTextKind, MENU_INSET, drawMenuPanelCanvas, drawMenuButtonCanvas, drawMenuCloseCanvas, drawMenuRuleCanvas, drawMenuProgressCanvas, type MenuButtonState } from '../assets/art/menuChrome';

export class UpgradePanel {
  private root: Phaser.GameObjects.Container;
  private destroyed = false;

  constructor(
    uiScene: UIScene,
    gameScene: GameScene,
    anchor: { x: number; y: number; w: number; h: number },
    private onClose: () => void,
  ) {
    const p = (v: number) => uiScene.p(v);
    const fs = (v: number) => uiScene.fs(v);
    const W = uiScene.scale.width;
    const H = uiScene.scale.height;

    const training = getRegistry(uiScene.game).get('tutorialStep') === 'game_level_upgrades';
    const hintHeight = training ? p(18) : 0;
    const rowH = p(55);
    const panelW = p(304);
    const panelH = p(78) + hintHeight + rowH * UPGRADABLE_STATS.length;
    // Right-align panel with the upgrade button so it reads as a dropdown,
    // then clamp into the viewport with a small margin.
    let panelX = anchor.x + anchor.w - panelW;
    let panelY = anchor.y + anchor.h + p(6);
    const margin = p(8);
    if (panelX < margin) panelX = margin;
    if (panelX + panelW > W - margin) panelX = W - margin - panelW;
    if (panelY + panelH > H - margin) panelY = Math.max(margin, H - margin - panelH);

    const backdrop = uiScene.add.rectangle(0, 0, W, H, 0x000000, 0.45)
      .setOrigin(0, 0)
      .setInteractive();
    backdrop.on('pointerdown', () => this.close());

    const sf = uiScene.uiScale, inset = MENU_INSET;
    const bw = Math.round(panelW / sf), bh = Math.round(panelH / sf);
    const shadow = uiScene.add.graphics();
    shadow.fillStyle(0x000000, 0.45); shadow.fillRoundedRect(panelX + p(4), panelY + p(6), panelW, panelH, p(7));
    const panelBg = uiScene.add.image(panelX + panelW / 2, panelY + panelH / 2,
      menuTexture(uiScene, `menu_panel_neutral_${bw}x${bh}_${sf}`, () => drawMenuPanelCanvas(bw, bh, sf))).setDisplaySize(panelW, panelH);
    // Eat clicks anywhere on the panel body so empty space inside it
    // doesn't fall through to the backdrop's close handler.
    const panelHit = uiScene.add.rectangle(panelX, panelY, panelW, panelH, 0x000000, 0)
      .setOrigin(0, 0)
      .setInteractive();

    const left = panelX + p(inset.l), right = panelX + panelW - p(inset.r);
    const title = uiScene.add.text(left, panelY + p(26), 'Level Upgrades', menuTextStyle('title', fs(20), sf)).setOrigin(0, 0.5);

    const duration = uiScene.add.text(left, panelY + p(46), 'These Ranger bonuses reset after this run.',
      menuTextStyle('value', fs(11), sf)).setOrigin(0, 0.5);
    const closeCx = panelX + panelW - p(inset.r) - p(6), closeCy = panelY + p(26);
    const closeIdle = menuTexture(uiScene, `menu_close_idle_${sf}`, () => drawMenuCloseCanvas(sf, false));
    const closeHot = menuTexture(uiScene, `menu_close_hover_${sf}`, () => drawMenuCloseCanvas(sf, true));
    const closeImg = uiScene.add.image(closeCx, closeCy, closeIdle).setDisplaySize(p(24), p(24));
    const closeHit = uiScene.add.rectangle(closeCx, closeCy, p(36), p(28), 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    closeHit.on('pointerdown', () => this.close());
    closeHit.on('pointerover', () => closeImg.setTexture(closeHot).setDisplaySize(p(24), p(24)));
    closeHit.on('pointerout', () => closeImg.setTexture(closeIdle).setDisplaySize(p(24), p(24)));

    const ruleW = right - left, ruleBw = Math.round(ruleW / sf);
    const rule = (y: number, light: boolean) => uiScene.add.image(left + ruleW / 2, y,
      menuTexture(uiScene, `menu_rule_${light ? 'l' : 'h'}_${ruleBw}_${sf}`, () => drawMenuRuleCanvas(ruleBw, sf, light))).setDisplaySize(ruleW, p(4));
    const children: Phaser.GameObjects.GameObject[] = [
      backdrop, shadow, panelBg, panelHit, title, duration, closeImg, closeHit, rule(panelY + p(60) + hintHeight, false),
    ];

    if (training) {
      const verb = getRegistry(uiScene.game).get('isMobile') ? 'Tap' : 'Click';
      children.push(uiScene.add.text(left, panelY + p(64), `You can save your gold. ${verb} × to continue.`,
        menuTextStyle('label', fs(11), sf)).setOrigin(0, 0.5));
    }
    const rowY0 = panelY + p(68) + hintHeight;
    const btnW = p(78), btnH = p(30);
    const btnBw = Math.round(btnW / sf), btnBh = Math.round(btnH / sf);
    const buyTex = (state: MenuButtonState) => menuTexture(uiScene, `menu_btn_${state}_${btnBw}x${btnBh}_${sf}`, () => drawMenuButtonCanvas(btnBw, btnBh, sf, state));
    const pipTextures = [0, 1].map(fill => menuTexture(uiScene, `upgrade_pip_${fill}_${sf}`,
      () => drawMenuProgressCanvas(13, 6, sf, fill)));
    const upgrades = gameScene.playerUpgrades;
    const refreshRows: Array<() => void> = [];

    UPGRADABLE_STATS.forEach((stat, i) => {
      const rowY = rowY0 + i * rowH;
      const { label, percent } = UPGRADE_INFO[stat];
      const name = uiScene.add.text(left, rowY + p(12), label, menuTextStyle('label', fs(13), sf)).setOrigin(0, 0.5);
      const detail = uiScene.add.text(left, rowY + p(33), '', menuTextStyle('value', fs(11), sf)).setOrigin(0, 0.5);
      const pips = Array.from({ length: MAX_UPGRADE_LEVEL }, (_, j) =>
        uiScene.add.image(right - btnW - p(22 + (MAX_UPGRADE_LEVEL - 1 - j) * 16), rowY + p(12), pipTextures[0])
          .setDisplaySize(p(13), p(6)));

      const btnCx = right - btnW / 2;
      const btnCy = rowY + p(22);
      const btnBg = uiScene.add.image(btnCx, btnCy, buyTex('disabled'));
      const btnText = uiScene.add.text(btnCx, btnCy, '', menuTextStyle('onButton', fs(12), sf)).setOrigin(0.5);
      const btnHit = uiScene.add.rectangle(btnCx, btnCy, btnW, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });

      let hover = false;
      const refresh = () => {
        const level = upgrades.level(stat);
        const bonus = upgrades.bonusPercent(stat);
        const cost = upgrades.cost(stat);
        const affordable = cost !== undefined && gameScene.player.money >= cost;
        pips.forEach((pip, index) => pip.setTexture(pipTextures[index < level ? 1 : 0]));
        detail.setText(cost === undefined ? `+${bonus}% bonus` : `Now +${bonus}%     Next +${bonus + percent}%`);
        const state: MenuButtonState = cost === undefined ? 'selected'
          : !affordable ? 'disabled' : hover ? 'primaryHover' : 'primary';
        btnBg.setTexture(buyTex(state)).setDisplaySize(btnW, btnH);
        btnText.setText(cost === undefined ? 'MAX' : `${cost} gold`)
          .setStyle(menuTextStyle(menuButtonTextKind(state), fs(12), sf));
        if (!affordable) btnHit.disableInteractive();
      };
      refreshRows.push(refresh);
      btnHit.on('pointerdown', () => {
        if (!upgrades.tryBuy(stat, gameScene.player)) return;
        gameScene.hud.pushHud();
        for (const update of refreshRows) update();
      });
      btnHit.on('pointerover', () => { hover = true; refresh(); });
      btnHit.on('pointerout', () => { hover = false; refresh(); });
      children.push(name, detail, ...pips, btnBg, btnText, btnHit);
      if (i < UPGRADABLE_STATS.length - 1) children.push(rule(rowY + rowH - p(5), true));
      refresh();
    });

    this.root = uiScene.add.container(0, 0, children).setDepth(2000);
  }

  close() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.root.destroy();
    this.onClose();
  }
}
