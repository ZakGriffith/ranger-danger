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
  onButton: INK, onPrimary: '#fff5da', onButtonDisabled: '#776d56',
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

function scallopedPlate(w: number, h: number, inset: number, radius: number): Path2D {
  const path = new Path2D();
  const right = w - inset, bottom = h - inset;
  path.moveTo(inset + radius, inset);
  path.lineTo(right - radius, inset);
  path.arc(right, inset, radius, Math.PI, Math.PI / 2, true);
  path.lineTo(right, bottom - radius);
  path.arc(right, bottom, radius, -Math.PI / 2, -Math.PI, true);
  path.lineTo(inset + radius, bottom);
  path.arc(inset, bottom, radius, 0, -Math.PI / 2, true);
  path.lineTo(inset, inset + radius);
  path.arc(inset, inset, radius, Math.PI / 2, 0, true);
  path.closePath();
  return path;
}

function enamelGrain(ctx: CanvasRenderingContext2D, face: Path2D, w: number, h: number) {
  // The flecks stay in place through hover and selection changes.
  let seed = 1319 + w * 78 + h * 17;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  ctx.save();
  ctx.clip(face);
  for (let i = 0; i < w * h * .35; i++) {
    const x = random() * w, y = random() * h, r = .08 + random() * .6;
    ctx.fillStyle = random() > .48 ? '#ffffff18' : '#29110619';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * .55, random() - .5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawMenuButtonCanvas(w: number, h: number, sf: number, state: MenuButtonState, ornaments = true): HTMLCanvasElement {
  const [canvas, ctx] = canvasOf(w * sf, h * sf);
  ctx.scale(sf, sf);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const primary = state === 'primary' || state === 'primaryHover';
  const hover = state === 'hover' || state === 'primaryHover';
  const selected = state === 'selected';
  const disabled = state === 'disabled';
  const tiny = w < 52 || h < 25;
  const height = h - (tiny ? 1.3 : 2.5), cy = height / 2;
  const radius = tiny ? 2.3 : 5.45;
  const shape = scallopedPlate(w, height, 1, radius);
  const face = scallopedPlate(w, height, 2.95, radius * .94);

  function paint(path: Path2D, fill: string | CanvasGradient | null, stroke?: string, width = .75) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
    if (stroke) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(path); }
  }
  function blend(x: number, ...colors: string[]) {
    const g = ctx.createLinearGradient(0, 0, x, height);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }

  ctx.save();
  ctx.translate(0, tiny ? 1 : 2);
  paint(shape, disabled ? '#aa9e85' : '#674219', disabled ? '#b7a88a' : '#372811', 1.1);
  ctx.restore();
  const metal = blend(w * .8, '#a26621', '#ffe39a', '#bc8134', '#e8bb62', '#895022', '#ffe5a3');
  const outer = disabled ? '#a99c80' : selected ? '#32462d' : hover ? '#714412' : '#392210';
  paint(shape, disabled ? '#b5a98b' : hover ? '#ffd780' : metal, outer, 1.08);

  let enamel: CanvasGradient;
  if (disabled) enamel = blend(0, '#e5dfcb', '#d5cebb');
  else if (selected) enamel = blend(0, '#e1e8c1', '#a5c09a');
  else if (primary) enamel = hover ? blend(0, '#438268', '#286049', '#173e33') : blend(0, '#305e4a', '#174234', '#0c3027');
  else enamel = hover ? blend(0, '#fffbdd', '#ffe6ac') : blend(0, '#fff9e2', '#f5e5bd', '#e9d4a5');
  paint(face, enamel, disabled ? '#b9ae91' : primary ? '#12281e' : '#784919', .92);
  enamelGrain(ctx, face, w, height);
  const trim = disabled ? '#bfb398' : primary ? '#f0cb77' : selected ? '#59734c' : '#b48335';
  if (!tiny) paint(scallopedPlate(w, height, 5, radius * .95), null, trim, .68);

  if (ornaments && !disabled && w >= 140 && h >= 28) {
    for (const side of [1, -1]) {
      ctx.save();
      ctx.translate(side === 1 ? 0 : w, cy);
      ctx.scale(side, 1);
      if (primary && side === -1) {
        ctx.translate(20, 0);
        ctx.scale(-1, 1);
        ctx.shadowColor = '#112415';
        ctx.shadowBlur = sf * .5;
        ctx.shadowOffsetY = .7 * sf;
        paint(new Path2D('M-7 0 H4'), null, '#ffe2a1', 1.55);
        paint(new Path2D('M-1 -4.2 L7 0 L-1 4.2 L1 0Z M-4 -2.7 L-1 0 L-4 2.7 H-7 L-5 0 L-7 -2.7Z'), '#ffdf90', '#fff2bd', .26);
      } else {
        paint(new Path2D('M5 -7 L9 0 L5 7 L2 0 Z'), primary ? '#1b4936' : '#fcf0ca', trim, .84);
        paint(new Path2D('M5 -3 L7 0 L5 3 L3 0 Z'), trim);
        if (!selected && w < 210) {
          paint(new Path2D('M12 0 Q17 -1 22 -5 Q19 0 12 0 M12 0 Q17 1 22 5 Q19 0 12 0'), trim);
          ctx.beginPath();
          ctx.arc(23, 0, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }
  if (selected && !tiny) {
    ctx.translate(16.5, cy);
    paint(new Path2D('M-3.2 0 l2.4 2.4 l4.4 -5.6'), null, '#29462b', 1.9);
  }
  return canvas;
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
