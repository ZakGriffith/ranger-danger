import Phaser from 'phaser';

export type MenuMood = 'neutral' | 'win' | 'lose';
export type MenuButtonState = 'idle' | 'hover' | 'primary' | 'primaryHover' | 'disabled' | 'selected';
export type MenuTextKind = 'title' | 'label' | 'value' | 'muted' | 'onButton' | 'onPrimary' | 'onButtonDisabled';

export const MENU_INSET = { l: 28, t: 16, r: 16, b: 16 };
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

function paper(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, mood: MenuMood) {
  round(ctx, x, y, w, h, 4);
  ctx.fillStyle = gradient(ctx, y, h, mood === 'win' ? '#fff9e4' : '#fbf6e6', '#eee6cf'); ctx.fill();
  ctx.strokeStyle = '#d5c9a9'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.save(); ctx.clip();
  const fold = ctx.createLinearGradient(x, 0, x + 18, 0);
  fold.addColorStop(0, 'rgba(83,69,40,0.12)'); fold.addColorStop(1, 'rgba(83,69,40,0)');
  ctx.fillStyle = fold; ctx.fillRect(x, y, 18, h);
  if (mood === 'lose') {
    ctx.fillStyle = gradient(ctx, y, 75, 'rgba(141,71,54,0.08)', 'rgba(141,71,54,0)'); ctx.fillRect(x, y, w, 75);
  }
  ctx.restore();
}

export function drawMenuPanelCanvas(w: number, h: number, sf: number, mood: MenuMood = 'neutral', variant: 'panel' | 'card' = 'panel'): HTMLCanvasElement {
  const [c, ctx] = canvasOf(w * sf, h * sf);
  ctx.scale(sf, sf);
  if (variant === 'card') {
    paper(ctx, 0.5, 0.5, w - 1, h - 1, mood);
    return c;
  }
  round(ctx, 1, 1, w - 2, h - 2, 7);
  ctx.fillStyle = gradient(ctx, 0, h, '#62704c', '#39452f'); ctx.fill();
  ctx.strokeStyle = '#2c3525'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.save(); ctx.clip();
  for (let y = 3; y < h; y += 3) {
    ctx.fillStyle = 'rgba(255,255,232,0.035)'; ctx.fillRect(0, y, w, 0.5);
  }
  for (let x = 2; x < w; x += 4) {
    ctx.fillStyle = 'rgba(0,0,0,0.035)'; ctx.fillRect(x, 0, 0.5, h);
  }
  ctx.fillStyle = gradient(ctx, 0, h, '#65513a', '#3d3025'); ctx.fillRect(0, 0, 15, h);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(13, 0, 3, h);
  ctx.setLineDash([2, 3]); ctx.strokeStyle = '#9d8762'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(5, 8); ctx.lineTo(5, h - 8); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  round(ctx, 20, 10, w - 27, h - 16, 4); ctx.fillStyle = '#b7ab8c'; ctx.fill();
  round(ctx, 20, 9, w - 28, h - 17, 4); ctx.fillStyle = '#e0d8c0'; ctx.fill();
  paper(ctx, 20, 7, w - 30, h - 18, mood);
  ctx.fillStyle = '#753f3d'; ctx.beginPath();
  ctx.moveTo(w - 57, 7); ctx.lineTo(w - 45, 7); ctx.lineTo(w - 45, 25);
  ctx.lineTo(w - 51, 21); ctx.lineTo(w - 57, 25); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,231,196,0.22)'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(w - 54, 8); ctx.lineTo(w - 54, 19); ctx.stroke();
  return c;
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
