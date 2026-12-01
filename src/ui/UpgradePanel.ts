import Phaser from 'phaser';
import type { UIScene } from '../scenes/UIScene';
import type { GameScene } from '../scenes/GameScene';
import { UPGRADABLE_STATS, STAT_LABEL, type UpgradableStat } from '../state/PlayerUpgradeState';
import { menuTexture, menuTextStyle, menuLabelOffset, menuButtonTextKind, MENU_INSET, drawMenuPanelCanvas, drawMenuButtonCanvas, drawMenuCloseCanvas, drawMenuRuleCanvas, type MenuButtonState } from '../assets/art/menuChrome';

/**
 * Player-upgrade panel — drops down below the UPGRADES HUD button,
 * lists each upgradable stat with its current level, +bonus, cost,
 * and a BUY button. Click outside or the × to close (UIScene resumes
 * physics).
 */
export class UpgradePanel {
  private root: Phaser.GameObjects.Container;
  private detailTexts: Phaser.GameObjects.Text[] = [];
  private buyBgs: Phaser.GameObjects.Image[] = [];
  private buyTexts: Phaser.GameObjects.Text[] = [];
  private buyHover: boolean[] = [];
  private buyTex!: (state: MenuButtonState) => string;
  private buySize = { w: 0, h: 0 };
  private uiScene: UIScene;
  private gameScene: GameScene;
  private onClose: () => void;
  private destroyed = false;

  constructor(
    uiScene: UIScene,
    gameScene: GameScene,
    anchor: { x: number; y: number; w: number; h: number },
    onClose: () => void,
  ) {
    this.uiScene = uiScene;
    this.gameScene = gameScene;
    this.onClose = onClose;

    const p = (v: number) => uiScene.p(v);
    const fs = (v: number) => uiScene.fs(v);
    const W = uiScene.scale.width;
    const H = uiScene.scale.height;

    const panelW = p(280);
    const panelH = p(340);
    // Right-align panel with the upgrade button so it reads as a dropdown,
    // then clamp into the viewport with a small margin.
    let panelX = anchor.x + anchor.w - panelW;
    let panelY = anchor.y + anchor.h + p(6);
    const margin = p(8);
    if (panelX < margin) panelX = margin;
    if (panelX + panelW > W - margin) panelX = W - margin - panelW;
    if (panelY + panelH > H - margin) panelY = Math.max(margin, H - margin - panelH);
    const r = p(10);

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
    const title = uiScene.add.text(left, panelY + p(26), 'Player upgrades', menuTextStyle('title', fs(20), sf)).setOrigin(0, 0.5);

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
      backdrop, shadow, panelBg, panelHit, title, closeImg, closeHit, rule(panelY + p(42), false),
    ];

    const rowY0 = panelY + p(50);
    const rowH = p(54);
    const btnW = p(70), btnH = p(28);
    this.buySize = { w: btnW, h: btnH };
    const btnBw = Math.round(btnW / sf), btnBh = Math.round(btnH / sf);
    this.buyTex = (state) => menuTexture(uiScene, `menu_btn_${state}_${btnBw}x${btnBh}_${sf}`, () => drawMenuButtonCanvas(btnBw, btnBh, sf, state));

    UPGRADABLE_STATS.forEach((stat, i) => {
      const rowY = rowY0 + i * rowH;
      const label = uiScene.add.text(left, rowY + p(12), STAT_LABEL[stat], menuTextStyle('label', fs(12), sf)).setOrigin(0, 0.5);
      const detail = uiScene.add.text(left, rowY + p(30), '', menuTextStyle('muted', fs(10), sf)).setOrigin(0, 0.5);
      this.detailTexts.push(detail);

      const btnCx = right - btnW / 2;
      const btnCy = rowY + (rowH - p(6)) / 2;
      const btnBg = uiScene.add.image(btnCx, btnCy, this.buyTex('disabled')).setDisplaySize(btnW, btnH);
      const btnText = uiScene.add.text(btnCx, btnCy + p(0.5), 'BUY', menuTextStyle('onButton', fs(12), sf)).setOrigin(0.5);
      const btnHit = uiScene.add.rectangle(btnCx, btnCy, btnW, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      btnHit.on('pointerdown', () => this.tryBuy(stat));
      btnHit.on('pointerover', () => { this.buyHover[i] = true; this.refresh(); });
      btnHit.on('pointerout', () => { this.buyHover[i] = false; this.refresh(); });
      this.buyBgs.push(btnBg);
      this.buyTexts.push(btnText);
      this.buyHover.push(false);

      children.push(label, detail, btnBg, btnText, btnHit, rule(rowY + rowH - p(5), true));
    });

    this.root = uiScene.add.container(0, 0, children).setDepth(2000);
    this.refresh();
  }

  private tryBuy(stat: UpgradableStat) {
    const player = this.gameScene.player;
    const upg = this.gameScene.playerUpgrades;
    const cost = upg.cost(stat);
    if (!player || player.money < cost) return;
    player.money -= cost;
    upg.buy(stat);
    if (stat === 'maxHp') {
      player.maxHp = Math.max(1, Math.round(this.gameScene.playerBaseMaxHp * upg.multiplier('maxHp')));
      player.hp = player.maxHp;
    }
    this.gameScene.hud?.pushHud?.();
    this.refresh();
  }

  private refresh() {
    if (this.destroyed) return;
    const player = this.gameScene.player;
    const upg = this.gameScene.playerUpgrades;
    const p = (v: number) => this.uiScene.p(v);

    UPGRADABLE_STATS.forEach((stat, i) => {
      const lvl = upg.counts[stat];
      const bonus = Math.round((upg.multiplier(stat) - 1) * 100);
      const cost = upg.cost(stat);
      const affordable = !!player && player.money >= cost;
      this.detailTexts[i].setText(`Lv ${lvl}   +${bonus}%   ${cost} coins`);

      const state: MenuButtonState = !affordable ? 'disabled' : this.buyHover[i] ? 'primaryHover' : 'primary';
      this.buyBgs[i].setTexture(this.buyTex(state)).setDisplaySize(this.buySize.w, this.buySize.h);
      this.buyTexts[i].setStyle(menuTextStyle(menuButtonTextKind(state), this.uiScene.fs(12), this.uiScene.uiScale));
      this.buyTexts[i].setX(this.buyBgs[i].x + p(menuLabelOffset(state, this.buySize.w / this.uiScene.uiScale)));
    });
  }

  close() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.root.destroy();
    this.onClose();
  }
}
