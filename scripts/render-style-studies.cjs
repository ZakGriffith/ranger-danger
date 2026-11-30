// Renders the chrome-language studies: each style's HUD over a live meadow
// frame, the pause menu over the dimmed frame, and a row of button states.
const { createCanvas, loadImage, registerFont } = require('canvas');
const fs = require('fs');
const path = require('path');
const { sprites } = require('./render-hud-studies.cjs');
globalThis.document = { createElement: () => createCanvas(1, 1) };
const FONTS = process.env.FONT_DIR || '/private/tmp/claude-501/-Users-zakgriffith-ranger-danger/19e30c46-a06a-409f-a372-3acab35a1a94/scratchpad/fonts';
registerFont(path.join(FONTS, 'Cinzel.ttf'), { family: 'Cinzel' });
registerFont(path.join(FONTS, 'CinzelDecorative-Bold.ttf'), { family: 'Cinzel Decorative', weight: '700' });
const FRAME = process.argv[2];
const OUT = process.argv[3];

async function main() {
  const { runnerImport } = await import('vite');
  const root = path.resolve(__dirname, '..');
  const config = { root, logLevel: 'error', plugins: [{ name: 'phaser-stub', resolveId: id => id === 'phaser' ? '\0phaser-stub' : null, load: id => id === '\0phaser-stub' ? 'export default {};' : null }] };
  const load = async p => (await runnerImport(p, config)).module;
  const { STYLE_IMPL, drawHud, drawPause, drawButtons } = await load('/scripts/levelmap-studies/styleStudies.ts');
  const sp = await sprites(load);
  const frame = await loadImage(FRAME);
  const S = 2, W = 1024, H = 640;
  const st = { name: 'Ranger', hp: 0.78, money: 130, wave: 2, nodes: 6, waveProgress: 0.45 };
  fs.mkdirSync(OUT, { recursive: true });
  const jpg = (name, c) => fs.writeFileSync(path.join(OUT, name), c.toBuffer('image/jpeg', { quality: 0.88 }));
  for (const id of Object.keys(STYLE_IMPL)) {
    const style = STYLE_IMPL[id];
    const c = createCanvas(W * S, H * S), ctx = c.getContext('2d');
    ctx.drawImage(frame, 0, 0, W * S, H * S);
    ctx.scale(S, S);
    drawHud(ctx, W, H, st, sp, style);
    jpg(`style-${id}-hud.jpg`, c);
    const d = createCanvas(W * S, 200 * S + 8 + 240 * S), dc = d.getContext('2d');
    dc.fillStyle = '#15161c'; dc.fillRect(0, 0, d.width, d.height);
    dc.drawImage(c, 0, 0, W * S, 100 * S, 0, 0, W * S, 200 * S);
    dc.drawImage(c, (W / 2 - 256) * S, (H - 120) * S, 512 * S, 120 * S, 0, 200 * S + 8, 1024 * S, 240 * S);
    jpg(`style-${id}-detail.jpg`, d);

    const p = createCanvas(W * S, H * S), pc = p.getContext('2d');
    pc.drawImage(frame, 0, 0, W * S, H * S);
    pc.scale(S, S);
    drawHud(pc, W, H, st, sp, style);
    drawPause(pc, W, H, style);
    const crop = createCanvas(560 * S, 400 * S + 8 + 80 * S), cc = crop.getContext('2d');
    cc.fillStyle = '#15161c'; cc.fillRect(0, 0, crop.width, crop.height);
    cc.drawImage(p, (W / 2 - 280) * S, (H / 2 - 200) * S, 560 * S, 400 * S, 0, 0, 560 * S, 400 * S);
    cc.drawImage(frame, (W / 2 - 280) * S, 300 * S, 560 * S, 80 * S, 0, 400 * S + 8, 560 * S, 80 * S);
    cc.save(); cc.translate(0, 400 * S + 8); cc.scale(S, S); drawButtons(cc, -30, 40, style); cc.restore();
    jpg(`style-${id}-pause.jpg`, crop);
    console.log(id);
  }
}
main().catch(e => { console.error(e); process.exit(1); });
