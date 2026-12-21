import Phaser from 'phaser';
import { getRegistry } from '../core/registry';
import { getEvents } from '../core/events';
import { CFG } from '../config';
import { campaignMapPoint, createMistPainter, drawCampaignFogCanvas } from '../assets/art/campaignMap';
import { isStonebridgeStyle, type StonebridgeStyle } from '../terrain/stonebridge';
import { SFX } from '../audio/sfx';
import { computeViewport } from '../viewport';
import {
  previousLevel, campaignPosition, CHAPTER_LABELS, LEVELS, LevelDef, Difficulty, DIFFICULTY_ORDER, DIFFICULTY_LABELS, BIOME_LABELS, BIOME_NOTES,
  MEDAL_COLORS, BIOME_COLORS, loadMedals, totalMedals, hasMedal, isLevelUnlocked, MedalStore, STONEBRIDGE_ID
} from '../levels';
import { isTutorialNeeded, markTutorialDone } from './TutorialScene';
import { drawRangerPortrait } from '../assets/art/ranger/portrait';
import { PlayerProfilePanel } from '../ui/PlayerProfilePanel';
import { menuTexture, menuTextStyle, menuLabelOffset, MENU_ACCENT, INK as MENU_INK, MENU_INSET, drawMenuPanelCanvas, drawMenuButtonCanvas, drawMenuCloseCanvas, drawMenuMedalCanvas, drawMenuRuleCanvas, type MenuButtonState } from '../assets/art/menuChrome';
import {
  MAP_FRAME, INK, PARCHMENT_LIGHT, SHIELD_R, shieldLayout,
  drawScrollFrameCanvas, drawMapInsetCanvas, drawMedalIconCanvas,
  drawCompassCanvas, drawShieldCanvas, drawShieldGlowCanvas, drawEmberGlowCanvas,
  drawMedalCheckCanvas,
} from '../assets/art/levelMap';

/** Testing toggle — when on, every map level is treated as unlocked,
 *  regardless of medals or implementation status. Persisted in localStorage
 *  so it survives reloads. Not exposed in the production build path; the
 *  checkbox is just a small label on the map. */
const TEST_UNLOCK_KEY = 'td_test_unlock_all';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV'];

function loadTestUnlock(): boolean {
  try { return localStorage.getItem(TEST_UNLOCK_KEY) === 'true'; }
  catch { return false; }
}

function saveTestUnlock(v: boolean): void {
  try { localStorage.setItem(TEST_UNLOCK_KEY, v ? 'true' : 'false'); }
  catch { /* private mode — toggle still works in-session */ }
}

/** Gated like GameScene's ?boss= hook: dev build or localhost only. */
function requestedDirectLevel(): { level: LevelDef; diff: Difficulty; bridgeStyle?: StonebridgeStyle } | null {
  const params = new URLSearchParams(window.location.search);
  const level = LEVELS.find(l => l.id === Number(params.get('level')));
  if (!level) return null;
  const hostname = window.location.hostname;
  if (!(import.meta.env.DEV || hostname === 'localhost' || hostname === '127.0.0.1')) return null;
  const diff = params.get('diff') as Difficulty | null;
  const bridge = params.get('bridge');
  return {
    level,
    diff: diff && DIFFICULTY_ORDER.includes(diff) ? diff : 'easy',
    bridgeStyle: level.id === STONEBRIDGE_ID && isStonebridgeStyle(bridge) ? bridge : undefined,
  };
}

export class LevelSelectScene extends Phaser.Scene {
  medalStore!: MedalStore;
  medalCount = 0;
  selectedLevel: LevelDef | null = null;
  selectedDiff: Difficulty | null = null;
  panel: Phaser.GameObjects.Container | null = null;
  panelExtras: Phaser.GameObjects.GameObject[] = [];
  tooltip: Phaser.GameObjects.Container | null = null;
  tooltipTimer?: Phaser.Time.TimerEvent;
  diffButtons: { bg: Phaser.GameObjects.Image; text: Phaser.GameObjects.Text; diff: Difficulty }[] = [];
  testUnlockAll = false;

  /** Unlocked-for-the-UI: wraps the medal-based isLevelUnlocked check
   *  with the testing override that opens every level. */
  private unlockedFor(levelId: number): boolean {
    if (this.testUnlockAll) return true;
    return isLevelUnlocked(this.medalStore, levelId);
  }

  /** Scale factor: all base-resolution (960×640) coordinates get multiplied by this */
  sf = 1;
  /** Scale a value from base resolution to native */
  p(v: number) { return v * this.sf; }
  /** Build a font-size string at the scaled resolution */
  fs(px: number) { return `${Math.round(px * this.sf)}px`; }
  constructor() { super('LevelSelect'); }

  /** Texture keys generated since this create(); each is built once per scene life and replaced on restart. */
  private generated = new Set<string>();
  /** Registers a generated canvas as a texture. A key already built this scene life is reused; one left from an earlier life (the scene restarts on resize) is replaced. */
  canvasTexture(key: string, make: () => HTMLCanvasElement): string {
    if (this.generated.has(key)) return key;
    if (this.textures.exists(key)) this.textures.remove(key);
    this.textures.addCanvas(key, make());
    this.generated.add(key);
    return key;
  }

  private nodePos(level: LevelDef): { x: number; y: number } {
    const { x, y } = campaignMapPoint(level.id);
    return { x: this.p(x), y: this.p(y) };
  }

  create(data: { openProfile?: boolean } = {}) {
    // Resume the intro/menu theme. The HTMLAudioElement is started in
    // main.ts on the first PLAY click; here we just make sure it's
    // playing when returning from a level (where startMission paused it).
    const intro = document.getElementById('introMusic') as HTMLAudioElement | null;
    if (intro && intro.paused) {
      intro.volume = 0.07;
      intro.play().catch(() => {});
    }

    // Compute native display size and decoupled scales (desktop stays identical;
    // mobile fills the device viewport with its own camera zoom + UI scale).
    const vp = computeViewport();

    // Level select is locked to the 3:2 aspect of CFG.width × CFG.height. The
    // level-node coordinates and the map background were painted in that space;
    // stretching the canvas to a phone's portrait/landscape aspect would
    // distort the background and desync nodes from their painted spots. Fit a
    // 3:2 box inside the device viewport — Phaser's FIT mode + the smaller
    // setGameSize gives us natural letterboxing.
    const aspect = CFG.width / CFG.height;
    let nativeW = vp.renderW;
    let nativeH = vp.renderH;
    if (nativeW / nativeH > aspect) {
      // Wider than 3:2 — height-constrained.
      nativeW = Math.round(nativeH * aspect);
    } else {
      // Taller than 3:2 — width-constrained.
      nativeH = Math.round(nativeW / aspect);
    }

    this.scale.scaleMode = Phaser.Scale.ScaleModes.FIT;
    this.scale.setGameSize(nativeW, nativeH);
    this.scale.refresh();

    // Store all three scales in the registry so GameScene and UIScene can use
    // them. GameScene's create() will resize the canvas back to the full
    // viewport when gameplay starts.
    getRegistry(this.game).set('sf', vp.uiScale);
    getRegistry(this.game).set('cameraZoom', vp.cameraZoom);
    getRegistry(this.game).set('uiScale', vp.uiScale);
    getRegistry(this.game).set('isMobile', vp.isMobile);

    // Layout uses the 3:2-fitted canvas, so the legacy min-ratio formula now
    // resolves to native/CFG (ratio is identical on both axes by construction).
    this.sf = nativeW / CFG.width;

    // Re-layout on rotation: this scene has no preserved state, so a restart
    // is the cleanest way to rebuild every node/banner at the new size.
    const onViewportChanged = () => {
      // Only restart while LevelSelect is the active scene.
      if (this.scene.isActive('LevelSelect')) this.scene.restart();
    };
    getEvents(this.game.events).once('viewport-changed', onViewportChanged);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      getEvents(this.game.events).off('viewport-changed', onViewportChanged);
    });

    this.generated.clear();
    this.medalStore = loadMedals();
    this.medalCount = totalMedals(this.medalStore);
    this.testUnlockAll = loadTestUnlock();
    this.selectedLevel = null;
    this.selectedDiff = null;
    this.panel = null;
    this.playerProfile = null;
    this.tooltip = null;

    const W = nativeW;
    const H = nativeH;

    this.add.image(0, 0, this.canvasTexture('level_scroll', () => drawScrollFrameCanvas(W, H, this.sf))).setOrigin(0);
    const fx0 = this.p(MAP_FRAME.x0), fy0 = this.p(MAP_FRAME.y0);
    const fw = this.p(MAP_FRAME.x1 - MAP_FRAME.x0), fh = this.p(MAP_FRAME.y1 - MAP_FRAME.y0);
    this.textures.get('campaign_map').setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.add.image(fx0, fy0, 'campaign_map').setOrigin(0).setDisplaySize(fw, fh);
    const revealed = new Set(LEVELS.filter(level => this.unlockedFor(level.id)).map(level => level.id));
    if (revealed.size < LEVELS.length) {
      const fog = this.canvasTexture('campaign_fog', () =>
        drawCampaignFogCanvas(this.textures.get('campaign_map').getSourceImage() as HTMLImageElement, revealed));
      this.textures.get(fog).setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.add.image(fx0, fy0, fog).setOrigin(0).setDisplaySize(fw, fh);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.addDriftingMist(this.textures.get(fog) as Phaser.Textures.CanvasTexture, fx0, fy0, fw, fh);
      }
    }
    this.add.image(fx0, fy0, this.canvasTexture('level_map_inset', () => drawMapInsetCanvas(this.sf))).setOrigin(0).setDisplaySize(fw, fh);

    this.drawNodes(revealed);

    // Title, written on the scroll's margin
    this.add.text(W / 2, this.p(33), 'CHOOSE YOUR MISSION', menuTextStyle('title', this.fs(15), this.sf)).setOrigin(0.5).setDepth(2);
    this.add.image(W / 2, this.p(46), menuTexture(this, `menu_rule_h_230_${this.sf}`, () => drawMenuRuleCanvas(230, this.sf))).setDisplaySize(this.p(230), this.p(4)).setDepth(2);

    const cardInset = this.p(7);
    const cardY = fy0 + cardInset;
    this.drawPlayerLevelBanner(fx0 + cardInset, cardY);

    // Keep the counter clear of the crown below it and intercept clicks over its padded hit area.
    const tagW = 122, tagH = 22;
    const tagX = fx0 + fw - cardInset - this.p(tagW);
    const centerY = cardY + this.p(tagH / 2);
    this.add.image(tagX, cardY, menuTexture(this, `menu_btn_idle_${tagW}x${tagH}_${this.sf}`, () => drawMenuButtonCanvas(tagW, tagH, this.sf, 'idle')))
      .setOrigin(0).setDisplaySize(this.p(tagW), this.p(tagH)).setDepth(6).setInteractive();
    this.add.image(tagX + this.p(8), centerY, this.canvasTexture('level_medal_icon', () => drawMedalIconCanvas(this.sf)))
      .setOrigin(0, 0.5).setDisplaySize(this.p(14), this.p(16)).setDepth(6);
    this.add.text(tagX + this.p(26), centerY, `Medals  ${this.medalCount} / ${LEVELS.length * 4}`, menuTextStyle('label', this.fs(10.5), this.sf)).setOrigin(0, 0.5).setDepth(6);

    const compassX = this.p(MAP_FRAME.x0 + 42);
    const compassY = this.p(MAP_FRAME.y1 - 34);
    this.add.image(compassX, compassY, this.canvasTexture('level_compass', () => drawCompassCanvas(26, this.sf)))
      .setOrigin(0.5).setDisplaySize(this.p(56), this.p(56)).setDepth(2);
    this.add.text(compassX, compassY - this.p(33), 'N', {
      fontFamily: 'Cinzel, Georgia, serif', fontSize: this.fs(9), fontStyle: 'bold', color: INK,
    }).setOrigin(0.5).setDepth(2);
    this.drawTestUnlockToggle();

    if (data.openProfile) this.openPlayerProfile();
    // A direct launch URL must not restart the mission when a results button returns to the map.
    const direct = data.openProfile === undefined ? requestedDirectLevel() : null;
    if (direct) {
      this.selectedLevel = direct.level;
      this.selectedDiff = direct.diff;
      this.startMission(direct.bridgeStyle);
      return;
    }

    // Launch tutorial for first-time players
    if (isTutorialNeeded()) {
      getRegistry(this.game).set('tutorialActive', true);
      this.scene.launch('Tutorial');
    }
  }

  private addDriftingMist(fog: Phaser.Textures.CanvasTexture, x: number, y: number, w: number, h: number) {
    const mist = this.textures.createCanvas('campaign_mist', fog.width / 2, fog.height / 2)!;
    mist.setFilter(Phaser.Textures.FilterMode.LINEAR);
    const draw = createMistPainter(mist.context, fog.canvas);
    const layer = this.add.image(x, y, mist.key).setOrigin(0).setDisplaySize(w, h);
    const refresh = () => {
      draw(this.time.now / 1000);
      mist.refresh();
    };
    refresh();
    const timer = this.time.addEvent({ delay: 50, loop: true, callback: refresh });
    layer.once(Phaser.GameObjects.Events.DESTROY, () => {
      timer.remove();
      this.textures.remove(mist.key);
    });
  }

  // ---- BIOME ICONS (drawn into the node circle) ----
  drawBiomeIcon(g: Phaser.GameObjects.Graphics, cx: number, cy: number, biome: string) {
    const s = this.sf;
    switch (biome) {
      case 'grasslands':
        g.fillStyle(0x5a3a1a, 1);
        g.fillRect(cx - 2 * s, cy - 1 * s, 4 * s, 8 * s);
        g.fillStyle(0x3a8a2a, 1);
        g.fillCircle(cx, cy - 4 * s, 6 * s);
        g.fillStyle(0x4aaa3a, 1);
        g.fillCircle(cx - 1 * s, cy - 5 * s, 3 * s);
        break;
      case 'forest':
        g.fillStyle(0x3a2010, 1);
        g.fillRect(cx - 4 * s, cy, 3 * s, 7 * s);
        g.fillRect(cx + 2 * s, cy - 1 * s, 3 * s, 7 * s);
        g.fillStyle(0x1a4a18, 1);
        g.fillCircle(cx - 3 * s, cy - 3 * s, 5 * s);
        g.fillCircle(cx + 3 * s, cy - 4 * s, 6 * s);
        g.fillStyle(0x2a6a22, 1);
        g.fillCircle(cx - 2 * s, cy - 4 * s, 3 * s);
        g.fillCircle(cx + 4 * s, cy - 5 * s, 3 * s);
        break;
      case 'river':
        g.lineStyle(3 * s, 0x3a7ac8, 1);
        g.lineBetween(cx - 8 * s, cy - 4 * s, cx - 3 * s, cy - 7 * s);
        g.lineBetween(cx - 3 * s, cy - 7 * s, cx + 3 * s, cy - 1 * s);
        g.lineBetween(cx + 3 * s, cy - 1 * s, cx + 8 * s, cy - 4 * s);
        g.lineStyle(3 * s, 0x4a8ad8, 1);
        g.lineBetween(cx - 8 * s, cy + 3 * s, cx - 3 * s, cy);
        g.lineBetween(cx - 3 * s, cy, cx + 3 * s, cy + 6 * s);
        g.lineBetween(cx + 3 * s, cy + 6 * s, cx + 8 * s, cy + 3 * s);
        g.lineStyle(1 * s, 0x8ac0ff, 0.6);
        g.lineBetween(cx - 6 * s, cy - 5 * s, cx - 2 * s, cy - 8 * s);
        g.lineBetween(cx - 2 * s, cy - 8 * s, cx + 2 * s, cy - 2 * s);
        g.lineBetween(cx + 2 * s, cy - 2 * s, cx + 6 * s, cy - 5 * s);
        break;
      case 'infected':
        g.fillStyle(0x2a1a2a, 1);
        g.fillRect(cx - 4 * s, cy, 3 * s, 7 * s);
        g.fillRect(cx + 2 * s, cy - 1 * s, 3 * s, 7 * s);
        g.fillStyle(0x6a2a6a, 1);
        g.fillCircle(cx - 3 * s, cy - 3 * s, 5 * s);
        g.fillCircle(cx + 3 * s, cy - 4 * s, 6 * s);
        g.fillStyle(0x9a40aa, 1);
        g.fillCircle(cx - 2 * s, cy - 4 * s, 3 * s);
        g.fillCircle(cx + 4 * s, cy - 5 * s, 3 * s);
        break;
      case 'desert':
        g.fillStyle(0xd4a84a, 1);
        g.fillTriangle(cx, cy - 7 * s, cx - 8 * s, cy + 5 * s, cx + 8 * s, cy + 5 * s);
        g.lineStyle(1 * s, 0xb8903a, 1);
        g.lineBetween(cx, cy - 7 * s, cx + 8 * s, cy + 5 * s);
        g.fillStyle(0xc49a3a, 1);
        g.fillTriangle(cx, cy - 7 * s, cx, cy + 5 * s, cx + 8 * s, cy + 5 * s);
        break;
      case 'tundra':
        g.lineStyle(2 * s, 0xc8e8ff, 1);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI;
          g.lineBetween(cx + Math.cos(a) * 7 * s, cy + Math.sin(a) * 7 * s,
                        cx - Math.cos(a) * 7 * s, cy - Math.sin(a) * 7 * s);
        }
        g.fillStyle(0xeaf4ff, 1);
        g.fillCircle(cx, cy, 2 * s);
        break;
      case 'volcanic':
        g.fillStyle(0xd43a1a, 1);
        g.fillTriangle(cx, cy - 8 * s, cx - 6 * s, cy + 5 * s, cx + 6 * s, cy + 5 * s);
        g.fillStyle(0xff8a2a, 1);
        g.fillTriangle(cx, cy - 5 * s, cx - 4 * s, cy + 4 * s, cx + 4 * s, cy + 4 * s);
        g.fillStyle(0xffcc44, 1);
        g.fillTriangle(cx, cy - 2 * s, cx - 2 * s, cy + 3 * s, cx + 2 * s, cy + 3 * s);
        break;
      case 'castle': {
        const stone = 0x8a8a98;
        const stoneDark = 0x5a5a68;
        const gate = 0x2a1a18;
        const flag = 0xd94a4a;
        // Keep — main wall + two side tower-tops + center battlement
        g.fillStyle(stone, 1);
        g.fillRect(cx - 7 * s, cy - 2 * s, 14 * s, 8 * s);
        g.fillRect(cx - 7 * s, cy - 5 * s, 4 * s, 4 * s);
        g.fillRect(cx + 3 * s, cy - 5 * s, 4 * s, 4 * s);
        g.fillRect(cx - 1 * s, cy - 4 * s, 2 * s, 3 * s);
        // Tower window slits
        g.fillStyle(stoneDark, 1);
        g.fillRect(cx - 6 * s, cy - 4 * s, 1 * s, 2 * s);
        g.fillRect(cx + 5 * s, cy - 4 * s, 1 * s, 2 * s);
        // Dark archway gate
        g.fillStyle(gate, 1);
        g.fillRect(cx - 2 * s, cy + 1 * s, 4 * s, 5 * s);
        // Flagpole + red pennant on the left tower
        g.fillStyle(stoneDark, 1);
        g.fillRect(cx - 5 * s, cy - 8 * s, 1 * s, 3 * s);
        g.fillStyle(flag, 1);
        g.fillTriangle(
          cx - 4 * s, cy - 8 * s,
          cx - 4 * s, cy - 6 * s,
          cx - 1 * s, cy - 7 * s
        );
        break;
      }
    }
  }

  // ---- PLAYER LEVEL BANNER ----
  /** Top-left pill showing player level + XP progress toward next.
   *  Mirrors the top-right medal counter so the two HUD pieces balance. */
  private drawPlayerLevelBanner(tagX: number, tagY: number) {
    const progress = getRegistry(this.game).get('playerProgress');
    if (!progress) return;
    const lvl = progress.level;
    const inLvl = progress.xpInCurrentLevel;
    const need = progress.xpToNextLevel;
    const tagW = 168, tagH = 36;
    const tagIdle = menuTexture(this, `menu_btn_idle_${tagW}x${tagH}_${this.sf}`, () => drawMenuButtonCanvas(tagW, tagH, this.sf, 'idle'));
    const tagHover = menuTexture(this, `menu_btn_hover_${tagW}x${tagH}_${this.sf}`, () => drawMenuButtonCanvas(tagW, tagH, this.sf, 'hover'));
    const tag = this.add.image(tagX, tagY, tagIdle).setOrigin(0).setDisplaySize(this.p(tagW), this.p(tagH)).setDepth(2);
    this.add.image(tagX + this.p(20), tagY + this.p(18),
      menuTexture(this, 'ranger_portrait_' + this.sf, () => drawRangerPortrait(this.sf)))
      .setDisplaySize(this.p(32), this.p(32)).setDepth(2);
    this.pointBadge = this.add.text(tagX + this.p(159), tagY + this.p(10), '', {
      ...menuTextStyle('label', this.fs(9), this.sf), color: '#4d3218', backgroundColor: '#edc978',
      padding: { x: this.p(4), y: this.p(1) },
    }).setOrigin(1, .5).setDepth(2);
    this.refreshPointBadge();
    this.add.text(tagX + this.p(40), tagY + this.p(11), `Ranger  ·  Rank ${lvl}`, menuTextStyle('label', this.fs(10.5), this.sf)).setOrigin(0, 0.5).setDepth(2);
    // XP bar inside the tag, ruled in ink
    const g = this.add.graphics().setDepth(2);
    const barX = tagX + this.p(40), barY = tagY + this.p(20), barW = this.p(119), barH = this.p(6);
    g.fillStyle(0x2b1d12, 0.15);
    g.fillRect(barX, barY, barW, barH);
    const pct = Math.max(0, Math.min(1, inLvl / need));
    g.fillStyle(0x5f9a3e, 1);
    g.fillRect(barX, barY, barW * pct, barH);
    g.lineStyle(this.p(0.8), 0x2b1d12, 1);
    g.strokeRect(barX, barY, barW, barH);
    this.add.text(barX + barW, tagY + this.p(30), `${inLvl} / ${need} XP`, menuTextStyle('muted', this.fs(7.5), this.sf)).setOrigin(1, 0.5).setDepth(2);
    // Click tag → open player profile modal. Hover lifts the tag a touch.
    const hit = this.add.rectangle(tagX, tagY, this.p(tagW), this.p(tagH), 0x000000, 0)
      .setOrigin(0, 0)
      .setDepth(3)
      .setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => tag.setTexture(tagHover).setDisplaySize(this.p(tagW), this.p(tagH)));
    hit.on('pointerout', () => tag.setTexture(tagIdle).setDisplaySize(this.p(tagW), this.p(tagH)));
    hit.on('pointerdown', () => this.openPlayerProfile());
  }

  private pointBadge!: Phaser.GameObjects.Text;
  private refreshPointBadge() {
    const count = getRegistry(this.game).get('playerProgress').availablePoints;
    this.pointBadge.setText('+' + count).setVisible(count > 0);
  }

  private playerProfile: PlayerProfilePanel | null = null;
  private openPlayerProfile() {
    if (this.playerProfile) return;
    const resumeTutorial = this.scene.isActive('Tutorial');
    if (resumeTutorial) this.scene.sleep('Tutorial');
    this.playerProfile = new PlayerProfilePanel(this, () => {
      this.playerProfile = null;
      this.refreshPointBadge();
      if (resumeTutorial) this.scene.wake('Tutorial');
    });
  }

  // ---- LEVEL NODES ----
  /** Bottom-left "unlock all (test)" toggle as a wooden tab. Toggles the
   *  test flag in localStorage and restarts the scene to update node states. */
  drawTestUnlockToggle() {
    const x = this.p(12);
    const y = this.scale.height - this.p(20);
    const checkSize = this.p(14);
    const tab = this.devTab('dev_unlock', x, y, 'Unlock all (test)', checkSize + this.p(4), this.testUnlockAll);
    this.add.image(x + this.p(10) + checkSize / 2, y,
      this.canvasTexture(`dev_check_${this.testUnlockAll ? 'on' : 'off'}`, () => drawMedalCheckCanvas(this.testUnlockAll ? '#8a6a1e' : null, this.sf)))
      .setDisplaySize(checkSize, checkSize).setDepth(3);
    tab.hit.on('pointerdown', () => {
      this.testUnlockAll = !this.testUnlockAll;
      saveTestUnlock(this.testUnlockAll);
      SFX.play('click');
      // Turning the toggle ON also ends the tutorial so the tester can
      // jump straight into any unlocked level. The tutorial otherwise
      // walls them off to the Meadow → Easy → Start path.
      if (this.testUnlockAll && getRegistry(this.game).get('tutorialActive')) {
        markTutorialDone();
        getRegistry(this.game).set('tutorialActive', false);
        getRegistry(this.game).set('tutorialStep', null);
        if (this.scene.isActive('Tutorial')) this.scene.stop('Tutorial');
      }
      // Restart so node states re-render against the new
      // unlock predicate. Cheap — LevelSelect has no game state to lose.
      this.scene.restart();
    });

    this.drawDebugGalleryButton(x + tab.width + this.p(8), y);
  }

  private drawDebugGalleryButton(x: number, y: number) {
    const tab = this.devTab('dev_gallery', x, y, 'Debug gallery', 0, false);
    tab.hit.on('pointerdown', () => {
      SFX.play('click');
      if (this.scene.isActive('Tutorial')) this.scene.stop('Tutorial');
      this.scene.start('DebugGallery');
    });
  }

  /** A small ink-ruled tab, anchored at its left edge and vertical centre.
   *  `lead` reserves room after the margin for an icon. */
  private devTab(key: string, x: number, y: number, label: string, lead: number, selected: boolean) {
    const h = this.p(20);
    const textX = x + this.p(10) + lead;
    const text = this.add.text(textX, y, label, menuTextStyle(selected ? 'label' : 'muted', this.fs(10), this.sf)).setOrigin(0, 0.5).setDepth(3);
    const w = textX - x + text.width + this.p(8);
    const bw = Math.round(w / this.sf), bh = Math.round(h / this.sf);
    const keys = {
      idle: menuTexture(this, `menu_btn_idle_${bw}x${bh}_${this.sf}`, () => drawMenuButtonCanvas(bw, bh, this.sf, 'idle')),
      hover: menuTexture(this, `menu_btn_hover_${bw}x${bh}_${this.sf}`, () => drawMenuButtonCanvas(bw, bh, this.sf, 'hover')),
      selected: menuTexture(this, `menu_btn_selected_${bw}x${bh}_${this.sf}`, () => drawMenuButtonCanvas(bw, bh, this.sf, 'selected')),
    };
    const bg = this.add.image(x, y, selected ? keys.selected : keys.idle).setOrigin(0, 0.5).setDisplaySize(w, h).setDepth(2);
    const hit = this.add.rectangle(x, y, w, h, 0x000000, 0).setOrigin(0, 0.5).setInteractive({ useHandCursor: true }).setDepth(4);
    hit.on('pointerover', () => bg.setTexture(keys.hover).setDisplaySize(w, h));
    hit.on('pointerout', () => bg.setTexture(selected ? keys.selected : keys.idle).setDisplaySize(w, h));
    return { hit, width: w };
  }

  drawNodes(revealed: ReadonlySet<number>) {
    const next = LEVELS.find(level => level.implemented && revealed.has(level.id) && !hasMedal(this.medalStore, level.id));
    const isMobile = !!getRegistry(this.game).get('isMobile');
    const markerScale = this.sf * (isMobile ? 1.08 : 1.14);
    const px = (v: number) => markerScale * v;
    for (const level of LEVELS) {
      const unlocked = revealed.has(level.id);
      const medals = this.medalStore[String(level.id)];
      const { x: cx, y: cy } = this.nodePos(level);
      const L = shieldLayout(level.boss);
      const R = px(SHIELD_R * L.scale);
      const ox = cx - px(L.cx), oy = cy - px(L.cy), fw = px(L.w), fh = px(L.h);

      // Heraldic shield marker; boss levels are crowned, the final one burns.
      if (unlocked && level.boss === 'final') {
        const ember = this.add.image(ox, oy, this.canvasTexture('level_ember', () => drawEmberGlowCanvas(markerScale)))
          .setOrigin(0).setDisplaySize(fw, fh).setDepth(2).setAlpha(0.55);
        this.tweens.add({ targets: ember, alpha: 1, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.easeInOut' });
      }
      const key = this.canvasTexture(`level_shield_${level.id}`, () => drawShieldCanvas(level.biome, unlocked, markerScale, level.boss));
      const shield = this.add.image(ox, oy, key).setOrigin(0).setDisplaySize(fw, fh).setDepth(3);
      const lockedAlpha = 0.48;
      if (!unlocked) shield.setAlpha(lockedAlpha);

      // Level name
      const label = this.add.text(cx, cy + R + px(isMobile ? 12 : 10), level.name, {
        fontFamily: 'Cinzel, Georgia, serif', fontSize: Math.round(px(isMobile ? 13.5 : 10.5)), fontStyle: 'bold',
        color: INK,
        stroke: PARCHMENT_LIGHT, strokeThickness: px(isMobile ? 4 : 3),
      }).setOrigin(0.5).setDepth(4).setVisible(unlocked);

      if (unlocked) {
        // Medal dots: inked circles, filled with the medal metal once earned
        const medalDifficulties = DIFFICULTY_ORDER.filter(diff => diff !== 'endless');
        const dotY = cy + R + px(isMobile ? 25 : 21);
        const dotSpacing = px(9);
        const startX = cx - (dotSpacing * (medalDifficulties.length - 1)) / 2;
        const dotG = this.add.graphics().setDepth(4);
        for (let i = 0; i < medalDifficulties.length; i++) {
          const diff = medalDifficulties[i];
          const earned = medals?.[diff] ?? false;
          const mc = MEDAL_COLORS[diff];
          const dx = startX + i * dotSpacing;
          if (earned) {
            dotG.fillStyle(mc.fill, 1);
            dotG.fillCircle(dx, dotY, px(3));
            dotG.lineStyle(px(0.8), 0x2b1d12, 1);
            dotG.strokeCircle(dx, dotY, px(3));
            dotG.fillStyle(0xffffff, 0.5);
            dotG.fillCircle(dx - px(1), dotY - px(1), px(1));
          } else {
            dotG.fillStyle(0xe8d6ac, 0.6);
            dotG.fillCircle(dx, dotY, px(3));
            dotG.lineStyle(px(0.8), 0x2b1d12, 0.7);
            dotG.strokeCircle(dx, dotY, px(3));
          }
        }
      }

      // Give long names their full width without extending the shield over its neighbors.
      const hitW = px(39 * L.scale);
      const hitTop = oy - px(2), hitBottom = cy + R + px(isMobile ? 30 : 25);
      const nameBounds = label.getBounds();
      nameBounds.centerX = hitW / 2;
      nameBounds.y -= hitTop;
      const hitZone = this.add.zone(cx, (hitTop + hitBottom) / 2, hitW, hitBottom - hitTop)
        .setInteractive({
          useHandCursor: unlocked,
          hitArea: new Phaser.Geom.Rectangle(0, 0, hitW, hitBottom - hitTop),
          hitAreaCallback: (area: Phaser.Geom.Rectangle, x: number, y: number) =>
            area.contains(x, y) || (label.visible && nameBounds.contains(x, y)),
        }).setDepth(5);

      hitZone.on('pointerdown', () => {
        // During tutorial, only the Meadow node is clickable
        if (getRegistry(this.game).get('tutorialStep') === 'ls_click_meadow' && level.id !== 1) return;
        if (!unlocked) {
          const prevName = previousLevel(level.id)!.name;
          const requirement = `Complete ${prevName} first`;
          this.showTooltip(cx, cy - R - this.p(14), isMobile ? `${level.name} · ${requirement}` : requirement);
          return;
        }
        if (!level.implemented && !this.testUnlockAll) {
          this.showTooltip(cx, cy - R - this.p(14), 'Coming Soon');
          return;
        }
        SFX.play('select');
        this.openDifficultyPanel(level);
        if (getRegistry(this.game).get('tutorialActive')) {
          getEvents(this.game.events).emit('tutorial-level-clicked', level.id);
        }
      });

      // Hover glow: a gold outline round the shield
      if (unlocked) {
        const glowKey = this.canvasTexture(`level_shield_glow_${level.boss ?? 'plain'}`, () => drawShieldGlowCanvas(markerScale, level.boss));
        const restingGlow = next === level ? 1 : 0;
        const glow = this.add.image(ox, oy, glowKey).setOrigin(0).setDisplaySize(fw, fh).setAlpha(restingGlow).setDepth(2);

        hitZone.on('pointerover', () => {
          SFX.play('hover');
          glow.setAlpha(1);
          this.tweens.add({
            targets: glow, alpha: 0.6, yoyo: true, repeat: -1, duration: 600
          });
        });
        hitZone.on('pointerout', () => {
          this.tweens.killTweensOf(glow);
          glow.setAlpha(restingGlow);
        });
      } else {
        hitZone.on('pointerover', () => {
          shield.setAlpha(0.9);
          label.setVisible(true);
        });
        hitZone.on('pointerout', () => {
          shield.setAlpha(lockedAlpha);
          label.setVisible(false);
        });
      }
    }
  }

  // ---- TOOLTIP ----
  showTooltip(x: number, y: number, text: string) {
    if (this.tooltip) this.tooltip.destroy();
    if (this.tooltipTimer) this.tooltipTimer.destroy();

    const W = this.scale.width;

    const bg = this.add.graphics();
    const t = this.add.text(0, 0, text, {
      fontFamily: 'Cinzel, Georgia, serif', fontSize: this.fs(10), fontStyle: 'bold', color: INK,
    }).setOrigin(0.5);

    const pw = t.width + this.p(16), ph = this.p(24);
    const clampedX = Phaser.Math.Clamp(x, pw / 2 + this.p(8), W - pw / 2 - this.p(8));
    bg.fillStyle(0x000000, 0.3);
    bg.fillRect(-pw / 2 + this.p(1.5), -ph / 2 + this.p(2), pw, ph);
    bg.fillStyle(0xe8d6ac, 1);
    bg.fillRect(-pw / 2, -ph / 2, pw, ph);
    bg.lineStyle(this.p(1), 0x2b1d12, 1);
    bg.strokeRect(-pw / 2, -ph / 2, pw, ph);

    this.tooltip = this.add.container(clampedX, y, [bg, t]).setDepth(100);

    this.tooltip.setAlpha(0);
    this.tweens.add({ targets: this.tooltip, alpha: 1, duration: 150 });

    this.tooltipTimer = this.time.delayedCall(2000, () => {
      if (this.tooltip) {
        this.tweens.add({
          targets: this.tooltip, alpha: 0, duration: 200,
          onComplete: () => { this.tooltip?.destroy(); this.tooltip = null; }
        });
      }
    });
  }

  // ---- DIFFICULTY PANEL ----
  openDifficultyPanel(level: LevelDef) {
    if (this.panel) this.panel.destroy();
    this.selectedLevel = level;
    this.selectedDiff = null;
    this.diffButtons = [];

    const W = this.scale.width;
    const H = this.scale.height;
    const isMobile = !!getRegistry(this.game).get('isMobile');
    // On mobile the panel fills almost the entire canvas vertically so the
    // buttons are tap-friendly. Desktop keeps the original compact size.
    const pw = isMobile ? Math.min(this.p(560), W * 0.92) : this.p(300);
    // Panel height is content-driven: header + button block + start
    // button + small bottom margin. Sized to wrap the contents so we
    // don't leave a big void below the START button when the difficulty
    // count grows. Mobile is capped to 92% of the canvas in case a tiny
    // viewport can't fit the full content height.
    const _btnCount = DIFFICULTY_ORDER.length;
    const _headerH = this.p(isMobile ? 92 : 68);
    const _blockTopGap = isMobile ? this.p(20) : this.p(14);
    const _btnH = isMobile ? this.p(54) : this.p(36);
    const _btnGap = isMobile ? this.p(10) : this.p(6);
    const _btnBlockH = _btnCount * _btnH + (_btnCount - 1) * _btnGap;
    const _gapToStart = isMobile ? this.p(20) : this.p(14);
    const _startBtnH = isMobile ? this.p(56) : this.p(36);
    const _bottomMargin = isMobile ? this.p(24) : this.p(20);
    const phContent = _headerH + _blockTopGap + _btnBlockH + _gapToStart + _startBtnH + _bottomMargin;
    const ph = isMobile ? Math.min(phContent, H * 0.92) : phContent;
    const px = W / 2, py = H / 2;

    // Backdrop
    const backdrop = this.add.rectangle(0, 0, W, H, 0x000000, 0.65)
      .setInteractive();
    backdrop.on('pointerdown', () => {
      if (getRegistry(this.game).get('tutorialActive')) return; // don't close during tutorial
      this.closeDifficultyPanel();
    });

    // Transparent interactive rect sized to the modal box — sits above the
    // backdrop so missed clicks inside the panel (between buttons) don't fall
    // through and close the panel. Clicks outside the modal still hit the
    // backdrop and close it.
    const panelBlocker = this.add.rectangle(0, 0, pw + this.p(6), ph + this.p(6), 0x000000, 0)
      .setInteractive();

    // The panel, title and difficulty rows come from the menu chrome kit,
    // drawn in base units so they scale with the screen like the scroll does.
    const bs = this.sf;
    const inset = MENU_INSET;
    const bw = Math.round(pw / bs), bh = Math.round(ph / bs);
    const shadow = this.add.graphics();
    shadow.fillStyle(0x000000, 0.45);
    shadow.fillRoundedRect(-pw / 2 + this.p(4), -ph / 2 + this.p(6), pw, ph, this.p(7));
    const board = this.add.image(0, 0, menuTexture(this, `menu_panel_neutral_${bw}x${bh}_${bs}`, () => drawMenuPanelCanvas(bw, bh, bs))).setDisplaySize(pw, ph);

    const biome = BIOME_COLORS[level.biome];
    const contentCx = this.p((inset.l - inset.r) / 2);
    const title = this.add.text(contentCx, -ph / 2 + this.p(isMobile ? 40 : 30), level.name, menuTextStyle('title', this.fs(24), bs)).setOrigin(0.5);
    const tag = this.add.text(contentCx, -ph / 2 + this.p(isMobile ? 66 : 50), CHAPTER_LABELS[level.chapter].toUpperCase(), menuTextStyle('muted', this.fs(isMobile ? 12 : 10), bs)).setOrigin(0.5);

    const dividerY = -ph / 2 + this.p(isMobile ? 92 : 68);

    // Difficulty buttons — larger and more spaced on mobile to fill the
    // taller panel and stay tap-friendly.
    const medals = this.medalStore[String(level.id)];
    const btnH = isMobile ? this.p(54) : this.p(36);
    const btnGap = isMobile ? this.p(10) : this.p(6);
    const btnW = isMobile ? Math.min(this.p(460), pw - this.p(40)) : this.p(230);
    // Anchor the button block just below the divider with a consistent
    // gap, so the block never crowds the START button however many
    // difficulties there are.
    const btnCount = DIFFICULTY_ORDER.length;
    const blockTopGap = isMobile ? this.p(20) : this.p(14);
    const btnStartY = dividerY + blockTopGap + btnH / 2;
    const lastBtnBottom = btnStartY + (btnCount - 1) * (btnH + btnGap) + btnH / 2;
    const ruleBw = Math.round(btnW / bs);
    const divider = this.add.image(contentCx, dividerY, menuTexture(this, `menu_rule_h_${ruleBw}_${bs}`, () => drawMenuRuleCanvas(ruleBw, bs))).setDisplaySize(btnW, this.p(4));
    const items: Phaser.GameObjects.GameObject[] = [backdrop, panelBlocker, shadow, board, title, tag, divider];

    const btnBw = Math.round(btnW / bs), btnBh = Math.round(btnH / bs);
    const tabKey = (state: MenuButtonState) => menuTexture(this, `menu_btn_${state}_${btnBw}x${btnBh}_${bs}`, () => drawMenuButtonCanvas(btnBw, btnBh, bs, state));
    const setTab = (btn: { bg: Phaser.GameObjects.Image; text: Phaser.GameObjects.Text; diff: Difficulty }, state: 'idle' | 'hover' | 'selected') => {
      btn.bg.setTexture(tabKey(state)).setDisplaySize(btnW, btnH);
      btn.text.setColor(state === 'selected' ? MENU_ACCENT : MENU_INK);
    };

    for (let i = 0; i < DIFFICULTY_ORDER.length; i++) {
      const diff = DIFFICULTY_ORDER[i];
      const by = btnStartY + i * (btnH + btnGap);

      const btnBg = this.add.image(contentCx, by, tabKey('idle')).setDisplaySize(btnW, btnH);
      const hitRect = this.add.rectangle(contentCx, by, btnW, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });

      const label = this.add.text(contentCx - btnW / 2 + this.p(22), by + this.p(0.5), DIFFICULTY_LABELS[diff], menuTextStyle('onButton', this.fs(isMobile ? 18 : 13), bs)).setOrigin(0, 0.5);
      const btn = { bg: btnBg, text: label, diff };

      hitRect.on('pointerover', () => {
        if (getRegistry(this.game).get('tutorialActive') && diff !== 'easy') return;
        if (this.selectedDiff !== diff) setTab(btn, 'hover');
      });
      hitRect.on('pointerout', () => {
        if (getRegistry(this.game).get('tutorialActive') && diff !== 'easy') return;
        setTab(btn, this.selectedDiff === diff ? 'selected' : 'idle');
      });
      hitRect.on('pointerdown', () => {
        // During tutorial, only Easy is selectable
        if (getRegistry(this.game).get('tutorialActive') && diff !== 'easy') return;
        SFX.play('select');
        this.selectedDiff = diff;
        for (const b of this.diffButtons) setTab(b, b.diff === diff ? 'selected' : 'idle');
        this.updateStartButton();
        if (getRegistry(this.game).get('tutorialActive')) {
          getEvents(this.game.events).emit('tutorial-diff-clicked', diff);
        }
      });

      this.diffButtons.push(btn);
      items.push(btnBg, hitRect, label);

      // Medal mark for an earned difficulty, an empty ring otherwise
      const earned = medals?.[diff] ?? false;
      const chkSize = this.p(isMobile ? 26 : 20);
      const chkKey = menuTexture(this, `menu_medal_${earned ? 'earned' : 'none'}_${bs}`, () => drawMenuMedalCanvas(bs, earned));
      items.push(this.add.image(contentCx + btnW / 2 - this.p(20), by, chkKey).setDisplaySize(chkSize, chkSize));
    }

    // START: disabled until a difficulty is chosen, then the primary button.
    const startBtnW = isMobile ? this.p(220) : this.p(160);
    const startBtnH = isMobile ? this.p(56) : this.p(34);
    const gapToStart = isMobile ? this.p(20) : this.p(14);
    this.startBtnY = lastBtnBottom + gapToStart;
    const sBw = Math.round(startBtnW / bs), sBh = Math.round(startBtnH / bs);
    for (const state of ['primary', 'primaryHover', 'disabled'] as const) menuTexture(this, `menu_btn_${state}_${sBw}x${sBh}_${bs}`, () => drawMenuButtonCanvas(sBw, sBh, bs, state));
    this.startTexKey = (state) => `menu_btn_${state}_${sBw}x${sBh}_${bs}`;
    this.startBtnG = this.add.image(contentCx, this.startBtnY + startBtnH / 2, this.startTexKey('disabled')).setDisplaySize(startBtnW, startBtnH);
    this.startText = this.add.text(contentCx, this.startBtnY + startBtnH / 2 + this.p(0.5), 'START', menuTextStyle('onButtonDisabled', this.fs(isMobile ? 20 : 13), bs)).setOrigin(0.5);
    this.startHit = this.add.rectangle(contentCx, this.startBtnY + startBtnH / 2, startBtnW, startBtnH, 0x000000, 0);
    this.startBtnW = startBtnW;
    this.startBtnH = startBtnH;
    this.startCx = contentCx;
    items.push(this.startBtnG, this.startText, this.startHit);

    // Close button in the top-right corner
    const closeCx = pw / 2 - this.p(isMobile ? 30 : inset.r + 8);
    const closeCy = -ph / 2 + this.p(isMobile ? 36 : inset.t + 10);
    const closeIdle = menuTexture(this, `menu_close_idle_${bs}`, () => drawMenuCloseCanvas(bs, false));
    const closeHover = menuTexture(this, `menu_close_hover_${bs}`, () => drawMenuCloseCanvas(bs, true));
    const clSize = this.p(isMobile ? 34 : 24);
    const closeBtn = this.add.image(closeCx, closeCy, closeIdle).setDisplaySize(clSize, clSize);
    const closeHit = this.add.rectangle(closeCx, closeCy, clSize + this.p(8), clSize + this.p(8), 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    closeHit.on('pointerdown', () => this.closeDifficultyPanel());
    closeHit.on('pointerover', () => closeBtn.setTexture(closeHover).setDisplaySize(clSize, clSize));
    closeHit.on('pointerout', () => closeBtn.setTexture(closeIdle).setDisplaySize(clSize, clSize));
    items.push(closeBtn, closeHit);

    this.panel = this.add.container(px, py, items).setDepth(50);

    // Fade in
    this.panel.setAlpha(0);
    this.tweens.add({ targets: this.panel, alpha: 1, duration: 200 });
  }

  startBtnG: Phaser.GameObjects.Image | null = null;
  startHit: Phaser.GameObjects.Rectangle | null = null;
  startText: Phaser.GameObjects.Text | null = null;
  startTexKey: (state: 'primary' | 'primaryHover' | 'disabled') => string = () => '';
  startBtnY = 0;
  startBtnW = 0;
  startBtnH = 0;
  startCx = 0;

  updateStartButton() {
    if (!this.startBtnG || !this.startHit || !this.startText) return;
    const plate = this.startBtnG;
    const text = this.startText;
    const hit = this.startHit;
    const bw = this.startBtnW, bh = this.startBtnH;
    const isMobile = !!getRegistry(this.game).get('isMobile');
    const show = (state: 'primary' | 'primaryHover' | 'disabled') => {
      plate.setTexture(this.startTexKey(state)).setDisplaySize(bw, bh);
      text.setX(this.startCx + this.p(menuLabelOffset(state, bw / this.sf)));
    };

    if (this.selectedDiff) {
      show('primary');
      text.setStyle(menuTextStyle('onPrimary', this.fs(isMobile ? 20 : 13), this.sf));
      hit.setInteractive({ useHandCursor: true });
      hit.off('pointerdown'); hit.off('pointerover'); hit.off('pointerout');
      hit.on('pointerdown', () => { SFX.play('select'); this.startMission(); });
      hit.on('pointerover', () => show('primaryHover'));
      hit.on('pointerout', () => show('primary'));
    }
  }

  closeDifficultyPanel() {
    if (this.panel) {
      this.tweens.add({
        targets: this.panel, alpha: 0, duration: 150,
        onComplete: () => { this.panel?.destroy(); this.panel = null; }
      });
    }
    for (const obj of this.panelExtras) obj.destroy();
    this.panelExtras = [];
    this.selectedLevel = null;
    this.selectedDiff = null;
    this.diffButtons = [];
    this.startBtnG = null;
    this.startText = null;
    this.startHit = null;
  }

  startMission(bridgeStyle?: StonebridgeStyle) {
    if (!this.selectedLevel || !this.selectedDiff) return;

    // Kick the biome's BGM fetch off NOW, in parallel with world
    // generation. By the time GameScene's warm-up finishes, the buffer
    // is decoded and playBgm() can fire instantly.
    SFX.preloadBgm(this.selectedLevel.biome);

    // Fade out the intro/menu theme via volume tween, then pause so it
    // can resume cleanly when the user returns to the map. GameScene
    // starts the biome track once the world is warm.
    const intro = document.getElementById('introMusic') as HTMLAudioElement | null;
    if (intro) {
      const startVol = intro.volume;
      const startTs = performance.now();
      const dur = 900;
      const tick = () => {
        const t = Math.min(1, (performance.now() - startTs) / dur);
        intro.volume = startVol * (1 - t);
        if (t < 1) requestAnimationFrame(tick);
        else { intro.pause(); intro.volume = startVol; intro.currentTime = 0; }
      };
      requestAnimationFrame(tick);
    }

    const overlay = document.getElementById('overlay');
    if (overlay) {
      const lvl = this.selectedLevel;
      const setText = (id: string, text: string) => { const el = document.getElementById(id); if (el) el.textContent = text; };
      setText('loadEntry', `Field journal \u00b7 Entry ${ROMAN[campaignPosition(lvl.id) - 1] ?? String(campaignPosition(lvl.id))}`);
      setText('loadName', lvl.name);
      setText('loadSub', `${DIFFICULTY_LABELS[this.selectedDiff]} \u00b7 ${BIOME_LABELS[lvl.biome]}`);
      setText('loadNotes', lvl.notes ?? BIOME_NOTES[lvl.biome]);
      overlay.classList.add('loading');
      overlay.classList.remove('hidden');
    }

    // Keep native resolution — GameScene zooms its camera, UIScene scales its elements

    const levelId = this.selectedLevel.id;
    const difficulty = this.selectedDiff;
    requestAnimationFrame(() => {
      this.scene.start('Game', { levelId, difficulty, bridgeStyle });
      this.scene.launch('UI', { levelId, difficulty });
    });
  }
}
