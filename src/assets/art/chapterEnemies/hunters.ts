import { ink, type Brush, type Motion } from './paint';

const ice = ['#fffadc', '#adcfd6', '#566985'];
const dusk = ['#78738b', '#45405c', '#2e253d'];
const frost = '#f8f6e3', gold = '#f3b14f';

function paw(b: Brush, m: Motion, cat: boolean, front: boolean, near: boolean) {
  const { path, joint, shade } = b;
  const phase = (m.phase + (front ? 0 : .47) + (near ? .092 : -.092) + 1) % 1;
  const swing = Math.max(0, phase - .24) * Math.PI / .76;
  const step = phase < .24 ? 15 - phase * 125 : -15 * Math.cos(swing) - 6 * Math.sin(2 * swing);
  const x = m.attacking ? (front ? m.hit * (near ? 19 : 6) : 0) + (near ? -3 : 4) : step;
  const y = m.attacking ? (front && near ? -14 * m.hit : 0) : -Math.sin(swing) * (front ? 15 : 12);
  const coat = cat ? ice : dusk;
  const fur = near ? shade(-26, 0, coat[1], coat[2], cat ? '#a3b5c2' : '#332333') : cat ? '#536780' : '#31283e';
  joint(front ? 15 : -23, near ? 0 : -4, 0, () => {
    const knee = (front ? -5 : 8) + x * .36;
    const heel = (front ? -1 : -7) + x * .68;
    path(`M-8 -32 Q-13 -21 ${knee - 5} -15 L${heel - 3} ${y * .6 - 8}
      L${x - 4} ${y - 2} Q${x - 2} ${y + 1} ${x + 8} ${y} Q${x + 9} ${y - 5} ${x + 2} ${y - 6}
      L${heel + 3} ${y * .6 - 10} L${knee + 5} -16 Q12 -24 7 -31 Q-1 -36 -8 -32 Z`, fur, 2.6);
    joint(x, y, 0, () => {
      path('M-4 -4 Q3 -8 7 -4 L9 0 H-3 Z', near ? (cat ? frost : gold) : coat[2], 1.7);
      path('M3 0 L2 -3 M6 0 L5 -2', null, 1, ink);
    });
  });
}

function lynxFace({ path, shade, dot }: Brush) {
  path('M0 -8 L12 -22 L14 -26 L15 -9 L12 -4 Z', '#435673', 2.6);
  path('M-14 -3 L-16 -13 L-20 -24 L-15 -19 L-15 -26 L-10 -17 L-4 -13 Q8 -17 16 -8 L17 -1 L23 5 L19 12 L11 15 L-1 15 L-7 21 L-9 14 L-17 17 L-15 11 L-22 10 Z',
    shade(-14, 18, '#ffffef', '#c9e4e2', '#657896'), 3);
  path('M-14 -16 L-6 -10 L-12 -5 Z', '#394360');
  path('M-9 -13 L-3 -8 L-6 -9 L-4 -6 L-10 -9 M-1 -13 L4 -7 L3 -13 M7 -12 L11 -7 L10 -12', '#647996');
  path('M-15 4 L-8 3 L-14 10 L-6 7 L-8 14 L-3 11 L-5 17', frost);
  path('M-3 -3 L14 1 L6 8 L-5 4 L0 2 Z', '#2a334a');
  path('M2 0 L11 2 Q5 9 2 0', '#1de4ea');
  dot(7, 2, 1, 2, ink);
  path('M1 9 Q7 3 13 5 L20 6 L16 12 L8 12 Z', frost);
  path('M15 4 L23 5 L19 9 L16 8 Z', ink);
  path('M8 12 L15 12 L11 20 Z', '#fffada', 1.6);
  for (const [x,y] of [[-8,0],[-5,6],[-2,8],[-5,10]]) dot(x,y,1.6,1.1,'#4c586f');
}

function jackalFace({ path, shade, dot }: Brush) {
  path('M4 -9 Q9 -25 14 -30 L15 -11 L11 -6 Z', '#57405a', 2.4);
  path('M-13 -3 Q-17 -9 -19 -32 Q-8 -25 -4 -12 L10 -12 L15 -3 L28 1 L26 8 L9 13 L0 12 L-6 17 L-7 11 L-18 13 Z',
    shade(-14, 13, '#8a7890', '#4a405e', '#2d283e'), 2.7);
  path('M-16 -25 L-7 -12 L-12 -6 Z', '#d37562');
  path('M-12 -4 Q-1 -11 11 -11 L15 -6 L-2 -3 L-11 2 Z', gold, 1.6);
  path('M-5 -7 L0 -13 L5 -7 L0 -1 Z', '#ffdf80', 1.5);
  path('M-2 -7 L0 -10 L2 -7 L0 -4 Z', '#26ded0');
  path('M-1 -3 L13 -1 L10 5 L2 3 Z', ink);
  path('M4 -1 L12 0 Q7 6 4 -1', '#7cfff1');
  path('M6 9 Q14 4 23 6 L20 10 L11 12 Z', '#b78163');
  path('M22 0 L29 1 L26 6 L23 6 Z M10 8 L26 6 L20 9 Z', ink);
  path('M16 8 L21 8 L17 14 Z', frost, 1.4);
  dot(-10,1,3.8,4.4,ink); dot(-10,1,2.5,3,gold);
  path('M-11 4 L-7 4 L-9 11 Z', '#48d1ce', 1.2);
}

export function drawHunter(b: Brush, m: Motion, cat: boolean) {
  const { path, dot, joint, shade } = b;
  const { hit, wind, cycle, attacking } = m;
  if (cat) b.ctx.scale(.95, 1.07);
  const coat = cat ? ice : dusk;
  const rise = attacking ? wind * 3 - hit * 4 : -2.5 + Math.cos(cycle * 2) * 2;
  const thrust = hit * 8 - wind * 4;
  paw(b,m,cat,false,false); paw(b,m,cat,true,false);
  joint(-34, rise - 29, Math.sin(cycle) * .24 - .18, () => {
    if (cat) {
      path('M6 4 Q-20 8 -19 -8 Q-13 -11 -9 -6 L5 -6 Z', '#a8c5d4', 2.8);
      path('M-18 -2 Q-23 -10 -15 -10 L-10 -7 L-13 1 Z','#3a455e');
    } else {
      path('M4 -3 Q-8 -7 -14 -17 L-15 -12 L-23 -21 Q-23 -7 -14 1 L-16 4 Q-7 10 6 4 Z', coat[1], 2.6);
      path('M-22 -18 L-15 -10 L-14 -14 L-10 -8 L-16 -4 Z', gold);
    }
  });
  joint(0,rise,0,()=>{
    path(`M-36 -13 Q-47 -38 -29 -42 Q-15 -46 2 -40 L${19+thrust} -47 L${31+thrust} -28 L22 -13 L20 -18 L12 -13 Q-8 -24 -20 -17 L-26 -11 Z`,
      shade(-44,-14,coat[0],coat[1],coat[2]),2.8);
    path('M-36 -32 Q-31 -46 -9 -38 L-21 -36 L-16 -33 Z',coat[0]);
    if (cat) {
      for (const [x,y] of [[-28,-34],[-22,-37],[-20,-30],[-13,-34],[-8,-27],[-3,-36],[2,-31],[8,-35]])
        dot(x,y,2.6,1.8,'#536383',-.45);
    } else {
      path('M-24 -41 L-7 -40 L0 -28 L-9 -32 L-10 -27 Z M-2 -39 L7 -42 L11 -29 Z', '#2e2841');
      path('M-23 -41 L-10 -38 L-6 -34 Z M3 -40 L8 -41 L10 -36 Z', '#c78b57');
    }
  });
  paw(b,m,cat,false,true);
  path('M-32 -32 Q-24 -40 -15 -33 L-18 -25 L-26 -21 Z',shade(-36,-22,coat[1],coat[1],coat[2]));
  if (cat) {
    dot(-27,-30,2,1.4,'#536383'); dot(-22,-26,2.4,1.4,'#536383');
  }
  paw(b,m,cat,true,true);
  joint(16+thrust, rise-34, .06*Math.cos(cycle)-wind*.2+hit*.2,()=>{
    path('M-9 -10 L3 -17 L18 -13 L17 11 L11 15 L8 11 L3 20 L-2 14 L-11 16 L-6 7 L-14 8 L-9 0 L-16 -2 Z',
      shade(-16,18,cat ? frost : '#db9455',cat ? '#cddee3' : '#875049',cat ? '#6483a0' : '#392b44'),2.6);
    if (!cat) {
      path('M-10 -9 L9 7 L17 4 L14 13 L5 14 L-12 -1 Z',gold,2);
      path('M0 9 L7 6 L12 12 L7 21 Z','#36b5b9',2);
      path('M3 10 L7 8 L7 16 Z','#a0fff4');
    } else path('M-14 -2 L-2 0 L-8 9 L5 4 L1 15 L8 9 L5 16 L2 13 L-6 13 L-4 6 L-11 6 Z',frost);
    joint(12,-6+hit*3,hit*.14,()=>cat ? lynxFace(b) : jackalFace(b));
  });
}
