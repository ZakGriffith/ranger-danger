import { ink, type Brush, type Motion } from './paint';

export function drawKnight(b: Brush, { cycle, attacking, wind, hit }: Motion) {
  const { joint, path, dot, shade } = b;
  b.ctx.scale(.94, .94);
  const stride = attacking ? 0 : Math.sin(cycle);
  const plate = shade(-18,13,'#9d8180','#504254','#282338');
  const brass = shade(-9,12,'#ffe598','#ce7541','#8b3a37');
  for (const side of [1,-1]) {
    joint(side*(11+7*stride),-11-6*Math.max(0,side*Math.cos(cycle))*(attacking?0:1),0,()=>{
      path('M-9 -16 L7 -17 L8 1 L13 6 L12 11 H-9 Z',plate,3);
      path('M-10 -11 L1 -15 L9 -11 L6 -3 L1 1 L-9 -2 Z',brass,2);
      path('M-7 4 L5 2 L9 6 L-7 8 Z','#817284');
    });
  }
  joint(hit*4-wind*3,-38+2*Math.cos(cycle*2)+hit*4,.12*hit,()=>{
    joint(17,-2,.15*stride-.75*wind+.75*hit,()=>{
      path('M-9 -7 L11 -4 L20 6 L16 16 L4 16 Z',plate,2.8);
      path('M9 -26 H15 L18 23 L12 25 Z','#924636',2.8);
      path('M-2 -28 L7 -38 L22 -38 L32 -28 L29 -12 L19 -9 L4 -13 Z',plate,3);
      path('M0 -27 L8 -36 L20 -36 L15 -31 L22 -28 L10 -24 Z','#89727d');
      path('M6 -35 L12 -24 L9 -21 L17 -11 M21 -37 L22 -29 L30 -24',null,2.7,'#ff7637');
      path('M11 -2 L21 1 L21 13 L13 16 L6 11 L6 1 Z',brass,2.5);
    });
    path('M-19 -8 L-32 10 L-42 22 L-31 21 L-34 26 L-15 22 L-11 27 L4 9 Z','#922f37',2.9);
    path('M-25 9 L-35 19 L-23 15 L-29 21 L-12 15 Z','#cf4733');
    path('M-21 -12 L0 -22 L21 -11 L18 7 L11 21 L-16 17 Z',plate,3);
    path('M-7 -6 L10 0 L18 -7 L12 9 L9 6 L5 12 Z','#fc642c',2);
    path('M4 0 L12 2 L7 6 Z','#ffdc55');
    path('M-16 13 L15 11 L14 17 L-18 21 Z',brass,2.3);
    joint(5,-22+2*wind,.07*stride+hit*.12,()=>{
      path('M-10 -15 Q9 -26 18 -10 L21 6 L15 18 L-7 14 L-17 7 L-19 -8 Z',plate,3);
      path('M-15 -9 L-8 -16 L6 -18 L-2 -13 L-7 -6 L-15 -3 Z','#aa8282');
      path('M-13 -1 L10 1 L20 -5 L20 4 L13 14 L3 11 L-1 5 Z',ink,2);
      path('M-6 0 L7 3 L8 7 L0 5 Z M14 2 L19 -2 L17 5 L13 7 Z','#ffc43d');
      path('M5 -15 L10 -19 L15 -12 L12 13 L9 16 L7 -1 Z',brass,2);
      path('M-11 -6 Q-27 -7 -25 -24 Q-38 -13 -30 -2 L-17 6 Z M14 -12 Q23 -13 24 -26 Q32 -14 23 -5 L19 -3 Z',brass,2.6);
      path('M-28 -17 Q-30 -8 -20 -5 L-26 -5 Z M25 -21 L27 -15 L24 -10 Z','#fff4b5');
    });
    joint(-16+hit*10,3,-.15-.2*stride+.44*hit,()=>{
      path('M-20 -11 L-5 -19 L13 -12 L15 5 L3 21 L-10 16 L-18 5 Z',brass,3);
      path('M-16 -9 L-5 -15 L9 -9 L10 4 L2 16 L-8 12 L-14 3 Z',plate,1.7);
      path('M-7 7 L-12 -4 L-6 -1 L-4 -12 L1 -4 L6 -7 L3 4 L1 10 Z','#f55a2c',1.8);
      path('M-6 5 L-4 -3 L-2 3 L2 -1 L0 7 Z','#ffda54');
      for(const [x,y] of [[-15,-11],[8,-11],[2,17]]) dot(x,y,1.6,1.6,'#ffdd7a');
    });
  });
}
