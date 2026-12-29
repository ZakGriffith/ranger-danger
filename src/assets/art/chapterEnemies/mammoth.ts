import { ink, type Brush, type Motion } from './paint';

function leg({ joint, path, shade }: Brush, x: number, step: number, reach: number, far: boolean, hit: number) {
  // Seven planted frames carry the body over a level sole. Lift only on the return.
  const stance = 7 / 12;
  const swing = Math.max(0, (step - stance) / (1 - stance));
  const lift = Math.sin(Math.PI * swing);
  const travel = swing > 0 ? -Math.cos(Math.PI * swing) : 1 - 2 * step / stance;
  const dx = reach * travel + hit * 11, dy = 26 - lift * 7 - hit * 5;
  joint(x, far ? -30 : -26, 0, () => {
    path(`M-9 -5 L9 -6 L${dx+7} ${dy-10} Q${dx+12} ${dy-4} ${dx+7} ${dy-2}
      H${dx-9} L${dx-10} ${dy-5} Z`,
      far ? '#41364b' : shade(0, dy, '#332b41', '#805361', '#503c54'), 2.8);
    joint(dx, dy, 0, () => {
      path('M-10 -5 Q1 -8 9 -5 L8 0 H-9 Z',far ? '#352d3e' : '#493345',1.9);
      path('M-2 0 Q0 -9 3 0 M4 0 Q6 -8 8 0',far ? '#89777b' : '#dec3a2');
    });
  });
}

function tusk({joint,path,shade}: Brush, far: boolean) {
  joint(far ? 6 : -8,far ? 6 : 9,far ? -.25 : .05,()=>{
    path('M0 -6 C7 3 22 6 31 -14 Q33 -1 24 7 Q12 17 -3 6 Z',
      shade(-5,11,'#ffffe6','#fae4b7','#b17b65'),2.4);
    path('M2 -3 Q18 9 29 -7 Q19 12 2 2 Z','#fff9d6');
    path('M-3 -7 L4 -4 L2 9 L-5 8 Z','#b78755',1.8);
  });
}

export function drawMammoth(b: Brush, m: Motion, reach = 12) {
  const { joint, path, dot, shade } = b;
  const { cycle, hit, wind } = m;
  const phase = m.attacking ? .25 : cycle;
  const step = (offset: number) => m.attacking ? .13 + .4 * offset : (m.phase + offset) % 1;
  leg(b, -26, step(.5), reach, true, 0);
  leg(b, 14, step(.25), reach, true, hit * .6);
  const bob = 1.3*Math.cos(phase*2) - wind*2 + hit*3;
  joint(-40,-39+bob,.3*Math.sin(cycle),()=>{
    path('M4 -3 Q-9 0 -8 20',null,3.8);
    path('M-8 15 L-12 23 L-5 26 L-4 18 Z','#6a4653',2);
  });
  leg(b, -24, step(0), reach, false, 0);
  leg(b, 10, step(.75), reach, false, hit);
  joint(-4,-40+bob,.025*Math.sin(cycle)+.06*hit,()=>{
    path('M-41 13 Q-46 -14 -32 -20 Q-21 -27 -14 -32 Q6 -42 22 -29 L30 -9 L26 18 L19 15 L14 25 L10 18 L4 22 L0 16 L-8 21 L-14 17 L-20 24 L-25 17 L-34 22 L-36 13 Z',
      shade(-30,23,'#c68968','#945958','#47334d'),3);
    path('M-38 5 L-34 -6 L-31 10 L-23 2 L-26 14 L-18 8 L-20 19 L-25 14 L-31 17 L-33 10 Z M-4 -3 L0 13 L9 2 L4 17 L0 12 L-8 16 Z','#653f51');
    path('M-38 -10 Q-32 -20 -19 -23 L-13 -30 Q3 -38 15 -31 L1 -20 L-8 -19 L-3 -24 L-19 -15 L-18 -18 Z','#e5a66c');
    path('M-36 -13 L-28 -21 L-20 -21 L-13 -29 Q-4 -37 11 -33 L16 -27 L0 -25 L-6 -19 L-7 -24 L-21 -17 L-22 -14 Z',
      shade(-34,-14,'#fffae5','#c4e6e7','#688eb3'),2);
    for (const [x,y] of [[-32,-7],[-18,-9],[-10,-14],[-2,-8],[-23,0],[-9,3]])
      path(`M${x} ${y} l3 5 l4 -7`,null,1.7,'#d88f6c');
    joint(24+hit*5-wind*4,-3-wind*6+hit*2,.1*Math.sin(phase)-.22*wind-.15*hit,()=>{
      tusk(b,true);
      path('M-6 -18 Q9 -28 19 -14 L21 -3 Q20 18 29 15 Q35 15 33 6 L39 6 Q46 27 29 27 Q17 27 9 15 L-4 18 L-16 2 Z',
        shade(-19,27,'#c48a73','#8c5c65','#533c56'),3);
      path('M17 0 Q13 15 26 23 Q15 20 11 7 M32 9 L32 3 Q37 0 40 4 L40 8 Z','#402e44');
      path('M15 3 l5 -1 M15 9 l6 -2 M18 14 l5 -2 M22 18 l3 -3',null,1.6,'#503649');
      path('M-9 -17 Q-31 -22 -29 -3 L-23 14 L-18 9 L-14 18 L-5 9 L-2 -8 Z',
        shade(-18,15,'#ce805c','#975156','#663e51'),2.6);
      path('M-22 -10 Q-16 -15 -10 -8 L-15 4 L-20 -1 L-21 6 Z','#ed9879');
      path('M-7 -7 L16 -4 L12 5 L3 7 L-4 3 Z',ink);
      path('M1 -2 L12 -1 Q8 8 1 -2','#9df9ff');
      dot(8,1,1.3,2,ink);
      path('M-18 -11 Q-18 -35 5 -31 Q22 -31 25 -11 L20 -13 L22 -7 L10 -10 L14 -4 L1 -7 L-8 2 L-7 -6 L-16 1 Z',
        shade(-31,0,'#efad73','#a86050','#713b43'),2.7);
      path('M-15 -19 Q-10 -33 7 -30 L14 -25 L8 -26 L12 -19 L4 -22 L-2 -16 L0 -23 L-10 -17 L-8 -22 Z','#f3ddc2');
      path('M-10 -25 Q-4 -32 8 -30 L12 -26 L5 -27 L-1 -24 Z', '#e6faff');
      tusk(b,false);
    });
  });
}
