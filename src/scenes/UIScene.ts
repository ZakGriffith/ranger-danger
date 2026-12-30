import Phaser from 'phaser';
import { getRegistry } from '../core/registry';
import { getEvents } from '../core/events';
import { CFG } from '../config';
import { FRONTIER } from '../state/frontier';
import { TOWERS, type TowerKind } from '../state/towers';
import { DEEPWOOD_RUINS_ID, FORKS_ID, DIFFICULTY_LABELS, LEVELS, isWaveOnlyLevel } from '../levels';
import { SFX } from '../audio/sfx';
import { VirtualJoystick } from '../ui/VirtualJoystick';
import { drawRewardTally, tallyHeight } from '../ui/RewardTally';
import { PackIndicator } from '../ui/PackIndicator';
import { TowerUnlockBanner } from '../ui/TowerUnlockBanner';
import { BANNER_W } from '../assets/art/towerBanner';
import { UpgradePanel } from '../ui/UpgradePanel';
import { CharacterXpTooltip } from '../ui/CharacterXpTooltip';
import { loadEndlessBest, saveEndlessBest, RunStatsSnapshot } from '../state/RunStats';
import type { Boss } from '../entities/Boss';
import type { Tower } from '../entities/Tower';
import type { GameScene } from './GameScene';
import type { GameEndState } from '../core/registry';
import type { Biome, Difficulty } from '../levels';
import type { BossHpPayload, BossSpawnPayload, HudState, LevelUpPayload } from '../core/events';
import { centerGoldPrice, goldCoinTexture } from '../ui/goldPrice';
import { EQUIPMENT, EQUIPMENT_INT, HUD_FONT, drawEquipmentPaneCanvas, drawEquipmentKeyCanvas, drawWaveMarkerCanvas, drawHotbarIconCanvas, type HotbarIcon } from '../assets/art/equipmentChrome';
import { menuTexture, menuTextStyle, menuButtonTextKind, journalPanel, JOURNAL_MARGIN, drawMenuButtonCanvas, drawMenuRuleCanvas, type MenuMood, type MenuTextKind, type MenuButtonState } from '../assets/art/menuChrome';

const COUNTDOWN_TINT: Record<string, string> = { '#7cc4ff': EQUIPMENT.cream, '#ffd84a': EQUIPMENT.gold, '#ff6a6a': '#ff9a8a', '#7cf29a': '#9fe3ad' };

type SelectableContainer = Phaser.GameObjects.Container & {
  setSelected?: (selected: boolean) => void;
};

type UISceneInitData = {
  levelId?: number;
  difficulty?: Difficulty;
};

type TwoBossProgressNode =
  | { kind: 'wave'; waveIndex: number }
  | { kind: 'boss'; phase: 'mid' | 'final' };

export class UIScene extends Phaser.Scene {
  hpBarGfx!: Phaser.GameObjects.Graphics;
  private xpBarGfx!: Phaser.GameObjects.Graphics;
  private towerUnlock!: TowerUnlockBanner;
  private packIndicator!: PackIndicator;
  private introToasts!: Phaser.GameObjects.Container;
  private xpTooltip!: CharacterXpTooltip;
  private hpBarX = 0; private hpBarY = 0; private hpBarW = 0; private hpBarH = 0;
  nameText!: Phaser.GameObjects.Text;
  private healthValueText!: Phaser.GameObjects.Text;
  private rankText!: Phaser.GameObjects.Text;
  moneyText!: Phaser.GameObjects.Text;
  btnTower!: SelectableContainer;
  btnCannon!: SelectableContainer;
  btnLaser!: SelectableContainer;
  btnLightning!: SelectableContainer;
  btnWall!: SelectableContainer;
  btnSpeed!: Phaser.GameObjects.Container;
  speedLabel!: Phaser.GameObjects.Text;
  speedIdx = 0;
  endPanel?: Phaser.GameObjects.Container;
  pauseMenu?: Phaser.GameObjects.Container;
  menuButton?: Phaser.GameObjects.Container;
  bossBarGfx?: Phaser.GameObjects.Graphics;
  private bossBarX = 0; private bossBarY = 0; private bossBarW = 0; private bossBarH = 0;
  private bossBarMaxHp = 1;
  bossLabel?: Phaser.GameObjects.Text;
  waveBarGfx!: Phaser.GameObjects.Graphics;
  private waveBarX = 0; private waveBarY = 0; private waveBarW = 0; private waveBarH = 0;
  waveLabel!: Phaser.GameObjects.Text;
  progressNodes: Phaser.GameObjects.Image[] = [];
  progressLabels: Phaser.GameObjects.Text[] = [];
  /** One Graphics overlay per node — draws a tiny skull (eyes + mouth)
   *  for boss nodes. Avoids the unreliable centering of the ☠ unicode
   *  glyph in the browser's monospace fallback font. Hidden on non-boss
   *  nodes; the underlying Text label handles those. */
  progressIcons: Phaser.GameObjects.Graphics[] = [];
  progressLines: Phaser.GameObjects.Rectangle[] = [];
  progressContainer!: Phaser.GameObjects.Container;
  countdownText!: Phaser.GameObjects.Text;
  buildErrorText!: Phaser.GameObjects.Text;
  buildHintText!: Phaser.GameObjects.Text;

  /** Off-screen markers — drawn here so they sit above the HUD elements
   *  rather than under them (would happen if drawn in GameScene since
   *  scenes layer in registration order). */
  private towerIndicators = new Map<Tower, { bg: Phaser.GameObjects.Sprite; ptr: Phaser.GameObjects.Sprite }>();
  private bossIndicators = new Map<Boss, { bg: Phaser.GameObjects.Sprite; ptr: Phaser.GameObjects.Sprite }>();
  private upgradePanel: UpgradePanel | null = null;
  tutorialHud!: Record<'health' | 'gold' | 'upgrades' | 'wave', Phaser.Geom.Rectangle>;
  get levelUpgradesOpen() { return this.upgradePanel !== null; }
  private upgradeBtnAnchor: { x: number; y: number; w: number; h: number } | null = null;
  private upgradesLocked = false;
  private upgradesLockOverlay: Phaser.GameObjects.Graphics | null = null;

  /** Speed-cycle lock state — true while the tutorial is running. Locks the
   *  speed hotbar slot, the SPACE keybind, and the new `5` keybind. */
  private speedLocked = false;
  private speedLockOverlay: Phaser.GameObjects.Graphics | null = null;
  private readonly onXpGained = () => this.updateCharacterProgress();
  private readonly onHud = (s: HudState) => this.updateHud(s);
  private readonly onGameEnd = (s: GameEndState) => this.showEnd(s);
  private readonly onBossSpawn = (s: BossSpawnPayload) => this.showBossBar(s);
  private readonly onBossHp = (s: BossHpPayload) => this.updateBossBar(s);
  private readonly onBossDied = () => this.hideBossBar();
  private readonly onTutorialSpeedUnlocked = () => {
    this.speedLocked = false;
    if (this.speedLockOverlay) {
      this.speedLockOverlay.destroy();
      this.speedLockOverlay = null;
    }
  };
  private readonly onTutorialFinished = () => {
    this.upgradePanel?.close();
    this.onTutorialSpeedUnlocked();
    this.onTutorialUpgradesUnlocked();
  };
  private readonly onTutorialUpgradesUnlocked = () => {
    this.upgradesLocked = false;
    if (this.upgradesLockOverlay) {
      this.upgradesLockOverlay.destroy();
      this.upgradesLockOverlay = null;
    }
  };
  private readonly onLevelUp = (p: LevelUpPayload) => {
    // Suppress the toast when the run is already wrapping up — the
    // end-of-run summary will surface this level-up via its own
    // dedicated row, so a duplicate mid-screen toast on the same beat
    // feels noisy.
    const game = this.scene.get('Game') as GameScene;
    if (game?.endState?.gameOver) return;
    this.showIntroToast(
      `LEVEL UP!  LVL ${p.oldLevel} → ${p.newLevel}`,
      0x8a78ff, // progression purple
      this.p(150),
      3500,
    );
    SFX.play('levelUp');
  };
  private readonly onBuildError = (msg: string) => {
    if (msg) {
      this.buildErrorText.setText(msg).setVisible(true);
    } else {
      this.buildErrorText.setVisible(false);
    }
  };
  private readonly onBuildMode = (active: boolean, kind?: string, towerKind?: string) => {
    const hint = this.isMobile
      ? 'Tap the selected button again to stop building'
      : kind === 'wall'
        ? getRegistry(this.game).get('tutorialActive')
          ? 'Leave a path for enemies'
          : 'Drag to build • Click a wall to sell or cancel its sale • Shift-drag to sell several • Esc to resume'
        : 'Right-click or press B or Esc to stop building';
    this.buildHintText.setY(this.btnWall.getBounds().top - this.p(16)).setText(hint).setVisible(active);
    if (!active) this.buildErrorText.setVisible(false);
    this.btnTower.setSelected?.(active && kind === 'tower' && towerKind === 'arrow');
    this.btnCannon.setSelected?.(active && kind === 'tower' && towerKind === 'cannon');
    this.btnLaser.setSelected?.(active && kind === 'tower' && towerKind === 'laser');
    this.btnLightning.setSelected?.(active && kind === 'tower' && towerKind === 'lightning');
    this.btnWall.setSelected?.(active && kind === 'wall');
  };

  levelId = 1;
  difficulty: Difficulty = 'easy';
  biome: Biome = 'grasslands';
  private waveOnly = false;
  private levelWaveCount = CFG.spawn.waveCount;

  /** Scale factor for native resolution rendering */
  private sf = 1;
  /** Scale a base-resolution value to native */
  p(v: number) { return v * this.sf; }
  get uiScale() { return this.sf; }
  /** Convert a 1-indexed cumulative wave number into the display number
   *  shown to the player. In endless mode, every 4th wave is a boss
   *  event that doesn't get a number — so the visible sequence reads
   *  1, 2, 3, [boss], 4, 5, 6, [boss], 7, 8, 9, ... For non-endless
   *  difficulties this is a no-op (the number is shown as-is). */
  private displayWaveNum(cumulativeWave: number): number {
    if (this.difficulty !== 'endless') return cumulativeWave;
    return cumulativeWave - Math.floor(cumulativeWave / 4);
  }

  private twoBossProgressNodes(): TwoBossProgressNode[] | null {
    if (this.biome === 'castle') {
      return [
        { kind: 'wave', waveIndex: 0 },
        { kind: 'wave', waveIndex: 1 },
        { kind: 'boss', phase: 'mid' },
        { kind: 'wave', waveIndex: 2 },
        { kind: 'wave', waveIndex: 3 },
        { kind: 'boss', phase: 'final' },
      ];
    }
    if (this.biome === 'desert') {
      return [
        { kind: 'wave', waveIndex: 0 },
        { kind: 'wave', waveIndex: 1 },
        { kind: 'wave', waveIndex: 2 },
        { kind: 'boss', phase: 'mid' },
        { kind: 'wave', waveIndex: 3 },
        { kind: 'wave', waveIndex: 4 },
        { kind: 'wave', waveIndex: 5 },
        { kind: 'boss', phase: 'final' },
      ];
    }
    return null;
  }
  /** Draw a small skull-and-jaw icon into the given Graphics object,
   *  centered on its local origin. Used as the boss marker in the
   *  progress strip — Graphics-drawn so it always centers cleanly,
   *  unlike the ☠ unicode glyph which depends on the browser's
   *  monospace font fallback. */
  private drawSkullIcon(g: Phaser.GameObjects.Graphics, color: number) {
    g.clear();
    const p = this.p.bind(this);
    const dark = 0x141414;
    // Cranium — round skull top
    g.fillStyle(color, 1);
    g.fillCircle(0, -p(0.5), p(3.5));
    // Jaw — narrower rectangle below the cranium
    g.fillRect(-p(2.4), p(1.5), p(4.8), p(2));
    // Eye sockets — two dark circles cut into the cranium
    g.fillStyle(dark, 1);
    g.fillCircle(-p(1.4), -p(0.6), p(1));
    g.fillCircle(+p(1.4), -p(0.6), p(1));
    // Tiny nose hole
    g.fillRect(-p(0.4), p(0.5), p(0.8), p(0.8));
    // Tooth grid: dark mouth bar with three light vertical teeth on top
    g.fillRect(-p(1.9), p(1.7), p(3.8), p(1.5));
    g.fillStyle(color, 1);
    g.fillRect(-p(1.4), p(1.7), p(0.3), p(1.5));
    g.fillRect(-p(0.15), p(1.7), p(0.3), p(1.5));
    g.fillRect(+p(1.1), p(1.7), p(0.3), p(1.5));
  }
  /** Build a font-size string at scaled resolution */
  fs(px: number) { return `${Math.round(px * this.sf)}px`; }
  /** Texture keys generated since this create(); each is built once per scene life and replaced on restart. */
  private generated = new Set<string>();
  private canvasTexture(key: string, make: () => HTMLCanvasElement): string {
    if (this.generated.has(key)) return key;
    if (this.textures.exists(key)) this.textures.remove(key);
    this.textures.addCanvas(key, make())!.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.generated.add(key);
    return key;
  }
  private hudText(size: number, color: string, extra: Partial<Phaser.Types.GameObjects.Text.TextStyle> = {}): Phaser.Types.GameObjects.Text.TextStyle {
    return { fontFamily: HUD_FONT, fontSize: this.fs(size), fontStyle: 'bold', color, stroke: EQUIPMENT.halo, strokeThickness: this.p(1.8), ...extra };
  }
  private equipmentBar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, pct: number, fill: number) {
    g.clear();
    const r = Math.min(this.p(3), h / 2);
    const fw = w * Phaser.Math.Clamp(pct, 0, 1);
    g.fillStyle(0x1f281b); g.fillRoundedRect(x, y, w, h, r);
    if (fw > 0) {
      const radius = Math.min(r, fw / 2);
      g.fillStyle(fill); g.fillRoundedRect(x, y, fw, h, radius);
      g.fillStyle(0xe5e9bd, 0.18); g.fillRoundedRect(x, y, fw, h * 0.35, radius);
      g.fillStyle(0x162011, 0.2); g.fillRect(x + radius, y + h - this.p(2), Math.max(0, fw - radius * 2), this.p(2));
    }
    g.lineStyle(this.p(1.2), 0x202218); g.strokeRoundedRect(x, y, w, h, r);
    g.lineStyle(this.p(0.6), 0xa08a5b, 0.85); g.strokeRoundedRect(x - this.p(0.7), y - this.p(0.7), w + this.p(1.4), h + this.p(1.4), r);
  }

  private equipmentBox(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, accent: number) {
    g.fillStyle(EQUIPMENT_INT.panel, 0.96); g.fillRoundedRect(x, y, w, h, this.p(3));
    g.lineStyle(this.p(2), EQUIPMENT_INT.frame); g.strokeRoundedRect(x, y, w, h, this.p(3));
    g.lineStyle(this.p(0.7), accent, 0.75); g.strokeRoundedRect(x + this.p(2), y + this.p(2), w - this.p(4), h - this.p(4), this.p(2));
  }
  /** Design-space width (canvas divided by uiScale) — how many base units of
   *  horizontal room the UI has. Elements sized in base units must fit inside
   *  this number or they overflow the canvas. */
  private dw() { return this.scale.width / this.sf; }
  /** Design-space height. */
  private dh() { return this.scale.height / this.sf; }
  /** Mobile flag (from registry). */
  private isMobile = false;
  /** Virtual joystick (mobile only). */
  private joystick: VirtualJoystick | null = null;

  constructor() { super({ key: 'UI', active: false }); }

  init(data: UISceneInitData) {
    this.levelId = data?.levelId ?? 1;
    this.difficulty = data?.difficulty ?? 'easy';
    const levelDef = LEVELS.find(l => l.id === this.levelId);
    this.biome = levelDef?.biome ?? 'grasslands';
    this.waveOnly = this.difficulty !== 'endless' && isWaveOnlyLevel(this.levelId);
    this.levelWaveCount = levelDef?.waveCount ?? CFG.spawn.waveCount;
    this.endPanel = undefined;
    this.pauseMenu = undefined;
    this.menuButton = undefined;
    this.bossBarGfx = undefined;
    this.bossLabel = undefined;
    this.towerIndicators = new Map();
    this.bossIndicators = new Map();
    // Restore speedIdx if a prior incarnation persisted it (e.g. across a
    // viewport-driven scene restart on rotation). Default to 0 for fresh runs.
    this.speedIdx = (getRegistry(this.game).get('uiSpeedIdx') as number) ?? 0;
  }

  create() {
    this.sf = getRegistry(this.game).get('sf') || 1;
    this.isMobile = !!getRegistry(this.game).get('isMobile');
    const W = this.scale.width;
    const H = this.scale.height;
    const T = this.p(20); // top padding

    const healthX = this.p(this.isMobile ? 12 : 28);
    const healthW = this.isMobile ? 135 : 160;
    const healthPane = this.add.image(healthX + this.p(healthW / 2), T + this.p(22),
      this.canvasTexture(`hud_health_${healthW}`, () => drawEquipmentPaneCanvas(healthW + 20, 62, this.sf, EQUIPMENT.panel)))
      .setDisplaySize(this.p(healthW + 24), this.p(66));
    this.nameText = this.add.text(healthX, T, '', this.hudText(13, EQUIPMENT.cream));
    this.rankText = this.add.text(healthX + this.p(healthW), T + this.p(7), '', this.hudText(7, EQUIPMENT.muted, { fontFamily: 'system-ui, sans-serif', fontStyle: 'normal' })).setOrigin(1, 0.5);
    this.hpBarX = healthX;
    this.hpBarY = T + this.p(23);
    this.hpBarW = this.p(healthW);
    this.hpBarH = this.p(9);
    this.hpBarGfx = this.add.graphics();
    this.xpBarGfx = this.add.graphics();
    this.xpTooltip = new CharacterXpTooltip(this, {
      x: this.hpBarX, y: this.hpBarY + this.hpBarH + this.p(2), width: this.hpBarW, tooltipY: T + this.p(56),
    });
    this.add.text(healthX, T + this.p(41), 'Health', this.hudText(7.5, EQUIPMENT.muted, { fontFamily: 'system-ui, sans-serif', fontStyle: 'normal' }));
    this.healthValueText = this.add.text(healthX + this.p(healthW), T + this.p(41), '', this.hudText(7.5, EQUIPMENT.cream, { fontFamily: 'system-ui, sans-serif' })).setOrigin(1, 0);
    const isPortraitMobile = this.isMobile && H > W;

    // Top-right purse: an equipment pane with the coin at its left and the sum
    // right-aligned. On portrait mobile, shift right so the pane's right
    // edge (coinX+p(26)) aligns with the right edge of the centered wave
    // bar at W-p(20).
    const coinX = isPortraitMobile ? W - this.p(45) : W - this.p(60);
    const coinY = T + this.p(14);
    const gbW = this.p(84), gbH = this.p(26);
    const gbX = coinX + this.p(26) - gbW, gbY = coinY - gbH / 2;
    const goldPane = this.add.image(gbX + gbW / 2, gbY + gbH / 2, this.canvasTexture('hud_gold_pane', () => drawEquipmentPaneCanvas(84, 26, this.sf, EQUIPMENT.panel))).setDisplaySize(gbW + this.p(4), gbH + this.p(4));
    this.add.image(gbX + this.p(15), coinY, goldCoinTexture(this, this.sf)).setDisplaySize(this.p(24), this.p(24));
    this.moneyText = this.add.text(gbX + gbW - this.p(8), coinY, '0', this.hudText(14, EQUIPMENT.gold)).setOrigin(1, 0.5);

    // Upgrades button — sits directly to the left of the money badge.
    const upgW = this.p(122), upgH = this.p(26);
    const upgX = gbX - this.p(6) - upgW, upgY = coinY - upgH / 2;
    const upgIdle = this.canvasTexture('hud_upg_idle', () => drawEquipmentPaneCanvas(122, 26, this.sf, EQUIPMENT.panel));
    const upgHover = this.canvasTexture('hud_upg_hover', () => drawEquipmentPaneCanvas(122, 26, this.sf, EQUIPMENT.panelHover));
    const upgImg = this.add.image(upgX + upgW / 2, coinY, upgIdle).setDisplaySize(upgW + this.p(4), upgH + this.p(4));
    this.add.text(upgX + upgW / 2, coinY, 'LEVEL UPGRADES', this.hudText(10, EQUIPMENT.cream)).setOrigin(0.5);
    this.add.rectangle(upgX + upgW / 2, coinY, upgW, upgH, 0x000000, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.openUpgradePanel())
      .on('pointerover', () => upgImg.setTexture(upgHover).setDisplaySize(upgW + this.p(4), upgH + this.p(4)))
      .on('pointerout', () => upgImg.setTexture(upgIdle).setDisplaySize(upgW + this.p(4), upgH + this.p(4)));
    this.upgradeBtnAnchor = { x: upgX, y: upgY, w: upgW, h: upgH };

    const tutorialStep = getRegistry(this.game).get('tutorialStep');
    this.upgradesLocked = !!getRegistry(this.game).get('tutorialActive')
      && tutorialStep !== 'game_level_upgrades' && tutorialStep !== 'game_done';
    if (this.upgradesLocked) {
      this.upgradesLockOverlay = this.buildUpgradesLockOverlay();
    }
    const menuX = this.isMobile ? this.p(44) : this.p(12 + 82 / 2);
    const menuY = this.isMobile ? T + this.p(58) : H - this.p(44);
    this.menuButton = this.makeMenuButton(menuX, menuY);

    // Bottom-center equipment slots
    const slots = 6;
    const slotGap = this.p(this.isMobile ? 5 : 10);
    const slotSize = Math.min(this.p(this.isMobile ? 48 : 56), (W - slotGap * (slots + 1)) / slots);
    const hotbarY = H - slotSize - this.p(32); // extra room for labels below
    const barCenterX = W / 2;

    const slotX = (i: number) => barCenterX - (slots * slotSize + (slots - 1) * slotGap) / 2 + i * (slotSize + slotGap) + slotSize / 2;

    /** Build the padlock + dim overlay used on locked hotbar slots. */
    const buildLockOverlay = () => {
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.5);
      g.fillRoundedRect(-slotSize / 2, -slotSize / 2, slotSize, slotSize, this.p(3));
      const lx = 0, ly = this.p(2);
      g.fillStyle(0xe8e0cc, 0.95);
      g.fillRoundedRect(lx - this.p(7), ly, this.p(14), this.p(10), this.p(2));
      g.lineStyle(this.p(2.5), 0xe8e0cc, 0.95);
      g.beginPath();
      g.arc(lx, ly - this.p(1), this.p(5), Math.PI, 0, false);
      g.strokePath();
      g.fillStyle(0x222222, 1);
      g.fillCircle(lx, ly + this.p(4), this.p(2));
      g.fillRect(lx - this.p(1), ly + this.p(5), this.p(2), this.p(3));
      return g;
    };
    const towerSlot = (i: number, kind: TowerKind) => {
      const unlocked = getRegistry(this.game).get('unlockedTowers').has(kind);
      const slot = this.makeHotbarSlot(slotX(i), hotbarY, slotSize, slotSize, kind, TOWERS[kind].name.toUpperCase(),
        unlocked ? CFG.tower.kinds[kind].cost : undefined, () => {
          if (unlocked) getEvents(this.game.events).emit('ui-build', 'tower', kind);
        });
      if (!unlocked) slot.add(buildLockOverlay());
      return slot;
    };
    this.btnTower = towerSlot(0, 'arrow');
    this.btnCannon = towerSlot(1, 'cannon');
    this.btnLaser = towerSlot(2, 'laser');
    this.btnLightning = towerSlot(3, 'lightning');
    this.btnWall = this.makeHotbarSlot(slotX(4), hotbarY, slotSize, slotSize, 'wall', 'WALL', CFG.wall.cost,
      () => getEvents(this.game.events).emit('ui-build', 'wall'));
    this.btnSpeed = this.makeHotbarSlot(slotX(5), hotbarY, slotSize, slotSize, 'speed', 'SPEED', undefined,
      () => { if (!this.speedLocked) this.cycleSpeed(); });
    // Speed cycle text overlay — initial text matches the persisted speedIdx
    // so a restart (e.g. viewport rotation) doesn't desync from GameScene.
    const speedLabels = ['1×', '2×', '3×'];
    this.speedLabel = this.add.text(0, -this.p(1), speedLabels[this.speedIdx], this.hudText(22, EQUIPMENT.gold)).setOrigin(0.5);
    this.btnSpeed.add(this.speedLabel);

    this.speedLocked = this.upgradesLocked && tutorialStep !== 'game_speed';
    if (this.speedLocked) {
      this.speedLockOverlay = buildLockOverlay();
      this.btnSpeed.add(this.speedLockOverlay);
    }

    // Draw shortcuts last so the lock overlay only dims the equipment.
    if (!this.isMobile) {
      this.addHotbarKey(this.btnTower, '1', slotSize);
      this.addHotbarKey(this.btnCannon, '2', slotSize);
      this.addHotbarKey(this.btnLaser, '3', slotSize);
      this.addHotbarKey(this.btnLightning, '4', slotSize);
      this.addHotbarKey(this.btnWall, '5', slotSize);
      this.addHotbarKey(this.btnSpeed, 'SPC', slotSize);
    }

    const tryCycleSpeed = () => {
      // While a build mode is active, SPACE bails out of build instead of
      // cycling speed — gives the player a quick exit during wall/tower
      // placement without reaching for ESC. (Property paths matter: the
      // earlier `game.buildKind` / `game.setBuild` aliases never existed,
      // so this branch was silently dead and SPACE always cycled speed.)
      const game = this.scene.get('Game') as GameScene;
      if (game.buildState.kind !== 'none') {
        game.build.setBuild('none');
        return;
      }
      if (!this.speedLocked) this.cycleSpeed();
    };
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', tryCycleSpeed);
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).on('down', this.handleEscape, this);
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.M).on('down', () => {
      if (this.pauseMenu) this.hidePauseMenu();
      else this.showPauseMenu();
    });

    // Level progress segments and boss skulls
    this.progressNodes = [];
    this.progressLabels = [];
    this.progressIcons = [];
    this.progressLines = [];
    // Endless mode: 6 rolling nodes (current wave + next 5). Updated
    // dynamically in updateHud.
    // Castle/Desert: two-boss campaign layouts.
    // Others: waveCount waves + 1 boss = waveCount+1 nodes
    const twoBossProgressNodes = this.twoBossProgressNodes();
    const totalNodes = this.difficulty === 'endless' ? 6
      : twoBossProgressNodes ? twoBossProgressNodes.length
      : this.levelWaveCount + (this.waveOnly ? 0 : 1);
    const nodeSpacing = this.p(36);
    const totalW = (totalNodes - 1) * nodeSpacing;
    const startX = (W - totalW) / 2;
    const nodeY = T + this.p(24);
    const items: Phaser.GameObjects.GameObject[] = [];

    for (let i = 0; i < totalNodes; i++) {
      const nx = startX + i * nodeSpacing;
      // connecting line to next node
      if (i < totalNodes - 1) {
        const line = this.add.rectangle(nx + this.p(15), nodeY, nodeSpacing - this.p(30), this.p(1.5), EQUIPMENT_INT.frame).setOrigin(0, 0.5);
        this.progressLines.push(line);
        items.push(line);
      }
      const segment = this.add.image(nx, nodeY, this.progressTexture(EQUIPMENT_INT.panel)).setDisplaySize(this.p(30), this.p(14));
      this.progressNodes.push(segment);
      items.push(segment);
      // label (number or skull)
      // Two-boss campaign layouts: skulls come from the node spec.
      // Endless: labels are dynamic \u2014 placeholder, updateHud sets them
      const isBoss = this.difficulty === 'endless' ? false
        : twoBossProgressNodes ? twoBossProgressNodes[i].kind === 'boss'
        : !this.waveOnly && i === totalNodes - 1;
      const nodeSpec = twoBossProgressNodes?.[i];
      const waveNum = nodeSpec?.kind === 'wave'
        ? nodeSpec.waveIndex + 1
        : i + 1;
      const label = this.add.text(nx, nodeY + this.p(13), isBoss ? '' : `${waveNum}`, {
        fontFamily: HUD_FONT, fontSize: this.fs(7.5), fontStyle: 'bold', color: EQUIPMENT.muted,
      }).setOrigin(0.5);
      // Boss icon \u2014 drawn as Graphics so it doesn't depend on the
      // browser's font-fallback metrics for the \u2620 glyph. Hidden when
      // the node isn't a boss node.
      const icon = this.add.graphics().setPosition(nx, nodeY);
      this.drawSkullIcon(icon, 0xfff4d6);
      icon.setVisible(isBoss);
      this.progressIcons.push(icon);
      label.setVisible(!isBoss);
      this.progressLabels.push(label);
      items.push(label, icon);
    }
    this.progressContainer = this.add.container(0, 0, items);

    // Countdown text (shares space with progress graphic — only one visible at a time)
    this.countdownText = this.add.text(W / 2, nodeY, '', this.hudText(17, EQUIPMENT.cream, { strokeThickness: this.p(4) })).setOrigin(0.5).setVisible(false);

    // Wave progress bar (centered, same position as boss bar). Clamp to the
    // available design width so it doesn't overflow narrow mobile canvases.
    const waveBarBaseW = Math.min(this.isMobile ? 300 : 240, this.dw() - 40);
    const barW = this.p(waveBarBaseW);
    const barX = (W - barW) / 2;
    const barY = T + this.p(47);
    this.waveLabel = this.add.text(W / 2, T, 'WAVE 1', this.hudText(14, EQUIPMENT.cream)).setOrigin(0.5);
    this.waveBarX = barX;
    this.waveBarY = barY;
    this.waveBarW = barW;
    this.waveBarH = this.p(7);
    this.waveBarGfx = this.add.graphics();
    this.introToasts = this.add.container(0, 0).setDepth(951);
    this.packIndicator = new PackIndicator(this, this.sf);
    this.towerUnlock = new TowerUnlockBanner(this, this.scene.get('Game') as GameScene,
      Math.min(this.sf, (W - this.p(16)) / BANNER_W), barY + this.p(15));
    getEvents(this.game.events).on('tower-tier-unlocked', this.towerUnlock.enqueue);

    this.tutorialHud = {
      health: healthPane.getBounds(), gold: goldPane.getBounds(), upgrades: upgImg.getBounds(),
      wave: new Phaser.Geom.Rectangle(barX, 0, barW, barY + this.p(10)),
    };
    getRegistry(this.game).set('hudBounds', [
      ...Object.values(this.tutorialHud), this.menuButton.getBounds(),
      Phaser.Geom.Rectangle.Union(this.btnTower.getBounds(), this.btnSpeed.getBounds()),
    ]);

    // Build mode cancel hint (sits closest to the hotbar)
    const hotbarTop = hotbarY;
    this.buildHintText = this.add.text(W / 2, hotbarTop - this.p(18),
      this.isMobile
        ? 'Tap the selected button again to stop building'
        : 'Right-click or press B or Esc to stop building',
      this.hudText(11, EQUIPMENT.cream, { backgroundColor: '#303b28ED', padding: { x: Number(this.p(8)), y: Number(this.p(4)) } })
    ).setOrigin(0.5, 1).setDepth(900).setVisible(false);

    // Build error message (sits above the cancel hint while hovering invalid tile)
    const errorY = Math.min(H * 0.72, this.buildHintText.y - this.buildHintText.height - this.p(22));
    this.buildErrorText = this.add.text(W / 2, errorY, '', this.hudText(12, '#ff9a8a', { backgroundColor: '#3a1014CC', padding: { x: Number(this.p(10)), y: Number(this.p(4)) } })).setOrigin(0.5, 1).setDepth(900).setVisible(false);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this);

    // listen for HUD updates
    getEvents(this.game.events).on('hud', this.onHud);
    getEvents(this.game.events).on('game-end', this.onGameEnd);
    getEvents(this.game.events).on('boss-spawn', this.onBossSpawn);
    getEvents(this.game.events).on('boss-hp', this.onBossHp);
    getEvents(this.game.events).on('boss-died', this.onBossDied);
    getEvents(this.game.events).on('tutorial-speed-unlocked', this.onTutorialSpeedUnlocked);
    getEvents(this.game.events).on('tutorial-upgrades-unlocked', this.onTutorialUpgradesUnlocked);
    getEvents(this.game.events).on('tutorial-finished', this.onTutorialFinished);
    getEvents(this.game.events).on('build-error', this.onBuildError);
    getEvents(this.game.events).on('build-mode', this.onBuildMode);
    getEvents(this.game.events).on('level-up', this.onLevelUp);
    getEvents(this.game.events).on('xp-gained', this.onXpGained);

    // Recover the end-panel after a UI restart (e.g. mid-rotation): if the
    // game already ended and we missed the live event, replay it now.
    const gameEndState = getRegistry(this.game).get('gameEndState');
    if (gameEndState) this.showEnd(gameEndState);

    // Pull the current HUD state from GameScene so the HP / wave bars
    // render at their real values immediately on rotation, instead of
    // showing as empty until the next hud event fires.
    const game = this.scene.get('Game') as GameScene;
    this.updateHud(game.hudState());

    // Re-apply the active build-mode highlight after a UI restart (rotation),
    // since the new hotbar slots default to !isSelected. Also reshow the
    // build hint text if a build is in progress.
    const activeKind = game.buildState.kind;
    const activeTowerKind = game.buildState.towerKind;
    if (activeKind && activeKind !== 'none') {
      this.onBuildMode(true, activeKind, activeTowerKind);
    }

    // GameScene runs setGameSize during its create() and immediately
    // schedules a UIScene restart so the HUD lays out at the final size.
    // On that throwaway first pass we skip one-time side effects (intro
    // toasts) — they'd fire against the wrong layout, set their
    // localStorage flags, and then get cancelled by the restart, eating
    // the player's only chance to see them.
    const bootingForResize = !!getRegistry(this.game).get('uiBootingForResize');

    // First time the player drops into the forest level (level 2), pop a
    // 6-second tooltip introducing the now-unlocked cannon tower. Flag is
    // stored in localStorage so it only fires once across sessions.
    if (!bootingForResize && this.levelId === 2 && localStorage.getItem('td_seen_forest_intro') !== 'true') {
      this.showForestIntroToast();
      localStorage.setItem('td_seen_forest_intro', 'true');
    }

    if (!bootingForResize && this.levelId === DEEPWOOD_RUINS_ID && !localStorage.getItem('td_seen_laser')) {
      this.showIntroToast('Laser Tower unlocked!\nA charged beam hits the strongest enemy.\nWatch for Stone Guardians.', 0xce6846, this.p(150));
      localStorage.setItem('td_seen_laser', 'true');
    }
    if (!bootingForResize && this.levelId === FORKS_ID && !localStorage.getItem('td_seen_lightning')) {
      this.showIntroToast(`${TOWERS.lightning.name} Tower unlocked!\nIt zaps every enemy nearby.\nLead dragonflies through its range.`, 0x5ac9ef, this.p(150));
      localStorage.setItem('td_seen_lightning', 'true');
    }

    // First time the player drops into the infected level (level 3),
    // warn them about ranged enemies — toads here, mosquitos and others
    // later — and explain that some projectiles arc over walls/towers
    // while others get blocked.
    if (!bootingForResize && this.levelId === 3 && localStorage.getItem('td_seen_infected_intro') !== 'true') {
      this.showInfectedIntroToast();
      localStorage.setItem('td_seen_infected_intro', 'true');
    }

    // First time the player drops into the castle level (level 5), warn
    // them about the unique 2-boss / 4-wave structure so they pace
    // resources accordingly (mid-boss after wave 2, final after wave 4).
    if (!bootingForResize && this.levelId === 5 && localStorage.getItem('td_seen_castle_intro') !== 'true') {
      this.showCastleIntroToast();
      localStorage.setItem('td_seen_castle_intro', 'true');
    }


    // ---- Mobile virtual joystick (lower-left) ----
    if (this.isMobile) {
      const outerR = this.p(60);
      const innerR = this.p(28);
      // Portrait: lift the joystick above the bottom hotbar (slot top at
      // H - p(80), labels extend below to ~H - p(18)). Landscape: hotbar is
      // horizontally centered with no overlap on the left, so we can sit lower.
      const isPortraitNow = this.scale.height > this.scale.width;
      const margin = this.p(isPortraitNow ? 130 : 60);
      const cx = this.p(40) + outerR;
      const cy = H - margin - outerR;
      const touchPad = this.p(20);
      this.joystick = new VirtualJoystick(this, cx, cy, outerR, innerR, outerR + touchPad);

      // Publish the joystick's screen-space hit rect so GameScene can ignore
      // taps in this region (otherwise tapping the stick during build mode
      // would also fire handleClick and try to place a tower under your thumb).
      const halfSize = outerR + touchPad;
      getRegistry(this.game).set('joystickBounds', {
        x: cx - halfSize,
        y: cy - halfSize,
        w: halfSize * 2,
        h: halfSize * 2,
      });
    }

    // Publish joystick state to the registry every frame so GameScene can read
    // it from updatePlayer without coupling the two scenes through events.
    this.events.on(Phaser.Scenes.Events.UPDATE, () => {
      if (this.joystick) {
        getRegistry(this.game).set('joystickX', this.joystick.x);
        getRegistry(this.game).set('joystickY', this.joystick.y);
      }
    });

    // If a boss is alive (e.g. we just restarted on rotation), rebuild the
    // boss bar from registry state since boss-spawn is one-shot and we missed
    // the original event.
    if (getRegistry(this.game).get('bossActive')) {
      const bossMaxHp = getRegistry(this.game).get('bossMaxHp') || 1;
      const bossHp = getRegistry(this.game).get('bossHp') || 0;
      const biome = getRegistry(this.game).get('bossBiome') ?? this.biome;
      this.showBossBar({ hp: bossHp, maxHp: bossMaxHp, biome });
      this.updateBossBar({ hp: bossHp, maxHp: bossMaxHp });
    }

    // Re-layout on rotation / window resize. Restarting cleanly rebuilds every
    // element at the new uiScale; shutdown() above unbinds the listeners so
    // they don't accumulate across restarts.
    getEvents(this.game.events).emit('hud-ready');
    const onViewportChanged = () => {
      // Clear joystick state so the player doesn't drift after restart.
      getRegistry(this.game).set('joystickX', 0);
      getRegistry(this.game).set('joystickY', 0);
      if (this.scene.isActive('UI')) this.scene.restart();
    };
    getEvents(this.game.events).on('viewport-changed', onViewportChanged);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      getEvents(this.game.events).off('viewport-changed', onViewportChanged);
    });
  }

  showBossBar(s: BossSpawnPayload) {
    const W = this.scale.width;
    const barW = this.waveBarW;
    const x = this.waveBarX;
    const y = this.waveBarY;
    // Destroy previous boss bar if any (for multi-boss levels like Castle)
    this.hideBossBar();

    if (localStorage.getItem('td_seen_first_boss_intro') !== 'true') {
      this.showFirstBossIntroToast();
      localStorage.setItem('td_seen_first_boss_intro', 'true');
    }
    const encounter = this.difficulty !== 'endless' && FRONTIER[this.levelId]?.boss;
    const bossName = encounter ? encounter.title : s?.bossKind === 'queen' ? 'THE PHANTOM QUEEN'
                   : s?.bossKind === 'dragon' ? 'THE CASTLE DRAGON'
                   : s?.bossKind === 'fissure_burrower' ? 'THE FISSURE BURROWER'
                   : s?.bossKind === 'desert_scorpion' ? 'THE GIANT SCORPION'
                   : s?.bossKind === 'sandstorm_beast' ? 'THE SANDSTORM BEAST'
                   : s?.bossKind === 'dune_wraith' ? 'THE DUNE WRAITH'
                   : s?.bossKind === 'temple_construct' ? 'THE TEMPLE CONSTRUCT'
                   : s?.bossKind === 'sun_priest' ? 'THE SUN PRIEST'
                   : s?.biome === 'forest' ? 'THE WENDIGO'
                   : s?.biome === 'infected' ? 'THE BLIGHTED ONE'
                   : s?.biome === 'river' ? 'GALECLAW GRIFFIN'
                   : 'THE ANCIENT RAM';
    this.bossLabel = this.add.text(W / 2, this.p(20), bossName, this.hudText(12, '#ff9a8a')).setOrigin(0.5);
    this.bossBarX = x;
    this.bossBarY = y;
    this.bossBarW = barW;
    this.bossBarH = this.p(10);
    this.bossBarMaxHp = s?.maxHp ?? 1;
    this.bossBarGfx = this.add.graphics();
    // Draw immediately at full HP so the bar appears the moment the boss spawns
    this.updateBossBar({ hp: this.bossBarMaxHp, maxHp: this.bossBarMaxHp });
  }

  hideBossBar() {
    if (this.bossBarGfx) { this.bossBarGfx.destroy(); this.bossBarGfx = undefined; }
    if (this.bossLabel) { this.bossLabel.destroy(); this.bossLabel = undefined; }
  }

  updateBossBar(s: BossHpPayload) {
    if (!this.bossBarGfx) return;
    const maxHp = this.bossBarMaxHp || s.maxHp || 1;
    const pct = Math.max(0, (s.hp ?? 0) / maxHp);
    const bossColor = pct > 0.5 ? EQUIPMENT_INT.bossActive : pct > 0.25 ? 0xd97a4a : 0xff3030;
    this.equipmentBar(this.bossBarGfx, this.bossBarX, this.bossBarY, this.bossBarW, this.bossBarH, pct, bossColor);
  }

  cycleSpeed() {
    const speeds = [1.25, 2, 3.75];
    const labels = ['1×', '2×', '3×'];
    this.speedIdx = (this.speedIdx + 1) % speeds.length;
    this.speedLabel.setText(labels[this.speedIdx]);
    getEvents(this.game.events).emit('ui-speed', speeds[this.speedIdx]);
    // Persist so a viewport-driven scene restart preserves the chosen speed.
    getRegistry(this.game).set('uiSpeedIdx', this.speedIdx);
  }

  makeButton(x: number, y: number, w: number, h: number, label: string, onClick: () => void) {
    const c = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, w, h, 0x343c2b).setStrokeStyle(this.p(1), 0x9d8656);
    const t = this.add.text(0, 0, label, { fontFamily: 'monospace', fontSize: this.fs(12), color: '#fff' }).setOrigin(0.5);
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerdown', () => { SFX.play('click'); onClick(); });
    bg.on('pointerover', () => bg.setFillStyle(0x526044));
    bg.on('pointerout', () => bg.setFillStyle(0x343c2b));
    c.add([bg, t]);
    return c;
  }

  private makeMenuButton(cx: number, cy: number) {
    const text = this.isMobile ? 'MENU' : 'MENU (M)';
    const w = this.p(this.isMobile ? 62 : 82);
    const h = this.p(28);
    const c = this.add.container(cx, cy).setDepth(960);
    const bw = w / this.sf, bh = h / this.sf;
    const idle = this.canvasTexture(`hud_menu_idle_${bw}`, () => drawEquipmentPaneCanvas(bw, bh, this.sf, EQUIPMENT.panel));
    const hot = this.canvasTexture(`hud_menu_hover_${bw}`, () => drawEquipmentPaneCanvas(bw, bh, this.sf, EQUIPMENT.panelHover));
    const g = this.add.image(0, 0, idle).setDisplaySize(w + this.p(4), h + this.p(4));
    let hover = false;
    const draw = () => { g.setTexture(hover ? hot : idle).setDisplaySize(w + this.p(4), h + this.p(4)); };

    const label = this.add.text(0, 0, text, this.hudText(10, EQUIPMENT.cream)).setOrigin(0.5);
    const hit = this.add.rectangle(0, 0, w, h, 0x000000, 0).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', () => {
      SFX.play('click');
      if (this.pauseMenu) this.hidePauseMenu();
      else this.showPauseMenu();
    });
    hit.on('pointerover', () => { hover = true; draw(); });
    hit.on('pointerout', () => { hover = false; draw(); });
    c.add([g, label, hit]);
    return c;
  }

  private menuText(x: number, y: number, s: string, kind: MenuTextKind, size: number, mood: MenuMood = 'neutral', extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
    return this.add.text(x, y, s, { ...menuTextStyle(kind, this.fs(size), this.sf, mood), ...extra });
  }

  private menuRule(cx: number, y: number, w: number, light = false) {
    const bw = Math.round(w / this.sf);
    const key = menuTexture(this, `menu_rule_${light ? 'l' : 'h'}_${bw}_${this.sf}`, () => drawMenuRuleCanvas(bw, this.sf, light));
    return this.add.image(cx, y, key).setDisplaySize(w, this.p(4));
  }

  private menuBtn(cx: number, cy: number, w: number, h: number, label: string, onClick: () => void, opts: { primary?: boolean; disabled?: boolean; size?: number } = {}) {
    const bw = Math.round(w / this.sf), bh = Math.round(h / this.sf);
    const tex = (state: MenuButtonState) => menuTexture(this, `menu_btn_${state}_${bw}x${bh}_${this.sf}`, () => drawMenuButtonCanvas(bw, bh, this.sf, state));
    const idle: MenuButtonState = opts.disabled ? 'disabled' : opts.primary ? 'primary' : 'idle';
    const hot: MenuButtonState = opts.disabled ? 'disabled' : opts.primary ? 'primaryHover' : 'hover';
    const g = this.add.image(cx, cy, tex(idle)).setDisplaySize(w, h);
    const text = this.menuText(cx, cy - this.p(1.25), label, menuButtonTextKind(idle), opts.size ?? 13).setOrigin(0.5);
    const hit = this.add.rectangle(cx, cy, w, h, 0x000000, 0);
    if (!opts.disabled) {
      hit.setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => { SFX.play('click'); onClick(); });
      hit.on('pointerover', () => g.setTexture(tex(hot)).setDisplaySize(w, h));
      hit.on('pointerout', () => g.setTexture(tex(idle)).setDisplaySize(w, h));
    }
    return [g, text, hit];
  }

  private handleEscape() {
    if (this.pauseMenu?.name === 'controls') return this.backToPauseMenu();
    if (this.pauseMenu) return this.hidePauseMenu();
    if (this.upgradePanel) return this.upgradePanel.close();

    const game = this.scene.get('Game') as GameScene;
    if (!game.loadingDone || game.endState.gameOver || game.endState.dying) return;
    if (game.selectedTower) return game.towerSelect.deselectTower();
    if (game.buildState.kind !== 'none') return game.build.setBuild('none');
    if (!game.physics.world.isPaused) this.showPauseMenu();
  }

  private showPauseMenu() {
    if (this.pauseMenu || this.endPanel) return;
    getEvents(this.game.events).emit('ui-pause');
    this.renderPauseMenuMain();
  }

  private renderPauseMenuMain() {
    const W = this.scale.width;
    const H = this.scale.height;
    const bg = this.add.rectangle(0, 0, W, H, 0x000000, 0.55).setOrigin(0);
    const boxW = Math.min(this.p(360), W - this.p(2 * JOURNAL_MARGIN + 8));
    const boxH = this.p(282);
    const boxY = H / 2 - boxH / 2;
    const items: Phaser.GameObjects.GameObject[] = [bg, journalPanel(this, W / 2, H / 2, boxW, boxH, this.sf)];
    items.push(this.menuText(W / 2, boxY + this.p(44), 'PAUSED', 'title', 26).setOrigin(0.5));
    const btnW = Math.min(this.p(190), boxW - this.p(52));
    const btnH = this.p(40);
    items.push(...this.menuBtn(W / 2, boxY + this.p(105), btnW, btnH, 'RESUME', () => this.hidePauseMenu(), { primary: true }));
    items.push(...this.menuBtn(W / 2, boxY + this.p(158), btnW, btnH, 'CONTROLS', () => this.showControlsMenu()));
    items.push(...this.menuBtn(W / 2, boxY + this.p(211), btnW, btnH, 'RETURN TO MAP', () => {
      this.scene.stop('Game');
      this.scene.stop('UI');
      this.scene.start('LevelSelect');
    }));
    this.pauseMenu = this.add.container(0, 0, items).setDepth(1200);
  }

  private showControlsMenu() {
    if (!this.pauseMenu) return;
    this.pauseMenu.destroy();

    const W = this.scale.width;
    const H = this.scale.height;
    const bg = this.add.rectangle(0, 0, W, H, 0x000000, 0.55).setOrigin(0);
    const boxW = Math.min(this.p(this.isMobile ? 500 : 560), W - this.p(2 * JOURNAL_MARGIN + 8));
    const boxH = Math.min(this.p(this.isMobile ? 340 : 370), H - this.p(2 * JOURNAL_MARGIN + 8));
    const boxX = W / 2 - boxW / 2;
    const boxY = H / 2 - boxH / 2;
    const items: Phaser.GameObjects.GameObject[] = [bg, journalPanel(this, W / 2, H / 2, boxW, boxH, this.sf)];
    items.push(this.menuText(W / 2, boxY + this.p(38), 'CONTROLS', 'title', 22).setOrigin(0.5));
    const controls = this.isMobile
      ? [
          ['Move ranger', 'On-screen joystick'],
          ['Choose build item', 'Tap a tower or Wall'],
          ['Place build item', 'Tap a valid tile'],
          ['Place/select tower', 'Tap the map or an existing tower'],
          ['Leave build menu', 'Tap the selected hotbar item again'],
          ['Pause/menu', 'Tap MENU'],
        ]
      : [
          ['Move ranger', 'WASD or Arrow Keys'],
          ['Choose build item', `1 ${TOWERS.arrow.name}, 2 ${TOWERS.cannon.name}, 3 ${TOWERS.laser.name}, 4 ${TOWERS.lightning.name}, 5 Wall`],
          ['Place/select tower', 'Left-click'],
          ['Sell walls', '5, then click a wall or Shift-drag a row'],
          ['Leave build menu', 'Right-click, B, or ESC'],
          ['Cycle speed', 'Space or hotbar speed slot'],
          ['Pause/menu', 'ESC, M, or MENU button'],
        ];
    const lineTop = boxY + this.p(80);
    const lineGap = this.p(this.isMobile ? 38 : 31);
    const labelX = boxX + this.p(40);
    const valueX = boxX + this.p(this.isMobile ? 182 : 194);
    items.push(this.menuRule(W / 2, lineTop - lineGap / 2 - this.p(4), boxW - this.p(80)));
    controls.forEach(([label, value], i) => {
      const y = lineTop + i * lineGap;
      items.push(this.menuText(labelX, y, label, 'label', 12).setOrigin(0, 0.5));
      items.push(this.menuText(valueX, y, value, 'value', this.isMobile ? 11 : 12, 'neutral', {
        wordWrap: { width: boxX + boxW - valueX - this.p(34), useAdvancedWrap: true },
      }).setOrigin(0, 0.5));
      items.push(this.menuRule(W / 2, y + lineGap / 2, boxW - this.p(80), true));
    });
    const btnW = Math.min(this.p(170), boxW - this.p(52));
    const btnH = this.p(40);
    items.push(...this.menuBtn(W / 2, boxY + boxH - this.p(44), btnW, btnH, 'BACK', () => this.backToPauseMenu(), { primary: true }));
    this.pauseMenu = this.add.container(0, 0, items).setDepth(1200).setName('controls');
  }

  private backToPauseMenu() {
    this.pauseMenu?.destroy();
    this.renderPauseMenuMain();
  }

  private hidePauseMenu() {
    if (!this.pauseMenu) return;
    this.pauseMenu.destroy();
    this.pauseMenu = undefined;
    getEvents(this.game.events).emit('ui-resume');
  }

  private addHotbarKey(slot: Phaser.GameObjects.Container, key: string, slotSize: number) {
    const width = key.length > 2 ? 22 : 13;
    const x = (this.p(width) - slotSize) / 2, y = -slotSize / 2;
    const texture = this.canvasTexture(`hud_badge_${width}`, () => drawEquipmentKeyCanvas(width, this.sf));
    const badge = this.add.image(x, y + this.p(1), texture).setDisplaySize(this.p(width + 4), this.p(15));
    const label = this.add.text(x, y, key, {
      fontFamily: HUD_FONT, fontSize: this.fs(7.5), fontStyle: 'bold', color: '#1a1200',
    }).setOrigin(0.5);
    slot.add([badge, label]);
  }

  makeHotbarSlot(cx: number, topY: number, w: number, h: number, icon: HotbarIcon | 'speed', name: string, cost: number | undefined, onClick: () => void): SelectableContainer {
    const my = topY + h / 2;
    const c = this.add.container(cx, my) as SelectableContainer;

    const bw = w / this.sf, bh = h / this.sf;
    const slotTex = (state: 'idle' | 'hover' | 'selected') => this.canvasTexture(`hud_slot_${state}_${bw}`, () =>
      drawEquipmentPaneCanvas(bw, bh, this.sf, state === 'hover' ? EQUIPMENT.slotHover : EQUIPMENT.slot, state === 'selected' ? EQUIPMENT.gold : undefined));
    const g = this.add.image(0, 0, slotTex('idle')).setDisplaySize(w + this.p(4), h + this.p(4));
    let isHover = false;
    let isSelected = false;
    const drawSlot = () => { g.setTexture(slotTex(isSelected ? 'selected' : isHover ? 'hover' : 'idle')).setDisplaySize(w + this.p(4), h + this.p(4)); };

    // Hit area
    const hitRect = this.add.rectangle(0, 0, w, h, 0x000000, 0).setInteractive({ useHandCursor: true });
    hitRect.on('pointerdown', () => { SFX.play('click'); onClick(); });
    hitRect.on('pointerover', () => { isHover = true; drawSlot(); });
    hitRect.on('pointerout', () => { isHover = false; drawSlot(); });

    const items: Phaser.GameObjects.GameObject[] = [g, hitRect];
    if (icon !== 'speed') {
      const iconPx = bw;
      const iconImg = this.add.image(0, 0, this.canvasTexture(`hud_icon_${icon}_${iconPx}`, () => drawHotbarIconCanvas(icon, iconPx, this.sf)))
        .setDisplaySize(this.p(iconPx), this.p(iconPx));
      items.push(iconImg);
    }

    // Name label below slot
    const nameLabel = this.add.text(0, h / 2 + this.p(5), name, this.hudText(8, EQUIPMENT.cream)).setOrigin(0.5, 0);
    items.push(nameLabel);

    if (cost !== undefined) {
      const y = h / 2 + this.p(22);
      const coin = this.add.image(0, y, goldCoinTexture(this, this.sf)).setDisplaySize(this.p(13), this.p(13));
      const amount = this.add.text(0, y, String(cost), this.hudText(10, EQUIPMENT.gold)).setOrigin(.5);
      centerGoldPrice(0, coin, amount);
      items.push(coin, amount);
    }

    c.add(items);
    // Expose a setter so the build-mode listener can highlight this slot
    // when it matches the active build kind.
    c.setSelected = (sel: boolean) => { isSelected = sel; drawSlot(); };
    return c;
  }

  private progressTexture(color: number): string {
    return this.canvasTexture(`hud_wave_marker_${color}_${this.sf}`, () => drawWaveMarkerCanvas(this.sf, color));
  }

  private setProgressNodeColor(index: number, color: number) {
    this.progressNodes[index].setTexture(this.progressTexture(color));
  }

  private updateCharacterProgress() {
    const progress = getRegistry(this.game).get('playerProgress');
    this.rankText.setText(`RANK ${progress.level}`);
    this.xpTooltip.refresh();
    this.equipmentBar(this.xpBarGfx, this.hpBarX, this.hpBarY + this.hpBarH + this.p(2),
      this.hpBarW, this.p(3), progress.xpInCurrentLevel / progress.xpToNextLevel, 0xd3b35e);
  }

  updateHud(s: HudState) {
    this.packIndicator.show(s.incomingPack);
    this.nameText.setText((s.name ?? 'Ranger').toUpperCase());
    this.healthValueText.setText(`${Math.ceil(Math.max(0, s.hp))} / ${s.maxHp}`);
    this.updateCharacterProgress();
    const pct = Math.max(0, s.hp / s.maxHp);
    const hpColor = pct > 0.5 ? 0x83985b : pct > 0.25 ? 0xb89c59 : 0xb9654d;
    this.equipmentBar(this.hpBarGfx, this.hpBarX, this.hpBarY, this.hpBarW, this.hpBarH, pct, hpColor);
    this.moneyText.setText(`${s.money}`);

    // Toggle countdown text vs progress graphic
    if (s.countdownMsg) {
      this.countdownText.setText(s.countdownMsg);
      this.countdownText.setColor(COUNTDOWN_TINT[s.countdownColor ?? ''] ?? s.countdownColor ?? EQUIPMENT.cream);
      this.countdownText.setVisible(true);
      this.progressContainer.setVisible(false);
    } else {
      this.countdownText.setVisible(false);
      this.progressContainer.setVisible(true);
    }

    // Update level progress segments
    const currentWave = s.wave ?? 1; // 1-indexed
    if (this.difficulty === 'endless') {
      // Rolling 6-node strip: leftmost = current wave, then next 5.
      // Wave numbering is cumulative (no reset across cycles), and
      // every 4th wave (4, 8, 12, ...) is a boss event.
      for (let i = 0; i < this.progressNodes.length; i++) {
        const w = currentWave + i;
        const isBoss = w % 4 === 0;
        const isCurrent = i === 0;
        // Boss markers use the Graphics-drawn skull icon; non-boss use
        // the text label. Toggle visibility per role.
        this.progressLabels[i].setVisible(!isBoss);
        this.progressIcons[i].setVisible(isBoss);
        if (!isBoss) this.progressLabels[i].setText(`${this.displayWaveNum(w)}`);
        let iconColor = 0xb7ad8e;
        if (isCurrent && isBoss && s.bossSpawned) {

          this.setProgressNodeColor(i, EQUIPMENT_INT.bossActive);
          this.progressLabels[i].setColor(EQUIPMENT.cream);
          iconColor = 0xfff4d6;
        } else if (isCurrent) {

          this.setProgressNodeColor(i, EQUIPMENT_INT.brass);
          this.progressLabels[i].setColor(EQUIPMENT.cream);
          iconColor = 0xfff4d6;
        } else if (isBoss) {
          // Upcoming boss — dim red so the player can see it coming

          this.setProgressNodeColor(i, EQUIPMENT_INT.boss);
          this.progressLabels[i].setColor(EQUIPMENT.cream);
          iconColor = 0xfff4d6;
        } else {

          this.setProgressNodeColor(i, EQUIPMENT_INT.panel);
          this.progressLabels[i].setColor(EQUIPMENT.muted);
        }
        if (isBoss) this.drawSkullIcon(this.progressIcons[i], iconColor);
        if (i < this.progressLines.length) {
          // There is no completed past in the rolling endless strip.
          this.progressLines[i].setFillStyle(EQUIPMENT_INT.frame);
        }
      }
    } else if (this.biome === 'castle' || this.biome === 'desert') {
      const nodes = this.twoBossProgressNodes();
      if (!nodes) return;
      const cp = this.biome === 'castle' ? (s.castlePhase ?? 0) : (s.desertPhase ?? 0);
      for (let i = 0; i < this.progressNodes.length; i++) {
        const node = nodes[i];
        const isBossNode = node.kind === 'boss';
        let completed = false;
        let active = false;
        let current = false;

        if (node.kind === 'wave') {
          const waveNumber = node.waveIndex + 1;
          const midBossWave = this.biome === 'desert' ? 3 : 2;
          const finalBossWave = this.biome === 'desert' ? 6 : 4;
          completed = waveNumber < currentWave
            || (cp >= 1 && waveNumber <= midBossWave)
            || (cp >= 3 && waveNumber <= finalBossWave);
          current = currentWave === waveNumber
            && ((waveNumber <= midBossWave && cp === 0) || (waveNumber > midBossWave && cp === 2));
        } else if (node.phase === 'mid') {
          completed = s.midBossDefeated || cp >= 2;
          active = cp === 1 && s.bossSpawned;
        } else {
          active = cp === 3 && s.bossSpawned;
        }

        // Boss nodes show the Graphics skull; everything else shows the text label.
        this.progressLabels[i].setVisible(!isBossNode);
        this.progressIcons[i].setVisible(isBossNode);
        if (isBossNode) {
          let iconColor = 0xfff4d6;
          if (completed) {

            this.setProgressNodeColor(i, EQUIPMENT_INT.complete);
            iconColor = 0xfff4d6;
          } else if (active) {

            this.setProgressNodeColor(i, EQUIPMENT_INT.bossActive);
            iconColor = 0xfff4d6;
          } else {
            // Upcoming boss — dim red so the player can see it coming.

            this.setProgressNodeColor(i, EQUIPMENT_INT.boss);
            iconColor = 0xfff4d6;
          }
          this.drawSkullIcon(this.progressIcons[i], iconColor);
        } else if (completed) {

          this.setProgressNodeColor(i, EQUIPMENT_INT.complete);
          this.progressLabels[i].setText('\u2713');
          this.progressLabels[i].setColor(EQUIPMENT.cream);
        } else if (current) {

          this.setProgressNodeColor(i, EQUIPMENT_INT.brass);
          this.progressLabels[i].setColor(EQUIPMENT.cream);
        } else {

          this.setProgressNodeColor(i, EQUIPMENT_INT.panel);
          this.progressLabels[i].setColor(EQUIPMENT.muted);
        }
        if (i < this.progressLines.length) {
          if (completed) this.progressLines[i].setFillStyle(EQUIPMENT_INT.complete);
          else if (current || active) this.progressLines[i].setFillStyle(EQUIPMENT_INT.brass);
          else this.progressLines[i].setFillStyle(EQUIPMENT_INT.frame);
        }
      }
    } else {
      const waveCount = this.levelWaveCount;
      for (let i = 0; i < this.progressNodes.length; i++) {
        const isBoss = !this.waveOnly && i === waveCount;
        const waveNum = i + 1; // 1-indexed wave for this node
        // Boss nodes show the Graphics skull; everything else shows text.
        this.progressLabels[i].setVisible(!isBoss);
        this.progressIcons[i].setVisible(isBoss);
        if (isBoss) {
          let iconColor = 0xfff4d6;
          if (s.bossSpawned) {

            this.setProgressNodeColor(i, EQUIPMENT_INT.bossActive);
            iconColor = 0xfff4d6;
          } else {
            // Upcoming boss — dim red so the player can see it coming.

            this.setProgressNodeColor(i, EQUIPMENT_INT.boss);
            iconColor = 0xfff4d6;
          }
          this.drawSkullIcon(this.progressIcons[i], iconColor);
        } else if (waveNum < currentWave || (waveNum === currentWave && s.bossSpawned)) {
          // Completed wave - green with checkmark
          this.setProgressNodeColor(i, EQUIPMENT_INT.complete);
          this.progressLabels[i].setText('\u2713');
          this.progressLabels[i].setColor(EQUIPMENT.cream);
        } else if (waveNum === currentWave) {
          // Current wave
          this.setProgressNodeColor(i, EQUIPMENT_INT.brass);
          this.progressLabels[i].setText(`${waveNum}`);
          this.progressLabels[i].setColor(EQUIPMENT.cream);
        } else {
          // Future wave - dim
          this.setProgressNodeColor(i, EQUIPMENT_INT.panel);
          this.progressLabels[i].setText(`${waveNum}`);
          this.progressLabels[i].setColor(EQUIPMENT.muted);
        }
        // Update connecting line colors
        if (i < this.progressLines.length) {
          if (waveNum < currentWave || (waveNum === currentWave && s.bossSpawned)) {
            this.progressLines[i].setFillStyle(EQUIPMENT_INT.complete);
          } else if (waveNum === currentWave) {
            this.progressLines[i].setFillStyle(EQUIPMENT_INT.brass);
          } else {
            this.progressLines[i].setFillStyle(EQUIPMENT_INT.frame);
          }
        }
      }
    }

    // Wave progress bar
    this.waveBarGfx.clear();
    // Endless boss waves spawn no enemies — there's no progress to show
    // once the boss prep starts, so hide the bar/label then. Keep it
    // visible during the lead-in break so the player still sees the
    // "BOSS IN Ns" countdown.
    const inWaveBreak = s.waveBreakUntil > 0 && s.vTime < s.waveBreakUntil;
    const endlessBossWave = this.difficulty === 'endless' && s.wave % 4 === 0;
    // Boss-prep phase on a campaign boss wave (or castle queen/dragon, or
    // the final endless straggler-clear): wave is fully killed and we're
    // counting down to the boss. The wave bar would be sitting at 0% with
    // a stale "WAVE N" label, which the user reads as the wave still
    // running. Hide it; the boss-approach banner / countdown takes over.
    const inBossPrep = s.bossCountdownUntil > 0 && s.vTime < s.bossCountdownUntil;
    if (s.bossSpawned || (endlessBossWave && !inWaveBreak) || inBossPrep) {
      // Hide wave bar when boss is active (boss bar takes its place)
      this.waveLabel.setVisible(false);
      this.waveBarGfx.setVisible(false);
    } else {
      this.waveBarGfx.setVisible(true);
      this.waveLabel.setVisible(true);
      const wavePct = s.waveSize > 0 ? Math.min(1, s.waveKills / s.waveSize) : 0;
      this.equipmentBar(this.waveBarGfx, this.waveBarX, this.waveBarY, this.waveBarW, this.waveBarH, 1 - wavePct, EQUIPMENT_INT.wave);

      // In endless mode every 4th wave (cumulative) is a boss event
      // and shouldn't share a number with the surrounding numbered
      // waves. Label it "BOSS" instead.
      const isBossWave = this.difficulty === 'endless' && s.wave % 4 === 0;
      const displayWave = this.displayWaveNum(s.wave);
      if (s.waveBreakUntil > 0 && s.vTime < s.waveBreakUntil) {
        const secs = Math.ceil((s.waveBreakUntil - s.vTime) / 1000);
        this.waveLabel.setText(isBossWave ? `BOSS IN ${secs}s` : `WAVE ${displayWave} IN ${secs}s`);
        this.waveLabel.setColor(EQUIPMENT.gold);
      } else {
        this.waveLabel.setText(isBossWave ? `BOSS WAVE` : `WAVE ${displayWave}`);
        this.waveLabel.setColor(isBossWave ? '#ff9a8a' : EQUIPMENT.cream);
      }
    }
  }

  /** Per-frame loop — Phaser auto-calls this on a running scene. We use it
   *  to refresh the off-screen tower / boss indicators against GameScene
   *  state. The indicators live here so they render above the HUD. */
  update(_time: number, delta: number) {
    this.updateIndicators();
    if (this.pauseMenu || this.endPanel || this.upgradePanel) return;
    this.towerUnlock.update(delta);
    this.introToasts.y = this.towerUnlock.visible && !(this.isMobile && this.scale.width > this.scale.height) ? this.p(85) : 0;
  }

  /** Open the player-upgrade panel, pausing GameScene physics while it's
   *  visible so the player can shop without being shot. No-op while the
   *  game-over panel is up or another upgrade panel is already open. */
  private openUpgradePanel() {
    if (this.upgradePanel || !this.upgradeBtnAnchor || this.upgradesLocked) return;
    const game = this.scene.get('Game') as GameScene;
    if (!game || !game.player || game.endState?.gameOver) return;
    if (game.selectedTower) game.towerSelect.deselectTower();
    // Match the tower-panel pause set: pausing physics alone leaves the
    // GameScene update loop running, so towers keep re-triggering their
    // attack animations every fireRate while the menu is open.
    if (!game.buildState.paused) {
      game.buildState.paused = true;
      game.physics?.pause();
      game.tweens?.pauseAll();
      game.anims?.pauseAll();
    }
    this.upgradePanel = new UpgradePanel(this, game, this.upgradeBtnAnchor, () => {
      if (game.buildState.paused && game.buildState.kind === 'none') {
        game.buildState.paused = false;
        game.physics?.resume();
        game.tweens?.resumeAll();
        game.anims?.resumeAll();
      }
      this.upgradePanel = null;
    });
  }

  /** Dim overlay sized for the rectangular UPGRADES button — signals the
   *  button is inactive during the tutorial without the padlock icon
   *  (which read as confusing against the rectangular shape). */
  private buildUpgradesLockOverlay(): Phaser.GameObjects.Graphics {
    const a = this.upgradeBtnAnchor!;
    const g = this.add.graphics().setDepth(50);
    g.fillStyle(0x000000, 0.6);
    g.fillRoundedRect(a.x, a.y, a.w, a.h, this.p(6));
    return g;
  }

  private updateIndicators() {
    const game = this.scene.get('Game') as GameScene;
    if (!game || !game.cameras?.main) return;
    this.packIndicator.update(game);
    const gameCam = game.cameras.main;
    const wv = gameCam.worldView;
    const mid = gameCam.midPoint;

    const W = this.scale.width, H = this.scale.height;
    const cx = W / 2, cy = H / 2;
    const pad = this.p(28);
    const margin = 40;
    const offset = this.p(18);
    const iconScale = this.p(0.5);

    // ---- Tower indicators
    const towers = game.towers;
    const alive = new Set(towers);
    for (const t of towers) {
      const onScreen = t.x > wv.x - margin && t.x < wv.right + margin &&
                       t.y > wv.y - margin && t.y < wv.bottom + margin;
      let ind = this.towerIndicators.get(t);
      if (!ind) {
        const texKey = `ind_${t.kind}`;
        const bg = this.add.sprite(0, 0, texKey)
          .setDepth(950).setScale(iconScale).setAlpha(0.9).setVisible(false);
        const ptr = this.add.sprite(0, 0, 'ind_ptr')
          .setDepth(950.1).setScale(iconScale).setAlpha(0.9).setVisible(false);
        ind = { bg, ptr };
        this.towerIndicators.set(t, ind);
      }
      if (onScreen) {
        ind.bg.setVisible(false);
        ind.ptr.setVisible(false);
        continue;
      }
      const dx = t.x - mid.x;
      const dy = t.y - mid.y;
      if (dx === 0 && dy === 0) continue;
      const sX = dx !== 0 ? (cx - pad) / Math.abs(dx) : Infinity;
      const sY = dy !== 0 ? (cy - pad) / Math.abs(dy) : Infinity;
      const s = Math.min(sX, sY);
      const edgeX = cx + dx * s;
      const edgeY = cy + dy * s;
      const angle = Math.atan2(dy, dx);
      ind.bg.setPosition(edgeX, edgeY).setVisible(true);
      ind.ptr.setPosition(edgeX + Math.cos(angle) * offset, edgeY + Math.sin(angle) * offset)
        .setRotation(angle).setVisible(true);
    }
    // Cleanup destroyed towers
    for (const [t, ind] of this.towerIndicators) {
      if (!alive.has(t)) {
        ind.bg.destroy();
        ind.ptr.destroy();
        this.towerIndicators.delete(t);
      }
    }

    // ---- Boss indicators (primary + castle queen mid-boss + endless secondary).
    // During the castle queen fight, bossState.boss === bossState.midBoss, so
    // we de-dupe by identity before drawing.
    const bs = game.bossState;
    const bosses: Boss[] = [];
    if (bs?.boss && bs.boss.active && !bs.boss.dying) bosses.push(bs.boss);
    if (bs?.midBoss && bs.midBoss !== bs.boss && bs.midBoss.active && !bs.midBoss.dying) bosses.push(bs.midBoss);
    const bossesAlive = new Set(bosses);
    for (const b of bosses) {
      const onScreen = b.x > wv.x - margin && b.x < wv.right + margin &&
                       b.y > wv.y - margin && b.y < wv.bottom + margin;
      let ind = this.bossIndicators.get(b);
      if (!ind) {
        const bg = this.add.sprite(0, 0, 'ind_boss')
          .setDepth(950).setScale(iconScale).setAlpha(0.9).setVisible(false);
        const ptr = this.add.sprite(0, 0, 'ind_ptr')
          .setDepth(950.1).setScale(iconScale).setAlpha(0.9).setVisible(false);
        ind = { bg, ptr };
        this.bossIndicators.set(b, ind);
      }
      if (onScreen) {
        ind.bg.setVisible(false);
        ind.ptr.setVisible(false);
        continue;
      }
      const dx = b.x - mid.x;
      const dy = b.y - mid.y;
      if (dx === 0 && dy === 0) continue;
      const sX = dx !== 0 ? (cx - pad) / Math.abs(dx) : Infinity;
      const sY = dy !== 0 ? (cy - pad) / Math.abs(dy) : Infinity;
      const s = Math.min(sX, sY);
      const edgeX = cx + dx * s;
      const edgeY = cy + dy * s;
      const angle = Math.atan2(dy, dx);
      ind.bg.setPosition(edgeX, edgeY).setVisible(true);
      ind.ptr.setPosition(edgeX + Math.cos(angle) * offset, edgeY + Math.sin(angle) * offset)
        .setRotation(angle).setVisible(true);
    }
    for (const [b, ind] of this.bossIndicators) {
      if (!bossesAlive.has(b)) {
        ind.bg.destroy();
        ind.ptr.destroy();
        this.bossIndicators.delete(b);
      }
    }
  }

  /** Shared rounded-toast helper used by the one-time intro tooltips
   *  (cannon unlock, first boss warning, ...). `accent` colors the outer
   *  border; `totalDurationMs` is the on-screen lifetime (last 500ms is a
   *  fade), defaulting to 6000ms (5500 visible + 500 fade). */
  private showIntroToast(message: string, accent: number, y: number, totalDurationMs = 6000) {
    const W = this.scale.width;
    const H = this.scale.height;
    const text = this.add.text(W / 2, y, message, this.hudText(13, EQUIPMENT.cream, { align: 'center' })).setOrigin(0.5).setDepth(951);

    // Mobile landscape: float toasts on the right edge so they don't cover
    // the centered gameplay area. Matches the TutorialScene in-game prompt
    // anchoring so all in-game tutorial guidance reads in the same place.
    if (this.isMobile && W > H) {
      text.setOrigin(1, 0.5).setPosition(W - this.p(20), H / 2);
    }

    const tb = text.getBounds();
    const padX = this.p(20), padY = this.p(14);
    const boxX = tb.x - padX, boxY = tb.y - padY;
    const boxW = tb.width + padX * 2, boxH = tb.height + padY * 2;
    const panel = this.add.graphics().setDepth(950);
    this.equipmentBox(panel, boxX, boxY, boxW, boxH, accent);
    this.introToasts.add([panel, text]);

    this.time.delayedCall(Math.max(0, totalDurationMs - 500), () => {
      this.tweens.add({
        targets: [panel, text],
        alpha: 0,
        duration: 500,
        onComplete: () => { panel.destroy(); text.destroy(); }
      });
    });
  }

  /** First time the player enters the forest — introduces cannon tower. */
  private showForestIntroToast() {
    this.showIntroToast(
      'CANNON TOWER UNLOCKED!\n\nGreat for AoE damage against\nclusters of enemies.',
      0x4a8acc, // blue info accent
      this.p(150) // sit below the wave/phase bar so it doesn't cover it
    );
  }

  /** First time the player enters the infected level — first ranged
   *  enemies. Sets expectations for both styles: blockable line-of-sight
   *  shots and arcing projectiles that ignore walls and towers. */
  private showInfectedIntroToast() {
    this.showIntroToast(
      'RANGED ENEMIES INCOMING!\n\nSome projectiles can\'t shoot through\nwalls or towers — others arc right over them.\nPosition your defenses carefully.',
      0x9a5ac0, // purple/infected accent
      this.p(110)
    );
  }

  /** First time the player enters the castle level — heads-up that this
   *  level breaks the usual "waves then a boss" pattern: two bosses and
   *  only four waves total (mid-boss after wave 2, final after wave 4). */
  private showCastleIntroToast() {
    this.showIntroToast(
      'WATCH OUT!\n\nThere will be more waves and\ntwo bosses on this level!',
      0xc4a850, // gold accent — castle / royalty vibe
      this.p(150)
    );
  }

  /** First time the player ever fights a boss — danger warning. Lower
   *  on the screen so it doesn't overlap the just-appeared boss HP bar. */
  private showFirstBossIntroToast() {
    this.showIntroToast(
      'YOUR FIRST BOSS IS SPAWNING!\n\nCareful — bosses have special abilities\nand can destroy walls and towers.',
      0xd94a4a, // red danger accent
      this.p(160)
    );
  }

  private returnToMap(openProfile: boolean) {
    this.scene.stop('Game');
    this.scene.stop('UI');
    this.scene.start('LevelSelect', { openProfile });
  }

  private resultButtons(cx: number, y: number) {
    const canUpgrade = getRegistry(this.game).get('playerProgress').availablePoints > 0;
    const w = this.p(150), h = this.p(36);
    const offset = canUpgrade ? this.p(82) : 0;
    const buttons = canUpgrade
      ? this.menuBtn(cx - offset, y, w, h, 'Buy Upgrades', () => this.returnToMap(true))
      : [];
    buttons.push(...this.menuBtn(cx + offset, y, w, h, 'Continue', () => this.returnToMap(false), { primary: true }));
    return buttons;
  }

  private placeResults(items: Phaser.GameObjects.GameObject[], bg: Phaser.GameObjects.Rectangle, w: number, h: number) {
    const { width, height } = this.scale;
    const margin = this.p(2 * JOURNAL_MARGIN + 10);
    const scale = Math.min(1, width / (w + margin), height / (h + margin));
    const x = width * (1 - scale) / 2, y = height * (1 - scale) / 2;
    bg.setPosition(-x / scale, -y / scale).setDisplaySize(width / scale, height / scale);
    this.endPanel = this.add.container(x, y, items).setScale(scale).setDepth(1000);
  }

  showEnd(s: GameEndState) {
    this.towerUnlock.clear();
    if (this.endPanel) return;
    this.packIndicator.show();
    if (s.runStats && this.difficulty === 'endless') {
      this.showEndlessEnd(s, s.runStats);
      return;
    }
    const W = this.scale.width, H = this.scale.height;
    const mood: MenuMood = s.win ? 'win' : 'lose';
    const bg = this.add.rectangle(0, 0, W, H, 0x000000, 0.68).setOrigin(0).setInteractive();
    const boxW = this.p(394), boxH = this.p(168 + tallyHeight(s));
    const boxY = (H - boxH) / 2, cx = W / 2;
    const items: Phaser.GameObjects.GameObject[] = [bg, journalPanel(this, cx, H / 2, boxW, boxH, this.sf, s.win)];
    const mission = LEVELS.find(level => level.id === this.levelId)!;
    const subtitle = mission.name + '  ·  ' + DIFFICULTY_LABELS[this.difficulty];
    items.push(this.menuText(cx, boxY + this.p(29), subtitle, 'muted', 12).setOrigin(.5));
    items.push(this.menuText(cx, boxY + this.p(58), s.win ? 'Victory' : 'Defeat', 'title', 32, mood).setOrigin(.5));
    const stats = [s.kills + ' kills', s.money + ' coins'];
    if (!s.win) stats.unshift(s.missionProgress + '% complete');
    items.push(this.menuText(cx, boxY + this.p(87), stats.join('    ·    '), 'muted', 11).setOrigin(.5));
    items.push(...drawRewardTally(this, s, cx, boxY + this.p(104), this.p(316)));
    items.push(...this.resultButtons(cx, boxY + boxH - this.p(42)));
    this.placeResults(items, bg, boxW, boxH);
  }

  /** Endless-mode death screen — shows the full RunStats breakdown plus
   *  ★ markers next to any field that beat the persisted best. */
  private showEndlessEnd(s: GameEndState, runStats: RunStatsSnapshot) {
    const W = this.scale.width, H = this.scale.height;
    const stats: RunStatsSnapshot = {
      wavesCleared: runStats.wavesCleared,
      bossesKilled: runStats.bossesKilled,
      bossesByKind: { ...runStats.bossesByKind },
      enemiesKilled: runStats.enemiesKilled,
      coinsCollected: runStats.coinsCollected,
      coinsSpent: runStats.coinsSpent,
      towersBuilt: runStats.towersBuilt,
      towersLost: runStats.towersLost,
      towersUpgradedToMax: runStats.towersUpgradedToMax,
      highestTowerLevel: runStats.highestTowerLevel,
      wallsBuilt: runStats.wallsBuilt,
      wallsDestroyed: runStats.wallsDestroyed,
      damageDealt: runStats.damageDealt,
      damageTaken: runStats.damageTaken,
      playerHits: runStats.playerHits,
      timeSurvived: runStats.timeSurvived,
    };
    const newRecords = saveEndlessBest(this.levelId, stats);
    const bg = this.add.rectangle(0, 0, W, H, 0x000000, 0.78).setOrigin(0).setInteractive();

    const xpBlockH = this.p(tallyHeight(s));
    const boxW = this.p(440), boxH = this.p(410) + xpBlockH;
    const boxX = W / 2 - boxW / 2, boxY = H / 2 - boxH / 2;
    const items: Phaser.GameObjects.GameObject[] = [bg, journalPanel(this, W / 2, H / 2, boxW, boxH, this.sf)];
    items.push(this.menuText(W / 2, boxY + this.p(32), 'RUN ENDED', 'title', 24, 'lose').setOrigin(0.5));

    const formatTime = (ms: number) => {
      const total = Math.floor(ms / 1000);
      const m = Math.floor(total / 60);
      const sec = total % 60;
      return `${m}m ${sec.toString().padStart(2, '0')}s`;
    };
    const rows: { label: string; value: string; key: keyof RunStatsSnapshot | null }[] = [
      { label: 'Waves cleared',     value: `${stats.wavesCleared}`,           key: 'wavesCleared' },
      { label: 'Bosses defeated',   value: `${stats.bossesKilled}`,           key: 'bossesKilled' },
      { label: 'Time survived',     value: formatTime(stats.timeSurvived),    key: 'timeSurvived' },
      { label: 'Enemies defeated',  value: `${stats.enemiesKilled}`,          key: 'enemiesKilled' },
      { label: 'Damage dealt',      value: `${stats.damageDealt}`,            key: 'damageDealt' },
      { label: 'Damage taken',      value: `${stats.damageTaken}`,            key: 'damageTaken' },
      { label: 'Coins collected',   value: `${stats.coinsCollected}`,         key: 'coinsCollected' },
      { label: 'Coins spent',       value: `${stats.coinsSpent}`,             key: 'coinsSpent' },
      { label: 'Towers built',      value: `${stats.towersBuilt}`,            key: 'towersBuilt' },
      { label: 'Max-tier towers',   value: `${stats.towersUpgradedToMax}`,    key: 'towersUpgradedToMax' },
      { label: 'Highest tower lvl', value: `${stats.highestTowerLevel + 1}`,  key: 'highestTowerLevel' },
      { label: 'Walls built',       value: `${stats.wallsBuilt}`,             key: 'wallsBuilt' },
      { label: 'Walls destroyed',   value: `${stats.wallsDestroyed}`,         key: 'wallsDestroyed' },
    ];
    const leftX = boxX + this.p(44), rightX = boxX + boxW - this.p(44);
    items.push(this.menuRule(W / 2, boxY + this.p(56), boxW - this.p(80)));
    rows.forEach((r, i) => {
      const y = boxY + this.p(72) + i * this.p(18);
      const isRecord = r.key !== null && newRecords.has(r.key);
      items.push(this.menuText(leftX, y, r.label, 'muted', 12).setOrigin(0, 0.5));
      items.push(this.menuText(rightX, y, `${isRecord ? '★ ' : ''}${r.value}`, isRecord ? 'value' : 'label', 12).setOrigin(1, 0.5));
    });

    items.push(...drawRewardTally(this, s, W / 2, boxY + this.p(72 + rows.length * 18), boxW - this.p(88)));

    const recordCount = Array.from(newRecords).length;
    if (recordCount > 0) {
      items.push(this.menuText(W / 2, boxY + boxH - this.p(75), `★  ${recordCount} new personal best${recordCount === 1 ? '' : 's'}`, 'value', 12).setOrigin(0.5));
    }

    items.push(...this.resultButtons(W / 2, boxY + boxH - this.p(38)));
    this.placeResults(items, bg, boxW, boxH);
  }

  shutdown() {
    getEvents(this.game.events).off('tower-tier-unlocked', this.towerUnlock.enqueue);
    this.towerUnlock.clear();
    // Drop any lingering off-screen indicator sprites — they're tied to the
    // GameScene tower/boss instances which don't survive a scene restart.
    for (const [, ind] of this.towerIndicators) { ind.bg.destroy(); ind.ptr.destroy(); }
    this.towerIndicators.clear();
    for (const [, ind] of this.bossIndicators) { ind.bg.destroy(); ind.ptr.destroy(); }
    this.bossIndicators.clear();
    this.upgradePanel?.close();
    getEvents(this.game.events).off('hud', this.onHud);
    getEvents(this.game.events).off('game-end', this.onGameEnd);
    getEvents(this.game.events).off('boss-spawn', this.onBossSpawn);
    getEvents(this.game.events).off('boss-hp', this.onBossHp);
    getEvents(this.game.events).off('boss-died', this.onBossDied);
    getEvents(this.game.events).off('tutorial-finished', this.onTutorialFinished);
    getEvents(this.game.events).off('tutorial-upgrades-unlocked', this.onTutorialUpgradesUnlocked);
    getEvents(this.game.events).off('tutorial-speed-unlocked', this.onTutorialSpeedUnlocked);
    getEvents(this.game.events).off('build-error', this.onBuildError);
    getEvents(this.game.events).off('build-mode', this.onBuildMode);
    getEvents(this.game.events).off('level-up', this.onLevelUp);
    getEvents(this.game.events).off('xp-gained', this.onXpGained);
  }
}
