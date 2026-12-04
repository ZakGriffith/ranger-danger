const crest = `<svg viewBox="0 0 24 28" fill="none" aria-hidden="true"><path d="M3 3h18v12c0 6-9 10-9 10S3 21 3 15Z" stroke="currentColor" stroke-width="1.4"/><path d="M12 6v13m-5-8 5-5 5 5M8 18l4 3 4-3" stroke="currentColor" stroke-width="1.3"/></svg>`;
const arrow = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const medal = `<svg viewBox="0 0 18 22" fill="none" aria-label="Bronze medal earned"><path d="m4 1 5 4 5-4v10H4Z" fill="currentColor" opacity=".45"/><circle cx="9" cy="14" r="6" fill="currentColor" opacity=".7"/><circle cx="9" cy="14" r="4.1" stroke="currentColor"/><path d="m7 14 1.3 1.4 2.7-3" stroke="#fff0bf" stroke-width="1"/></svg>`;
const tick = `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const lock = `<svg viewBox="0 0 20 22" fill="none" aria-hidden="true"><rect x="4" y="9" width="12" height="10" rx="2" stroke="currentColor" stroke-width="1.3"/><path d="M6.5 9V6a3.5 3.5 0 0 1 7 0v3m-3.5 4v3" stroke="currentColor" stroke-width="1.3"/></svg>`;
const panels = [...document.querySelectorAll('.contents')];
let screen = 'mission', difficulty = 'Medium';
const header = (label, title, subtitle) => `<div class="chapter">${crest}<span>${label}</span><span class="close" aria-hidden="true">×</span></div><h3 class="menu-title">${title}</h3><p class="subtitle">${subtitle}</p><div class="heading-rule"></div>`;
const folio = (label, page) => `<div class="folio"><span>${label}</span><span>${page}</span></div>`;
function mission() {
  return `${header('Field notes · Chapter I', 'Meadow', 'Grasslands / Choose your challenge')}<p class="small-label">Difficulty</p><div class="difficulty-list" role="group" aria-label="Mission difficulty">${['Easy','Medium','Hard','1 HP','Endless'].map(name=>`<button type="button" class="difficulty" data-difficulty="${name}" data-selected="${name===difficulty}" aria-pressed="${name===difficulty}"><span class="radio" aria-hidden="true"></span><span class="name">${name}</span>${name==='Easy'?`<span class="medal">${medal}</span>`:''}</button>`).join('')}</div><button class="primary" type="button">Start mission ${arrow}</button>${folio('Fortune favors the prepared.', '01 / 14')}`;
}
function pause() {
  return `${header('Ranger’s field journal', 'Take a breath.', 'Meadow / Wave 2 of 6')}<p class="pause-copy">The trail will wait.</p><button class="primary" type="button" style="margin-top:0;margin-bottom:17px">Resume expedition ${arrow}</button><div class="pause-list">${['Settings','Controls','Return to map'].map(name=>`<button type="button" class="difficulty"><span class="name">${name}</span></button>`).join('')}</div>${folio('Rest the bow. Keep your resolve.', 'CAMP NOTES')}`;
}
function profile() {
  return `${header('The ranger’s record', 'Your journey', 'Service & accomplishments')}<div class="rank-medal"><span class="rank-number">7</span><div><strong>Trailkeeper</strong><small>Ranger rank VII</small></div></div><div class="xp-label"><span>Progress to rank VIII</span><span>290 / 500 XP</span></div><div class="xp" role="img" aria-label="58 percent to next rank"></div><p class="small-label">Equipment & training</p><div class="unlock">${tick}<span>Arrow tower · Tier II</span><span>UNLOCKED</span></div><div class="unlock">${tick}<span>Cannon tower · Tier II</span><span>UNLOCKED</span></div><div class="unlock locked">${lock}<span>Arrow tower · Tier III</span><span>RANK 9</span></div><button class="primary" type="button">Return to the trail ${arrow}</button>${folio('Every expedition leaves its mark.', 'RANGER VII')}`;
}
function render() {
  for (const panel of panels) {
    panel.innerHTML = ({mission,pause,profile})[screen]();
    const label = panel.querySelector('.chapter span');
    if (panel.closest('.atlas')) label.textContent = screen === 'mission' ? 'Expedition atlas · Folio I' : 'Expedition atlas';
    if (panel.closest('.ledger')) label.textContent = screen === 'mission' ? 'Ranger Guild · Commission I' : 'The Ranger Guild';
  }
  for (const button of document.querySelectorAll('[data-screen]')) button.setAttribute('aria-pressed',String(button.dataset.screen===screen));
}
document.addEventListener('click',event=>{
  const mode=event.target.closest('[data-screen]');
  if(mode){screen=mode.dataset.screen;render();return;}
  const row=event.target.closest('[data-difficulty]');
  if(row){
    difficulty=row.dataset.difficulty;
    for(const button of document.querySelectorAll('[data-difficulty]')){const selected=button.dataset.difficulty===difficulty;button.dataset.selected=String(selected);button.setAttribute('aria-pressed',String(selected));}
  }
});
render();
