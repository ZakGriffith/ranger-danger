import { FISSURES_PALETTE } from './fissures/palette';
import { traceQuicksand as poolPath, type QuicksandPool } from './fissures/quicksandGeometry';
type QuicksandColors = { dust: string; bank: string; pool: readonly string[]; rock: readonly string[] };
const TAU = Math.PI * 2;
function wash(ctx: CanvasRenderingContext2D,y: number,h: number,top: string,bottom: string){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,top);g.addColorStop(1,bottom);return g;}
function ellipse(ctx: CanvasRenderingContext2D,x: number,y: number,rx: number,ry: number,fill: string){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=fill;ctx.fill();}
export function drawDesertQuicksand(ctx: CanvasRenderingContext2D,pool: QuicksandPool,time=0,theme: QuicksandColors=FISSURES_PALETTE){
 const{x,y,rx,ry}=pool;ctx.save();
 poolPath(ctx,pool,1.045);ctx.lineWidth=21;ctx.strokeStyle=theme.dust+'35';ctx.stroke();
 poolPath(ctx,pool,1.025);ctx.fillStyle=theme.bank;ctx.lineWidth=6;ctx.strokeStyle=theme.bank;ctx.stroke();ctx.fill();
 poolPath(ctx,pool);ctx.fillStyle=wash(ctx,y-ry,ry*2,theme.pool[0],theme.pool[1]);ctx.fill();
 ctx.save();ctx.clip();
 const basin=ctx.createRadialGradient(x+rx*.15,y+ry*.12,2,x,y,rx*.86);basin.addColorStop(0,theme.pool[2]+'b3');basin.addColorStop(.45,theme.pool[2]+'4d');basin.addColorStop(1,theme.pool[2]+'00');ctx.fillStyle=basin;ctx.fillRect(x-rx*1.4,y-ry*1.6,rx*2.8,ry*3.2);
 ctx.strokeStyle='#513d293d';ctx.lineWidth=8;poolPath(ctx,pool);ctx.stroke();
 for(let i=0;i<6;i++){
  const travel=.12+((time*.035+i/6)%1)*.9,offset=Math.sin(i*2+time*.12)*ry*.08;
  ctx.save();ctx.translate(x+rx*.08,y+offset);ctx.rotate(pool.angle-.08);
  ctx.beginPath();ctx.ellipse(0,0,rx*travel,ry*travel*.85,0,i*.87+time*.04,i*.87+time*.04+Math.PI*1.22);
  ctx.strokeStyle=i%2?theme.pool[0]:theme.pool[2];ctx.globalAlpha=(.18+Math.sin(travel*Math.PI)*.12)*(1-travel*.5);ctx.lineWidth=i%2?1.7:2.8;ctx.stroke();ctx.restore();
 }
 ctx.globalAlpha=.22;ctx.lineWidth=1.4;ctx.strokeStyle=theme.pool[0];ctx.beginPath();
 for(let i=0;i<=60;i++){const a=i/60*TAU*1.15+time*.06,r=7+i*.56,xx=x+rx*.1+Math.cos(a)*r,yy=y+ry*.06+Math.sin(a)*r*.42;if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);}ctx.stroke();
 ctx.globalAlpha=1;
 for(let i=0;i<3;i++){const phase=(time*.18+i*.37+pool.seed*.13)%1,xx=x+(i-1)*rx*.3,yy=y+ry*.25-i*ry*.2;ctx.globalAlpha=Math.sin(phase*Math.PI)*.34;ctx.strokeStyle=theme.pool[0];ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(xx,yy,1.5+phase*4,1+phase*1.8,0,0,TAU);ctx.stroke();}ctx.globalAlpha=1;
 ctx.restore();
 poolPath(ctx,pool);ctx.strokeStyle=theme.pool[2]+'4d';ctx.lineWidth=1;ctx.stroke();
 ctx.strokeStyle=theme.pool[0]+'80';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(x-rx*.7,y-ry*.43);ctx.bezierCurveTo(x-rx*.5,y-ry*.87,x-rx*.22,y-ry*.7,x+rx*.02,y-ry*.61);ctx.stroke();
 // Half-submerged stones make the surface read as sinking sand rather than water.
 ellipse(ctx,x-rx*.57,y-ry*.1,6,3,theme.pool[2]);ellipse(ctx,x-rx*.58,y-ry*.12,4.8,1.7,theme.rock[0]);
 ctx.strokeStyle=theme.pool[0];ctx.lineWidth=.9;ctx.beginPath();ctx.ellipse(x-rx*.57,y-ry*.09,10,3.5,0,.1,Math.PI-.2);ctx.stroke();
 ctx.restore();
}

