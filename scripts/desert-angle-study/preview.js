import {desertEnemyFrame} from '../../src/assets/art/desertEnemies';
if(new URLSearchParams(location.search).get('view')==='desktop')document.body.classList.add('desktop');
const definitions=[
 ['scorpion','normal','Scorpion','Paired pincers and a curled tail over the armored back.',.5],
 ['scarab','normal','Scarab','A broad split shell, splayed legs, and a forward-facing horn.',.5],
 ['boss_scorpion','normal','Scorpion broodling','The same higher angle in the smaller olive variant.',.4],
 ['scarab','ironback','Ironback Scarab','Heavy armor bands retain the guardian’s silhouette.',.8],
];
const cards=[];
function tint(frame){const c=document.createElement('canvas');c.width=c.height=frame.width;const ctx=c.getContext('2d');ctx.drawImage(frame,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle='#000';ctx.fillRect(0,0,c.width,c.height);return c;}
for(const[kind,variant,name,copy,scale]of definitions){
 const card=document.createElement('article');card.className='card';
 card.innerHTML=`<header><h2>${name}</h2><p>${copy}</p></header><canvas class="directions" width="512" height="470" aria-label="${name} facing four directions"></canvas><div class="game-size"><span>Game scale · four directions</span><canvas class="small" width="210" height="66" aria-label="${name} at game scale"></canvas></div>`;
 document.querySelector('#creatures').append(card);
 const frames={move:[],attack:[]};
 for(const action of ['move','attack'])for(let i=0;i<(action==='move'?8:6);i++){const frame=desertEnemyFrame(kind,i/(action==='move'?8:6),action==='attack',1,variant,4);frames[action].push({frame,shadow:tint(frame)});}
 cards.push({canvas:card.querySelector('.directions'),small:card.querySelector('.small'),frames,scale});
}
let paused=false,elapsed=0,previous;
document.querySelector('#pause').addEventListener('click',event=>{paused=!paused;event.target.textContent=paused?'Play':'Pause';});
const labels=['Right','Down','Left','Up'];
function paintCreature(ctx,images,x,y,size,heading,scale){
 const flipped=Math.cos(heading)<-1e-6,angle=flipped?heading-Math.PI:heading;
 const paint=(image,drop,alpha)=>{ctx.save();ctx.translate(x,y+drop);ctx.rotate(angle);if(flipped)ctx.scale(-1,1);ctx.globalAlpha=alpha;ctx.drawImage(image,-size/2,-size/2,size,size);ctx.restore();};
 paint(images.shadow,1.25*size/(96*scale),.25);paint(images.frame,0,1);
}
function tick(now){if(previous!==undefined&&!paused)elapsed+=(now-previous)/1000;previous=now;
 const choice=document.querySelector('#action').value,action=choice==='cycle'?(elapsed%3.8<2.3?'move':'attack'):choice;
 const phase=action==='move'?elapsed/1.1%1:elapsed/1.55%1;
 const facing=document.querySelector('#direction').value,delta=facing==='diagonal'?Math.PI/4:facing==='turn'?elapsed*.65:0;
 const ground=document.querySelector('#backdrop').value;
 for(const card of cards){const ctx=card.canvas.getContext('2d'),small=card.small.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.fillStyle=ground==='sand'?'#bda777':'#597344';ctx.fillRect(0,0,512,470);
  const list=card.frames[action],images=list[Math.min(list.length-1,Math.floor(phase*list.length))];
  for(let i=0;i<4;i++){const x=128+(i%2)*256,y=126+Math.floor(i/2)*222;ctx.fillStyle=ground==='sand'?'#493c2b':'#e8e4c6';ctx.font='14px Georgia';ctx.textAlign='center';ctx.fillText(facing==='diagonal'?['Down-right','Down-left','Up-left','Up-right'][i]:facing==='turn'?'Turning':labels[i],x,y-91);paintCreature(ctx,images,x,y+8,214,i*Math.PI/2+delta,card.scale);}
  small.clearRect(0,0,210,66);small.imageSmoothingEnabled=true;for(let i=0;i<4;i++)paintCreature(small,images,26+i*52,33,96*card.scale,i*Math.PI/2+delta,card.scale);
 }
 requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
