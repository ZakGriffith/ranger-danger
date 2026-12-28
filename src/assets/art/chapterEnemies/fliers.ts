import { ink, type Brush, type Motion } from './paint';

function mothWing(b: Brush, near: boolean, beat: number) {
  const { ctx, path, dot, shade } = b;
  ctx.save();
  ctx.transform(near ? 1 : .65, near ? -.36 : .28, near ? .17 : -.68, .52 + beat * .43, 0, 0);
  path('M-5 -4 Q-36 -19 -44 5 Q-48 18 -39 17 L-43 24 L-33 22 Q-35 43 -45 36 Q-41 48 -31 37 L-20 19 Q-7 20 0 5 Z',
    shade(-7,30,'#96578d','#6a416e','#302b47'),2.8);
  path('M-36 13 Q-23 10 -13 2 L-24 13 L-34 17 Z', '#ee967d');
  dot(-23,12,4,4,'#312139'); dot(-23,12,2.5,2.5,'#f8ca83');
  path('M1 5 Q-6 -39 -45 -47 Q-60 -50 -51 -26 L-54 -24 Q-49 -4 -41 -8 L-42 -3 Q-32 5 -27 0 L-27 4 Q-16 9 1 5 Z',
    shade(-47,6,'#ffba7c',near?'#d86e72':'#994867','#654078'),3);
  path('M-48 -44 Q-42 -30 -46 -21 L-34 -28 Q-27 -11 -14 -10 Q-26 -8 -33 -3 L-40 -5 L-37 -10 L-46 -10 L-52 -22 L-49 -24 Z','#542c55');
  path('M-44 -42 Q-19 -30 -9 -12 L-27 -26 L-24 -20 Z','#ffdc91');
  path('M-3 0 Q-20 -24 -47 -33 M-5 2 Q-26 -8 -40 -12 M-8 3 L-30 1',null,1.4,'#773453');
  dot(-32,-20,11,12,ink,-.42); dot(-32,-20,8,9,'#efd582',-.4);
  dot(-31,-20,6,7,'#51254f',-.4); dot(-31,-20,3,4.8,'#d1f984',-.4);
  dot(-33,-22,1.3,2,'#fff9bd');
  for(const [x,y] of [[-47,-31],[-47,-23],[-43,-15],[-37,-8],[-28,-4]]) dot(x,y,1.8,2.5,'#fab779',-.3);
  ctx.restore();
}

export function drawMoth(b: Brush, { cycle, hit, wind }: Motion) {
  const { joint, path, dot, shade } = b;
  const beat = Math.sin(cycle);
  joint(6+hit*10-wind*5,2+Math.cos(cycle)*3+hit*5,-.08+.24*hit,()=>{
    mothWing(b,false,Math.sin(cycle+.25));
    path('M13 0 Q-5 -11 -34 7 Q-23 16 -7 12 L9 8 Z',shade(-6,14,'#c78489','#904d78','#4b3156'),2.8);
    path('M-26 5 L-22 10 M-17 2 L-13 10 M-8 0 L-4 9',null,3,'#eda478');
    path('M-4 3 L-2 17 L-8 22 M6 3 L9 14 L6 20 M11 3 L19 11 L17 18',null,2.3);
    mothWing(b,true,beat);
    path('M11 -5 Q7 -23 22 -29 M16 -4 Q22 -20 36 -15',null,2);
    path('M11 -6 Q14 -19 24 -22 L22 -17 L16 -16 M18 -7 L30 -15 L29 -10 Z','#d6df83',1.7);
    path('M-7 6 L-13 -2 L-8 -3 L-12 -11 L-4 -10 L1 -18 L5 -12 L12 -15 L15 -6 Q30 -2 25 8 L17 14 L7 10 L0 14 Z',
      shade(-15,13,'#ffdd91','#ae6071','#522e55'),2.7);
    path('M4 -4 Q16 -8 26 1 L21 10 L10 9 L6 3 Z','#3f2444',2);
    dot(14,2,4.6,5.5,'#d8fc79'); dot(15,1,1.8,3.4,'#543654'); dot(23,3,1.8,3,'#edff8f');
    path('M11 10 Q17 14 13 18 M22 9 L21 16 L18 11','#ffe9b6',1.8);
    for(const [x,y,r] of [[-9,-6,5],[-3,-11,3],[-4,4,4],[3,-7,2.4]]) {
      dot(x,y,r+1.5,r+1.5,'#42283e'); dot(x,y,r,r,'#9bbf4e'); dot(x-1,y-1,r*.55,r*.55,'#f5ffa2');
    }
  });
}

function drakeWing(b: Brush, near: boolean, beat: number) {
  const { ctx, path, shade } = b;
  ctx.save();
  ctx.transform(near ? 1 : .76, near ? -.12 : .16, near ? .22 : -.49, .42 + beat*.59, 0, 0);
  path('M2 6 Q-19 -3 -39 10 Q-35 -11 -53 -16 Q-37 -38 -12 -48 L3 -1 Z',
    shade(-49,10,'#ffcf57',near ? '#ed5b24' : '#be4023','#792335'),3);
  path('M0 2 Q-14 -38 -13 -46 Q-26 -39 -40 -30 L-28 -33 L-47 -18 L-28 -24 L-35 -19 L-13 -30 Z','#ff9940');
  path('M1 5 L-14 -46 L-54 -15 Q-40 -41 -16 -49 L-13 -55 L-9 -48 Q-4 -34 9 -1 Z',
    shade(-52,8,'#875062','#51364a','#311f32'),2.7);
  path('M-13 -46 Q-34 -25 -39 10 M-12 -45 Q-19 -23 -16 3',null,2.7,'#482437');
  path('M-14 -52 L-8 -60 L-9 -47 Z','#ffe3af',2);
  ctx.restore();
}

export function drawDrake(b: Brush, { cycle, hit, wind }: Motion) {
  const { path, dot, shade, joint } = b;
  const beat = Math.sin(cycle);
  joint(1+hit*7-wind*3,5+Math.cos(cycle)*3,.04+hit*.14,()=>{
    drakeWing(b,false,Math.sin(cycle+.21));
    joint(-20,3,.23*Math.cos(cycle),()=>{
      path('M3 -6 Q-8 -5 -18 7 T-36 8 Q-24 28 -12 13 L5 7 Z','#62334a',2.6);
      path('M-30 14 L-43 8 L-38 6 L-38 -2 L-26 9 Z','#e45a27',2.5);
      path('M-39 8 L-34 6 L-31 11 Z','#ffda5e');
    });
    path('M-10 3 L-17 16 L-12 23 L-10 19 L-2 19 L-5 13 L5 6 M12 3 L12 17 L16 20 L19 15 L25 17 L19 10 L20 4 Z','#613a49',2.4);
    path('M-27 6 Q-18 -14 2 -11 L23 -20 L30 1 Q9 19 -9 12 Z',
      shade(-16,14,'#b46b57','#63344b','#392c43'),2.6);
    path('M-12 8 Q12 10 25 -7 L22 2 Q5 19 -12 8','#fa8c37',1.5);
    drakeWing(b,true,beat);
    joint(25,-9-hit*4,.09*Math.sin(cycle)+hit*.2,()=>{
      path('M-12 -5 L-22 -24 L-6 -17 L-2 -23 L9 -14 L17 -16 L20 -6 L31 0 L27 9 L18 9 L14 15 L3 12 L-7 13 L-4 7 L-15 11 L-10 1 L-18 -2 Z',
        shade(-19,15,'#b96551','#7c3646','#382c47'),3);
      path('M-3 -9 L-21 -23 L-11 -22 L6 -11 Z M9 -11 L4 -24 L9 -20 L16 -12 Z','#ffdc97',2.2);
      path('M-6 -5 L17 -3 L13 7 L5 4 Z',ink);
      path('M1 -3 L14 -2 Q9 7 1 -3','#ffda44');dot(9,0,1,2.3,ink);
      path('M-10 -3 L0 2 L-8 3 L-5 0 M-8 8 L2 6 L-2 9 M20 0 L29 1 L26 4 Z','#ed6b2e');
      path('M6 8 L25 6 L26 9 L15 14 Z',ink);
      path('M9 8 L24 7 L16 11 Z','#ff952d');
      path('M17 6 L22 6 L20 13 Z','#ffecb0',1.2);
    });
  });
}
