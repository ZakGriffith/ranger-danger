import { HUD_FONT } from './equipmentChrome';

export const BANNER_W = 344;
export const BANNER_H = 88;
export const CREST_X = 67;

export function drawTowerBanner(name: string, tier: 2 | 3) {
  const canvas = document.createElement('canvas');
  canvas.width = BANNER_W * 3;
  canvas.height = BANNER_H * 3;
  const c = canvas.getContext('2d')!;
  c.scale(3, 3);
  c.translate(0, BANNER_H / 2);
  c.lineJoin = 'round';
  const ink = '#281711';
  function band(top: number, bottom: number, ...colors: string[]) {
    const fill = c.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  }
  const gilt = band(-32, 32, '#fff2ae', '#d99738', '#fff1a5', '#bd7224', '#fbd67c', '#945021');
  function shape(path: string, fill: string | CanvasGradient, stroke = ink, width = 1.6) {
    const p = new Path2D(path);
    c.fillStyle = fill;
    c.fill(p);
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(p);
  }

  // Folded ends sit behind the enamel face.
  for (const side of [1, -1]) {
    c.save();
    if (side < 0) { c.translate(BANNER_W, 0); c.scale(-1, 1); }
    shape('M44 -15 Q24 -10 3 -18 L14 4 L3 24 Q25 31 48 23 Z',
      band(-18, 27, '#da6243', '#9c3529', '#741c20', '#ad4030'));
    shape('M31 -12 L47 -21 V23 L25 27 Z', '#551b1c');
    shape('M5 -16 Q19 -10 33 -12 L33 -10 Q19 -8 6 -14 Z M6 23 L7 21 Q18 25 26 24 L25 26 Q16 26 6 23 Z', gilt, '#79361d', .5);
    c.restore();
  }
  const face = 'M38 -28 H298 Q298 -19 311 -18 V-10 L321 0 L311 10 V18 Q298 19 298 28 H38 Z';
  c.save(); c.translate(0, 3); shape(face, '#653618'); c.restore();
  shape(face, gilt, ink, 2);
  shape('M42 -24 H295 Q297 -17 307 -15 V-8 L315 0 L307 8 V15 Q297 17 295 24 H42 Z',
    band(-24, 24, '#425239', '#223c30', '#162f26', '#13241f'), '#643619', 1.5);
  shape('M101 -22 H294 Q296 -14 305 -13 V-7 L312 0 L305 7 V13 Q296 14 294 22 H101 Z',
    'transparent', '#ae8c47', .65);
  shape('M294 0 L300 -6 L306 0 L300 6 Z', gilt, ink, 1);
  shape('M297 0 L300 -4 L303 0 L300 4 Z', '#a63a26', '#ffca6a', .8);

  c.save();
  c.translate(CREST_X, 0);
  const light = c.createRadialGradient(-6, -4, 3, 0, 0, 35);
  light.addColorStop(0, '#ffe798'); light.addColorStop(.66, '#c78127'); light.addColorStop(1, '#623016');
  for (const [radius, fill, edge] of [[39, gilt, ink], [35, '#75401b', '#ffdc82'], [32, light, ink]] as const) {
    c.fillStyle = fill; c.strokeStyle = edge; c.lineWidth = radius === 39 ? 2 : 1.2;
    c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  for (let i = 0; i < 16; i++) {
    c.rotate(Math.PI / 8);
    shape('M0 -32 L5 -31 L0 -9 Z', '#ffea903d', 'transparent');
  }
  for (const side of [-1, 1]) {
    c.save(); c.scale(side, 1);
    for (let i = 0; i < 5; i++) {
      c.rotate(-.255);
      shape('M6 37 Q14 31 21 33 Q17 38 6 37 Z', gilt, '#623018', .9);
    }
    c.restore();
  }
  shape('M-15 -41 L-7 -36 L0 -43 L7 -36 L15 -41 L11 -31 Q0 -34 -11 -31 Z', gilt, ink, 1.4);
  shape('M-4 37 L0 33 L4 37 L0 41 Z', '#b72f1d', '#f6c568', 1);
  c.restore();

  c.textAlign = 'center';
  c.shadowColor = '#100e0c'; c.shadowOffsetY = 4;
  c.font = 'bold 17px ' + HUD_FONT;
  c.fillStyle = '#fff1c6';
  c.fillText(name.toUpperCase() + ' TOWER', 199, -2, 172);
  c.fillStyle = '#ffdc7e';
  c.font = 'bold 12px ' + HUD_FONT;
  const label = tier === 3 ? 'TIER III UNLOCKED' : 'TIER II UNLOCKED';
  c.fillText(label, 199, 15);
  c.shadowOffsetY = 0;
  for (const dir of [-1, 1]) {
    c.save(); c.translate(199, 11); c.scale(dir, 1);
    const end = c.measureText(label).width / 2 + 6;
    shape(`M${end} 0 L81 -1 L85 -3 L89 0 L85 3 L81 1 Z`, gilt, 'transparent');
    c.restore();
  }
  return canvas;
}
