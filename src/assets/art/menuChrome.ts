import Phaser from 'phaser';

export type MenuMood = 'neutral' | 'win' | 'lose';
export type MenuButtonState = 'idle' | 'hover' | 'primary' | 'primaryHover' | 'disabled' | 'selected';
export type MenuTextKind = 'title' | 'label' | 'value' | 'muted' | 'onButton' | 'onPrimary' | 'onButtonDisabled';

export const JOURNAL_MARGIN = 22;
export const MENU_FONT = 'Georgia, Times New Roman, serif';
export const INK = '#302d24';
export const MENU_ACCENT = '#435c3c';
const PALETTE: Record<MenuTextKind, string> = {
  title: INK, label: INK, value: MENU_ACCENT, muted: '#807760',
  onButton: INK, onPrimary: '#fff5da', onButtonDisabled: '#a09a87',
};

export function menuTextStyle(kind: MenuTextKind, fontSize: string | number, sf: number, mood: MenuMood = 'neutral'): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: kind === 'title' ? MENU_FONT : 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
    fontSize,
    color: kind === 'title' && mood === 'lose' ? '#79483e' : PALETTE[kind],
    fontStyle: kind === 'label' || kind === 'onButton' || kind === 'onPrimary' ? 'bold' : 'normal',
    letterSpacing: kind === 'title' ? 0.2 * sf : 0,
  };
}

export function menuButtonTextKind(state: MenuButtonState): MenuTextKind {
  return state === 'disabled' ? 'onButtonDisabled' : state === 'primary' || state === 'primaryHover' ? 'onPrimary' : 'onButton';
}

export function menuLabelOffset(state: MenuButtonState, width: number): number {
  return width >= 100 && (state === 'primary' || state === 'primaryHover') ? -5 : 0;
}

function canvasOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')!];
}

function round(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}

function gradient(ctx: CanvasRenderingContext2D, y: number, h: number, top: string, bottom: string) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  return g;
}

// The binding sits outside the content box. Slice the 2x study around its
// brass corners, bookmark and victory laurels so they never stretch with the page.
export function journalPanel(
  scene: Phaser.Scene, cx: number, cy: number, w: number, h: number, sf: number, victory = false,
) {
  const width = Math.round(w + 2 * JOURNAL_MARGIN * sf);
  const height = Math.round(h + 2 * JOURNAL_MARGIN * sf);
  const source = victory ? 'journal_victory' : 'journal';
  const key = menuTexture(scene, `${source}_${width}x${height}_${sf}`, () => {
    const art = scene.textures.get(source).getSourceImage() as HTMLImageElement;
    const [canvas, ctx] = canvasOf(width, height);
    const sx = [0, 120, art.width - 192, art.width];
    const sy = [0, 192, art.height - 120, art.height];
    const dx = [0, Math.round(60 * sf), width - Math.round(96 * sf), width];
    const dy = [0, Math.round(96 * sf), height - Math.round(60 * sf), height];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.drawImage(art,
          sx[col], sy[row], sx[col + 1] - sx[col], sy[row + 1] - sy[row],
          dx[col], dy[row], dx[col + 1] - dx[col], dy[row + 1] - dy[row]);
      }
    }
    return canvas;
  });
  return scene.add.image(cx, cy, key);
}

export function journalCard(scene: Phaser.Scene, w: number, h: number, sf: number): string {
  return menuTexture(scene, `menu_card_${w}x${h}_${sf}`, () => {
    const [canvas, ctx] = canvasOf(w * sf, h * sf);
    const paper = scene.textures.get('journal_paper').getSourceImage() as HTMLImageElement;
    ctx.scale(sf, sf);
    round(ctx, .5, .5, w - 1, h - 1, 4);
    ctx.clip();
    ctx.drawImage(paper, 0, 0, w, h);
    ctx.strokeStyle = '#ae8956';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    return canvas;
  });
}

export function drawMenuButtonCanvas(w: number, h: number, sf: number, state: MenuButtonState): HTMLCanvasElement {
  const [c, ctx] = canvasOf(w * sf, h * sf);
  ctx.scale(sf, sf);
  const primary = state === 'primary' || state === 'primaryHover';
  const hover = state === 'hover' || state === 'primaryHover';
  const selected = state === 'selected';
  const disabled = state === 'disabled';
  round(ctx, 0.75, 0.75, w - 1.5, h - 1.5, 4);
  ctx.fillStyle = primary
    ? gradient(ctx, 0, h, hover ? '#61764c' : '#526844', hover ? '#435b39' : '#354d30')
    : selected ? '#e2e8d6' : disabled ? '#e8e3d4' : hover ? '#f4eedc' : '#faf5e6';
  ctx.fill(); ctx.lineWidth = 1;
  ctx.strokeStyle = primary ? '#33482d' : selected ? '#83936b' : disabled ? '#d4cdbb' : '#c5b99a'; ctx.stroke();
  if (selected) {
    ctx.save(); ctx.clip(); ctx.fillStyle = MENU_ACCENT; ctx.fillRect(0, 0, 4, h); ctx.restore();
  }
  if (primary) {
    ctx.strokeStyle = 'rgba(255,255,220,0.18)'; ctx.beginPath(); ctx.moveTo(5, 2.5); ctx.lineTo(w - 5, 2.5); ctx.stroke();
  }
  if (primary && w >= 100) {
    ctx.strokeStyle = '#e3e9cf'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(w - 18, h / 2); ctx.lineTo(w - 11, h / 2);
    ctx.moveTo(w - 14, h / 2 - 3); ctx.lineTo(w - 11, h / 2); ctx.lineTo(w - 14, h / 2 + 3); ctx.stroke();
  }
  return c;
}

export function drawTutorialArrowCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = canvasOf(128, 128);
  ctx.scale(4, 4);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, 3); ctx.lineTo(22, 3); ctx.lineTo(22, 13);
  ctx.lineTo(29, 12); ctx.lineTo(16, 29); ctx.lineTo(3, 12); ctx.lineTo(10, 13);
  ctx.closePath();
  ctx.fillStyle = gradient(ctx, 3, 28, '#fff2a4', '#ffb42c');
  ctx.fill();
  ctx.strokeStyle = '#382214'; ctx.lineWidth = 3; ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(16, 5); ctx.lineTo(20.5, 5); ctx.lineTo(20.5, 15);
  ctx.lineTo(25.5, 14); ctx.lineTo(16, 26.5);
  ctx.fillStyle = '#db801c'; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, 5.5); ctx.lineTo(12, 15); ctx.lineTo(7.5, 14.5); ctx.lineTo(15.5, 25);
  ctx.strokeStyle = '#fffbd5'; ctx.lineWidth = 1.8; ctx.stroke();
  return canvas;
}

export function drawMenuCloseCanvas(sf: number, hover: boolean): HTMLCanvasElement {
  const [c, ctx] = canvasOf(24 * sf, 24 * sf); ctx.scale(sf, sf);
  if (hover) { round(ctx, 1, 1, 22, 22, 5); ctx.fillStyle = '#e4dbc4'; ctx.fill(); }
  ctx.strokeStyle = hover ? INK : '#8a8069'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(16, 16); ctx.moveTo(16, 8); ctx.lineTo(8, 16); ctx.stroke();
  return c;
}

export function drawMenuMedalCanvas(sf: number, earned: boolean): HTMLCanvasElement {
  const [c, ctx] = canvasOf(20 * sf, 20 * sf); ctx.scale(sf, sf);
  ctx.beginPath(); ctx.arc(10, 10, 7, 0, Math.PI * 2);
  ctx.fillStyle = earned ? gradient(ctx, 3, 14, '#ddc687', '#a48240') : '#ebe5d4'; ctx.fill();
  ctx.strokeStyle = earned ? '#96773c' : '#c9bea2'; ctx.lineWidth = 0.8; ctx.stroke();
  if (earned) {
    ctx.strokeStyle = '#584822'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(6.5, 10); ctx.lineTo(9, 12.5); ctx.lineTo(13.5, 7.5); ctx.stroke();
  }
  return c;
}

export function drawMenuRankCanvas(r: number, sf: number): HTMLCanvasElement {
  const [c, ctx] = canvasOf((r * 2 + 4) * sf, (r * 2 + 4) * sf); ctx.scale(sf, sf);
  ctx.beginPath(); ctx.arc(r + 2, r + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = gradient(ctx, 2, r * 2, '#eadcb3', '#c8b072'); ctx.fill();
  ctx.strokeStyle = '#a48b52'; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath(); ctx.arc(r + 2, r + 2, r - 4, 0, Math.PI * 2); ctx.strokeStyle = '#f7edcf'; ctx.stroke();
  return c;
}

export function drawMenuProgressCanvas(w: number, h: number, sf: number, progress: number): HTMLCanvasElement {
  const [c, ctx] = canvasOf(w * sf, h * sf); ctx.scale(sf, sf);
  round(ctx, 0, 0, w, h, h / 2); ctx.fillStyle = '#dbd4be'; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = gradient(ctx, 0, h, '#738453', '#4a633e'); ctx.fillRect(0, 0, w * progress, h); ctx.restore();
  return c;
}

export function drawMenuRuleCanvas(w: number, sf: number, light = false): HTMLCanvasElement {
  const [c, ctx] = canvasOf(w * sf, 4 * sf); ctx.scale(sf, sf);
  ctx.strokeStyle = light ? '#dfd7c1' : '#cfc3a6'; ctx.lineWidth = light ? 0.6 : 0.8;
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(w, 2); ctx.stroke();
  return c;
}

export function menuTexture(scene: Phaser.Scene, key: string, make: () => HTMLCanvasElement): string {
  // The game uses nearest-neighbor sprites; journal curves need their own smooth sampling.
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make())!.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return key;
}
