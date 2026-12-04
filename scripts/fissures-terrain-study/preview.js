import {THEMES,POOLS,drawGround,drawDecorations,drawQuicksand,drawCactus} from './paint.js';
import {desertEnemyFrame} from '../../src/assets/art/desertEnemies';
import {drawHotbarIconCanvas} from '../../src/assets/art/equipmentChrome';
if(new URLSearchParams(location.search).get('view')==='desktop')document.body.classList.add('desktop');
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const ranger=new Image();ranger.src='/landing/ranger.png';
const tower=drawHotbarIconCanvas('arrow',90,3);
const enemies=['scorpion','scarab','sand_mite'].map(kind=>Array.from({length:8},(_,i)=>{const image=desertEnemyFrame(kind,i/8,false,1,'normal',3),shadow=canvas(image.width,image.height),ctx=shadow.getContext('2d');ctx.drawImage(image,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle='#000';ctx.fillRect(0,0,shadow.width,shadow.height);return{image,shadow};}));
const cards=[];
for(const theme of THEMES){
 const article=document.createElement('article');article.className='study';article.dataset.theme=theme.id;
 article.innerHTML=`<header><span class="letter">Direction ${theme.letter}</span><h2>${theme.name}</h2><p>${theme.description}</p></header><canvas class="scene" width="960" height="600" aria-label="${theme.name} terrain scene"></canvas><canvas class="materials" width="960" height="210" aria-label="${theme.name} ground, cactus, and quicksand details"></canvas><p class="tradeoff">${theme.tradeoff}</p>`;
 document.querySelector('#studies').append(article);
 const ground=canvas(960,600);drawGround(ground.getContext('2d'),theme);
 const decor=canvas(960,600);drawDecorations(decor.getContext('2d'),theme);
 cards.push({article,theme,ground,decor,scene:article.querySelector('.scene'),details:article.querySelector('.materials')});
}
let paused=false,elapsed=0,previous;
document.querySelector('#pause').addEventListener('click',event=>{paused=!paused;event.target.textContent=paused?'Play ripples':'Pause ripples';});
for(const button of document.querySelectorAll('[data-view]'))button.addEventListener('click',()=>{const selected=button.dataset.view;for(const other of document.querySelectorAll('[data-view]'))other.classList.toggle('active',other===button);document.querySelector('#studies').classList.toggle('solo',selected!=='all');for(const card of cards)card.article.hidden=selected!=='all'&&card.theme.id!==selected;});
function figure(ctx,frame,x,y,size,angle=0){for(const[image,drop,alpha]of[[frame.shadow,1.3,.25],[frame.image,0,1]]){ctx.save();ctx.translate(x,y+drop);ctx.rotate(angle);ctx.globalAlpha=alpha;ctx.drawImage(image,-size/2,-size/2,size,size);ctx.restore();}}
function actors(ctx,time){
 if(ranger.complete&&ranger.naturalWidth){ctx.fillStyle='#29342230';ctx.beginPath();ctx.ellipse(502,361,12,4,0,0,Math.PI*2);ctx.fill();ctx.drawImage(ranger,484,319,34,45);}
 ctx.drawImage(tower,529,308,82,82);
 const frame=Math.floor(time*7)%8;
 figure(ctx,enemies[0][frame],620+Math.sin(time*.4)*14,384,52,Math.PI*.65);
 figure(ctx,enemies[1][frame],710+Math.sin(time*.35)*24,229,48,Math.PI*.15);
 figure(ctx,enemies[2][frame],823,385+Math.sin(time*.42)*17,42,-Math.PI*.48);
}
function materialStrip(ctx,card,time,edges){const{theme,ground}=card;
 ctx.fillStyle='#313a2b';ctx.fillRect(0,0,960,210);
 ctx.save();ctx.beginPath();ctx.rect(0,0,320,210);ctx.clip();ctx.drawImage(ground,250,80,225,148,0,0,320,210);ctx.restore();
 ctx.fillStyle=theme.ground[0];ctx.fillRect(320,0,320,210);drawCactus(ctx,theme,407,187,0,1.45);drawCactus(ctx,theme,523,188,1,1.35);drawCactus(ctx,theme,586,184,2,1.1);
 ctx.fillStyle=theme.ground[0];ctx.fillRect(640,0,320,210);drawQuicksand(ctx,theme,{x:800,y:122,rx:131,ry:66,seed:1,angle:-.14},time,edges);
 for(const[x,label]of [[12,'Ground & fissures'],[332,'Cactus forms'],[652,'Liquid quicksand']]){ctx.fillStyle='#302c23b3';ctx.fillRect(x-3,7,150,24);ctx.fillStyle='#f1e8cf';ctx.font='14px Georgia';ctx.fillText(label,x+4,24);}
}
function tick(now){if(previous!==undefined&&!paused)elapsed+=(now-previous)/1000;previous=now;
 const showActors=document.querySelector('#actors').checked,edges=document.querySelector('#edges').checked;
 for(const card of cards){if(card.article.hidden)continue;const ctx=card.scene.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(card.ground,0,0);for(const pool of POOLS)drawQuicksand(ctx,card.theme,pool,elapsed,edges);ctx.drawImage(card.decor,0,0);if(showActors)actors(ctx,elapsed);materialStrip(card.details.getContext('2d'),card,elapsed,edges);}
 requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
