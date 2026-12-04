const desktop=new URLSearchParams(location.search).get('view')==='desktop';
if(desktop)document.body.classList.add('desktop');
function sizePreview(){document.documentElement.style.setProperty('--preview-scale',Math.min(innerWidth/1280,innerHeight/720));}
sizePreview();addEventListener('resize',sizePreview);
import {createGroundChunk,drawTreeClusterCanvas} from '../../src/assets/art/terrain';
import {drawHotbarIconCanvas} from '../../src/assets/art/equipmentChrome';
import {ENEMIES,paintEnemy} from '../forest-enemy-study/study.js';

const canvas=document.querySelector('#world'),ctx=canvas.getContext('2d');
const textures=new Map();
createGroundChunk({textures:{exists:key=>textures.has(key),addCanvas:(key,value)=>textures.set(key,value)}},0,0,20,32,'forest');
const ground=[...textures.values()][0];
const trees=[0,2,4].map(drawTreeClusterCanvas);
const ranger=new Image();ranger.src='/landing/ranger.png';
const arrow=drawHotbarIconCanvas('arrow',96,2),cannon=drawHotbarIconCanvas('cannon',96,2);
for(const target of document.querySelectorAll('[data-icon]'))target.append(drawHotbarIconCanvas(target.dataset.icon,56,3));
let speed=1,selected=null;
const positions=[['bear',1010,362,.42],['wolf',1030,465,.38],['wolf',1115,425,.35],['spider',313,457,.32],['spider',245,380,.29]];
const lookup=Object.fromEntries(ENEMIES.map(e=>[e.name.toLowerCase(),e]));
function draw(time){
 ctx.clearRect(0,0,1280,720);ctx.drawImage(ground,0,-260);
 for(const [index,x,y,w]of [[0,-50,140,220],[1,1000,80,240],[2,35,495,210],[1,1080,520,230],[0,470,30,165]]){
  const tree=trees[index];ctx.drawImage(tree,x,y,w,w*tree.height/tree.width);
 }
 ctx.fillStyle='#17251c35';for(const[x,y]of [[570,343],[738,453],[654,386]]){ctx.beginPath();ctx.ellipse(x,y,22,7,0,0,Math.PI*2);ctx.fill();}
 ctx.drawImage(arrow,523,260,96,96);ctx.drawImage(cannon,690,370,96,96);
 if(ranger.complete&&ranger.naturalWidth)ctx.drawImage(ranger,633,337,42,52);
 for(const [kind,x,y,scale]of positions)paintEnemy(ctx,lookup[kind],'move',((time*speed/1100)%1),x,y,scale);
 if(selected){ctx.strokeStyle='#dbe4c39c';ctx.lineWidth=1.5;ctx.setLineDash([4,5]);ctx.beginPath();ctx.arc(654,373,182,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}
 requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
const hint=document.querySelector('.build-hint');
function clearSelection(){selected=null;hint.hidden=true;for(const slot of document.querySelectorAll('.slot'))slot.classList.remove('selected');}
for(const slot of document.querySelectorAll('[data-kind]'))slot.addEventListener('click',()=>{const kind=slot.dataset.kind,already=selected===kind;clearSelection();if(!already){selected=kind;slot.classList.add('selected');hint.hidden=false;hint.firstChild.textContent=kind==='wall'?'Drag to preview walls · Hold Shift to erase':'Choose a tile within build range';}});
document.querySelector('#speed').addEventListener('click',()=>{speed=speed===1?2:speed===2?3:1;document.querySelector('.speed-symbol').textContent=`${speed}×`;document.querySelector('.speed .price').textContent=speed===1?'Normal':speed===2?'Fast':'Faster';});
const dialog=document.querySelector('dialog');
function showDialog(title,html){dialog.querySelector('h1').textContent=title;dialog.querySelector('.dialog-content').innerHTML=html;dialog.showModal();}
document.querySelector('#upgrades').addEventListener('click',()=>{showDialog('Player upgrades',['Attack Speed','Attack Power','Attack Range','Run Speed','Max HP'].map(name=>`<div class="upgrade-row"><span>${name}<small>Lv 0 · +0% bonus</small></span><button>50 coins</button></div>`).join(''));for(const button of dialog.querySelectorAll('.upgrade-row button'))button.addEventListener('click',()=>{button.textContent='Preview only';});});
document.querySelector('#menu').addEventListener('click',()=>{showDialog('Paused','<button class="primary" id="resume">Resume preview</button><p>Field Journal HUD concept. Uses the game’s Forest terrain, enemies, ranger, and tower art. Displayed health, coins, and waves are sample values.</p>');dialog.querySelector('#resume').addEventListener('click',()=>dialog.close());});
dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
document.addEventListener('keydown',event=>{if(event.key==='Escape')clearSelection();const button=document.querySelector(`[data-kind="${{1:'arrow',2:'cannon',4:'wall'}[event.key]}"]`);button?.click();if(event.code==='Space'){event.preventDefault();document.querySelector('#speed').click();}if(event.key.toLowerCase()==='m')document.querySelector('#menu').click();if(event.key.toLowerCase()==='u')document.querySelector('#upgrades').click();});
document.addEventListener('contextmenu',event=>{event.preventDefault();clearSelection();});
