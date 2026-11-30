// Renders the landing page's backgrounds and sprites from the game's own art
// modules into public/landing, so the HTML page matches the scroll in game.
const { createCanvas, registerFont } = require('canvas');
const fs = require('fs');
const path = require('path');
globalThis.document = { createElement: () => createCanvas(1, 1) };
// Cinzel for the share image; the page itself loads the faces from Google Fonts.
const FONTS = process.env.FONT_DIR || '/private/tmp/claude-501/-Users-zakgriffith-ranger-danger/19e30c46-a06a-409f-a372-3acab35a1a94/scratchpad/fonts';
registerFont(path.join(FONTS, 'Cinzel.ttf'), { family: 'Cinzel' });
registerFont(path.join(FONTS, 'CinzelDecorative-Black.ttf'), { family: 'Cinzel Decorative', weight: '900' });
async function main() {
  const { runnerImport } = await import('vite');
  const root = path.resolve(__dirname, '..');
  const config = { root, logLevel: 'error', plugins: [{ name: 'phaser-stub', resolveId: id => id === 'phaser' ? '\0phaser-stub' : null, load: id => id === '\0phaser-stub' ? 'export default {};' : null }] };
  const load = async p => (await runnerImport(p, config)).module;
  const map = await load('/src/assets/art/levelMap.ts');
  const ranger = await load('/src/assets/art/ranger/index.ts');
  const rangerTex = await load('/src/assets/art/ranger/textures.ts');
  const foundry = await load('/src/assets/art/cannonTower/foundry.ts');
  const gun = await load('/src/assets/art/cannonTower/gun.ts');
  const cbase = await load('/src/assets/art/cannonTower/base.ts');
  const out = path.join(root, 'public', 'landing');
  fs.mkdirSync(out, { recursive: true });
  const png = (name, c) => { fs.writeFileSync(path.join(out, name), c.toBuffer('image/png')); console.log(name, c.width, c.height); };
  const jpg = (name, c) => { fs.writeFileSync(path.join(out, name), c.toBuffer('image/jpeg', { quality: 0.86 })); console.log(name, c.width, c.height); };

  const scroll = map.drawScrollFrameCanvas(1920, 1280, 2);
  jpg('scroll.jpg', scroll);
  const sheet = createCanvas(1320, 900);
  sheet.getContext('2d').drawImage(scroll, 300, 200, 1320, 900, 0, 0, 1320, 900);
  jpg('sheet.jpg', sheet);
  png('ribbon.png', map.drawRibbonCanvas(320, 40, 3));
  png('brass.png', map.drawBrassPlateCanvas(220, 54, 3, 'lit'));
  png('brass-hover.png', map.drawBrassPlateCanvas(220, 54, 3, 'hover'));
  png('tag.png', map.drawTagCanvas(170, 190, 3));
  png('tag-wide.png', map.drawTagCanvas(360, 70, 3));

  const rc = createCanvas(rangerTex.RANGER_TEXTURE_WIDTH, rangerTex.RANGER_TEXTURE_HEIGHT), rctx = rc.getContext('2d');
  rctx.translate(rangerTex.RANGER_TEXTURE_WIDTH / 2, rangerTex.RANGER_TEXTURE_FEET);
  ranger.drawRanger(rctx, { view: 'east', angle: 0, phase: 0, run: 0, bob: 0, draw: 0, recoil: 0, loaded: true });
  png('ranger.png', rc);

  const D = 3, W = 90, H = 110, G = 98, tier = 2;
  const cc = createCanvas(W * D, H * D), cctx = cc.getContext('2d');
  cctx.translate(W / 2 * D, G * D); cctx.scale(0.4 * D, 0.4 * D);
  foundry.drawFoundryBase(cctx, tier);
  cctx.translate(0, cbase.CANNON_TOWER_DECK_Y);
  cctx.scale(cbase.CANNON_TOWER_WEAPON_SIZE_MULTIPLIER, cbase.CANNON_TOWER_WEAPON_SIZE_MULTIPLIER);
  gun.drawCannonTowerGun(cctx, tier, .38, 0);
  png('cannon-tower.png', cc);

  // Open Graph share image: the middle of the scroll with the title, ribbon and the two card sprites.
  const og = createCanvas(1200, 630), o = og.getContext('2d');
  o.drawImage(scroll, 0, 136, 1920, 1008, 0, 0, 1200, 630);
  o.textAlign = 'center'; o.textBaseline = 'middle';
  o.font = '900 104px "Cinzel Decorative"';
  o.shadowColor = 'rgba(255,240,200,0.6)'; o.shadowOffsetY = 3; o.fillStyle = '#2b1d12';
  o.fillText('RANGER', 600, 190); o.fillText('DANGER', 600, 292);
  o.shadowColor = 'transparent';
  const ribbon = map.drawRibbonCanvas(360, 44, 3);
  o.drawImage(ribbon, 600 - ribbon.width / 6, 362, ribbon.width / 3, ribbon.height / 3);
  o.font = '700 17px Cinzel'; o.fillStyle = '#f6e7bf'; o.shadowColor = 'rgba(60,10,8,0.9)'; o.shadowOffsetY = 1;
  o.letterSpacing = '5px';
  o.fillText("A RANGER'S TOWER DEFENSE", 602, 385);
  o.shadowColor = 'transparent'; o.letterSpacing = '0px';
  o.imageSmoothingEnabled = false;
  o.drawImage(rc, 70, 260, rc.width * 2.1, rc.height * 2.1);
  o.drawImage(cc, 860, 250, cc.width * 1.05, cc.height * 1.05);
  fs.writeFileSync(path.join(root, 'public', 'og-image.png'), og.toBuffer('image/png'));
  console.log('og-image.png', og.width, og.height);
}
main().catch(e => { console.error(e); process.exit(1); });
