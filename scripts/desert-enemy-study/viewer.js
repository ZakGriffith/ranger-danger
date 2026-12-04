import { desertEnemyFrame, DESERT_ART } from '../../src/assets/art/desertEnemies';
import { drawForestBear, forestBearPose, forestBearOffset, FOREST_BEAR_ART } from '../../src/assets/art/forestEnemies/bear';
import { drawCastleRat } from '../../src/assets/art/castleEnemies/rat';
import { makeIllustratedIroncapFrame } from '../../src/assets/art/ironcap';

const enemyDetails = {
  scorpion: ['Scorpion', 'Tail strike', 'Winds up a directional sting.'],
  boss_scorpion: ['Scorpion broodling', 'Swarm minion', 'A smaller scorpion summoned during boss encounters.'],
  scarab: ['Scarab', 'Brace and charge', 'Braces before a fast, committed charge.'],
  sand_mite: ['Sand mite', 'Swarm attacker', 'A quick crawler that approaches in packs.'],
  cactus_hopper: ['Cactus hopper', 'Hop and needle fan', 'Hops forward, lands, then releases a fan of needles.'],
  dune_strider: ['Dune strider', 'Sidestep and lunge', 'Moves sideways during its windup, then lunges.'],
  sand_wraith: ['Sand wraith', 'Burrowing ambush', 'Marks an emergence point; later levels use quicksand to stage attacks.'],
  temple_guardian: ['Temple guardian', 'Ground slam', 'A heavy slam; Desert Temple adds spreading shockwaves.'],
  sun_mote: ['Sun mote', 'Solar fan', 'A floating solar relic that fires a widening fan of shots.'],
  dune_behemoth: ['Dune Behemoth', 'Quake and shockwaves', 'A heavy desert lizard with a large windup and ground attack.'],
};
const cards = [];
let playing = true;
let elapsed = 0;
let previous = performance.now();
const controls = {
  pause: document.querySelector('#pause'), action: document.querySelector('#action'),
  zoom: document.querySelector('#zoom'), backdrop: document.querySelector('#backdrop'),
};

function card(container, name, role, description, frames, scale, feetY, mini = false, resolution = 3) {
  const article = document.createElement('article'); article.className = 'card';
  const header = document.createElement('header');
  const title = document.createElement('h3'); title.textContent = name;
  const tag = document.createElement('p'); tag.className = 'role'; tag.textContent = role;
  header.append(title, tag);
  const canvas = document.createElement('canvas'); canvas.width = 360; canvas.height = 280;
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `${name}: animated movement and attack preview`);
  const footer = document.createElement('footer'), text = document.createElement('p'), badge = document.createElement('span');
  text.textContent = description; badge.className = 'badge'; badge.textContent = mini ? 'Wave guardian · distinct painted variant' : 'Current game artwork';
  footer.append(text, badge); article.append(header, canvas, footer); document.querySelector(container).append(article);
  cards.push({ canvas, ctx: canvas.getContext('2d'), frames, scale, feetY, resolution });
}

function desertFrames(kind, variant = 'normal') {
  const move = Array.from({ length: 8 }, (_, i) => desertEnemyFrame(kind, i / 8, false, 1, variant, 3));
  const attack = Array.from({ length: 6 }, (_, i) => desertEnemyFrame(kind, i / 6, true, 1, variant, 3));
  if (kind === 'cactus_hopper') {
    for (let i = 0; i < 6; i++) {
      const frame = desertEnemyFrame(kind, i / 5, true, 1, variant, 3);
      const hop = document.createElement('canvas'); hop.width = hop.height = 288;
      hop.getContext('2d').drawImage(frame, 0, -Math.sin(i / 5 * Math.PI) * 36);
      attack.push(hop);
    }
  }
  return { move, attack };
}

function prepare() {
  card('#guardian-grid', 'Ironback Scarab', 'Brace and charge', 'Layered metal armor, reinforced horn, and a slow approach before charging.', desertFrames('scarab', 'ironback'), .8, 75, true);
  card('#guardian-grid', 'Ancient Cactus', 'Hop and needle fan', 'Aged bark, longer thorns, and a wider needle fan.', desertFrames('cactus_hopper', 'ancient'), .8, 75, true);
  card('#guardian-grid', 'Dune Behemoth', 'Quake and shockwaves', 'Thick hide, articulated claws, and raised bony scutes.', desertFrames('dune_behemoth'), .8, 75, true);
  for (const [kind] of DESERT_ART) {
    const [name, role, description] = enemyDetails[kind];
    const scale = kind === 'sand_mite' ? .38 : kind === 'boss_scorpion' ? .4 : .5;
    card('#enemy-grid', name, role, description, desertFrames(kind), scale, kind === 'sand_wraith' ? 79 : 75);
  }
  const bear = (mode, index) => {
    const canvas = document.createElement('canvas'); canvas.width = 288; canvas.height = 192;
    const ctx = canvas.getContext('2d'); ctx.scale(3, 3); ctx.translate(48, 54); ctx.scale(FOREST_BEAR_ART.frameScale, FOREST_BEAR_ART.frameScale);
    const pose = forestBearPose(mode, index); ctx.translate(forestBearOffset(pose), 0); drawForestBear(ctx, pose); return canvas;
  };
  card('#reference-grid', 'Forest bear', 'Existing reference', 'The established forest enemy painting style.', {
    move: Array.from({ length: 16 }, (_, i) => bear('move', i)),
    attack: Array.from({ length: 12 }, (_, i) => bear('attack', i)),
  }, .6, 54);
  const rat = (phase, attack) => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 192;
    const ctx = canvas.getContext('2d'); ctx.scale(3, 3); ctx.translate(32, 51); ctx.scale(.45, .45);
    drawCastleRat(ctx, attack ? 'attack' : 'move', phase, 0); return canvas;
  };
  card('#reference-grid', 'Castle rat', 'Existing reference', 'The approved rat rework, including its layered fur and anatomy.', {
    move: Array.from({ length: 12 }, (_, i) => rat(i / 12, false)), attack: Array.from({ length: 8 }, (_, i) => rat(i / 8, true)),
  }, .45, 51);
  card('#reference-grid', 'Ironcap', 'Existing reference', 'The established golem shading and heavy-body animation.', {
    move: Array.from({ length: 24 }, (_, i) => makeIllustratedIroncapFrame(`move${i}`)),
    attack: Array.from({ length: 24 }, (_, i) => makeIllustratedIroncapFrame(`atk${i}`)),
  }, .55, 76, false, 1);
  document.querySelector('#loading').hidden = true;
}

function paint(time) {
  if (playing) elapsed += Math.max(0, Math.min(.1, (time - previous) / 1000));
  previous = time;
  const cycleAttack = elapsed % 4 >= 2.3;
  const attack = controls.action.value === 'attack' || (controls.action.value === 'cycle' && cycleAttack);
  for (const item of cards) {
    const { ctx, canvas, frames, scale, feetY, resolution } = item;
    const images = attack ? frames.attack : frames.move;
    const phaseTime = attack && controls.action.value === 'cycle' ? elapsed % 4 - 2.3 : elapsed;
    const duration = attack ? 1.1 : .8;
    const frame = images[Math.floor((phaseTime % duration) / duration * images.length)];
    const sand = controls.backdrop.value === 'sand';
    ctx.fillStyle = sand ? '#ad9465' : '#29282e'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = sand ? '#8e795838' : '#39363e'; ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 230); ctx.stroke(); }
    ctx.fillStyle = sand ? '#3b2d3126' : '#08090c45'; ctx.beginPath(); ctx.ellipse(180, 181, 29 * scale * 2, 5 * scale * 2, 0, 0, Math.PI * 2); ctx.fill();
    const maxZoom = 310 / (frame.width / resolution * scale);
    const zoom = Math.min(Number(controls.zoom.value), maxZoom);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(frame, (canvas.width - frame.width / resolution * scale * zoom) / 2, 182 - feetY * scale * zoom, frame.width / resolution * scale * zoom, frame.height / resolution * scale * zoom);
    ctx.fillStyle = sand ? '#3d352b' : '#bbb5a8'; ctx.font = '13px system-ui'; ctx.fillText(attack ? 'Attack' : 'Walk', 18, 218);
    ctx.drawImage(frame, (canvas.width - frame.width / resolution * scale) / 2, 266 - feetY * scale, frame.width / resolution * scale, frame.height / resolution * scale);
    ctx.font = '12px system-ui'; ctx.fillText('1×', 18, 262);
  }
  requestAnimationFrame(paint);
}

controls.pause.addEventListener('click', () => {
  playing = !playing; controls.pause.textContent = playing ? 'Pause' : 'Play'; controls.pause.setAttribute('aria-pressed', String(!playing));
});
try { prepare(); requestAnimationFrame(paint); }
catch (error) { document.querySelector('#loading').hidden = true; const message = document.querySelector('#error'); message.hidden = false; message.textContent = `The preview could not load: ${error.message}`; console.error(error); }
