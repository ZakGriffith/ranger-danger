import type { GroundContext } from '../groundSurface';
import { FISSURES_PALETTE as theme } from './palette';
const TAU = Math.PI * 2;
function wash(ctx,y,h,top,bottom){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,top);g.addColorStop(1,bottom);return g;}
function shape(ctx,fill,stroke,width,draw){ctx.beginPath();draw(ctx);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.lineJoin='round';ctx.stroke();}}
function ellipse(ctx,x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=fill;ctx.fill();}
function cactusFill(ctx,theme,y,h){return wash(ctx,y,h,theme.plant[0],theme.plant[2]);}
function flower(ctx,x,y,color,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);for(let i=0;i<5;i++){const a=i*TAU/5;ellipse(ctx,Math.cos(a)*3.4,Math.sin(a)*2.4,2.8,2,color);}ellipse(ctx,0,0,2,1.6,'#f1d497');ctx.restore();}
function spine(ctx,x,y,side=1){ctx.strokeStyle='#eadbb1';ctx.lineWidth=.8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+side*3.2,y-2.2);ctx.moveTo(x,y);ctx.lineTo(x+side*3.7,y+.8);ctx.stroke();}
export function drawFissuresCactus(ctx: CanvasRenderingContext2D,x: number,y: number,variant=0,scale=1){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 ellipse(ctx,3,2,variant===0?25:variant===1?24:28,6,'#3b352a35');
 const ink=theme.plant[2];
 if(variant===0){
  shape(ctx,cactusFill(ctx,theme,-85,80),ink,2,p=>{p.moveTo(-7,-45);p.lineTo(-30,-45);p.quadraticCurveTo(-39,-46,-39,-56);p.lineTo(-39,-75);p.bezierCurveTo(-39,-86,-25,-87,-25,-76);p.lineTo(-25,-60);p.lineTo(-7,-60);});
  shape(ctx,cactusFill(ctx,theme,-76,76),ink,2,p=>{p.moveTo(8,-30);p.lineTo(30,-31);p.quadraticCurveTo(40,-34,39,-45);p.lineTo(39,-65);p.bezierCurveTo(38,-77,25,-75,25,-65);p.lineTo(25,-47);p.lineTo(8,-46);});
  shape(ctx,cactusFill(ctx,theme,-103,104),ink,2.3,p=>{p.moveTo(-12,-3);p.quadraticCurveTo(-15,-43,-11,-89);p.bezierCurveTo(-10,-109,13,-108,13,-89);p.quadraticCurveTo(16,-45,12,-3);p.quadraticCurveTo(0,4,-12,-3);});
  shape(ctx,theme.plant[0],null,0,p=>{p.moveTo(-7,-7);p.quadraticCurveTo(-9,-59,-6,-88);p.quadraticCurveTo(-5,-101,0,-99);p.lineTo(-1,-56);p.lineTo(1,-7);});
  for(const xx of [-4,5]){ctx.strokeStyle=xx<0?theme.plant[2]:theme.plant[0];ctx.lineWidth=1.2;ctx.globalAlpha=.55;ctx.beginPath();ctx.moveTo(xx,-6);ctx.quadraticCurveTo(xx+2,-44,xx+1,-93);ctx.stroke();}ctx.globalAlpha=1;
  ctx.strokeStyle=theme.plant[0];ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-34,-76);ctx.lineTo(-34,-56);ctx.lineTo(-20,-53);ctx.moveTo(31,-65);ctx.lineTo(32,-40);ctx.stroke();
  for(const[xx,yy,side]of [[-11,-78,-1],[12,-66,1],[-12,-43,-1],[13,-26,1],[-36,-66,-1],[37,-50,1]])spine(ctx,xx,yy,side);
  flower(ctx,3,-104,theme.flower,1.1);
 }else if(variant===1){
  shape(ctx,cactusFill(ctx,theme,-56,58),ink,2.2,p=>{p.moveTo(-20,-4);p.bezierCurveTo(-31,-26,-22,-53,-3,-56);p.bezierCurveTo(19,-58,32,-30,22,-6);p.quadraticCurveTo(3,4,-20,-4);});
  for(let i=-2;i<=2;i++){const xx=i*8;ctx.strokeStyle=i<0?theme.plant[0]:ink;ctx.globalAlpha=.65;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(xx*.7,-3);ctx.bezierCurveTo(xx*1.5,-20,xx*1.35,-41,xx*.35,-52);ctx.stroke();}ctx.globalAlpha=1;
  ellipse(ctx,-2,-52,8,3,theme.plant[0]);for(const[xx,yy,side]of [[-20,-28,-1],[20,-32,1],[-12,-42,-1],[13,-14,1],[-5,-15,-1],[6,-37,1]])spine(ctx,xx,yy,side);
  flower(ctx,-1,-56,theme.flower,1.3);flower(ctx,8,-52,theme.flower,.75);
 }else{
  const pads=[[-15,-38,-.5,14,19],[20,-54,.32,14,21],[0,-22,-.1,15,24],[1,-72,.1,13,19]];
  for(const[px,py,rotation,rx,ry]of pads){ctx.save();ctx.translate(px,py);ctx.rotate(rotation);
   shape(ctx,cactusFill(ctx,theme,-ry,ry*2),ink,1.9,p=>{p.moveTo(-rx*.5,ry);p.bezierCurveTo(-rx*1.3,ry*.2,-rx,-ry*.9,0,-ry);p.bezierCurveTo(rx,-ry,rx*1.2,ry*.3,rx*.4,ry);});
   shape(ctx,theme.plant[0],null,0,p=>{p.moveTo(-rx*.6,ry*.4);p.quadraticCurveTo(-rx*.9,-ry*.4,-rx*.1,-ry*.8);p.quadraticCurveTo(-rx*.5,-ry*.2,-rx*.2,ry*.4);});
   for(const[xx,yy]of [[-3,-8],[5,1],[-4,10]]){ellipse(ctx,xx,yy,1,1.2,ink);spine(ctx,xx,yy,xx<0?-1:1);}ctx.restore();
  }
  flower(ctx,0,-92,theme.flower,.9);flower(ctx,28,-68,theme.flower,.8);
 }
 ctx.fillStyle=theme.dust;ctx.globalAlpha=.7;ctx.beginPath();ctx.ellipse(0,0,15,3,0,0,TAU);ctx.fill();ctx.globalAlpha=1;ctx.restore();
}

export function drawFissuresBone(ctx: GroundContext,x: number,y: number,scale=1){ctx.save();ctx.translate(x,y);ctx.rotate(-.35);ctx.scale(scale,scale);ctx.lineCap='round';ctx.strokeStyle='#8c7d663d';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-12,2);ctx.lineTo(14,2);ctx.stroke();ctx.strokeStyle='#e6ddc1';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-13,0);ctx.lineTo(14,0);ctx.stroke();for(const xx of [-14,15]){ellipse(ctx,xx,-1.4,3.5,2.2,'#e7dfc6');ellipse(ctx,xx,1.5,3,2.2,'#d3c6a8');}ctx.restore();}

