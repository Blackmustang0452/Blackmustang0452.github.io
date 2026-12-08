(() => {
 const toggle=document.querySelector('.theme'), root=document.documentElement, media=matchMedia('(prefers-color-scheme: dark)');
 const sync=()=>toggle?.setAttribute('aria-pressed', String((root.dataset.theme|| (media.matches?'dark':'light'))==='dark'));
 sync(); media.addEventListener?.('change',sync);
 toggle?.addEventListener('click',()=>{root.dataset.theme=toggle.getAttribute('aria-pressed')==='true'?'light':'dark';try{localStorage.setItem('notes-theme',root.dataset.theme)}catch{}sync()});
 const progress=document.querySelector('.progress');
 if(progress && document.querySelector('.essay')){
  const update=()=>{const max=root.scrollHeight-window.innerHeight;progress.style.transform='scaleX('+Math.min(1,Math.max(0,max>0?window.scrollY/max:0))+')';};
  addEventListener('scroll',update,{passive:true});addEventListener('resize',update);update();
 }
 const field=document.querySelector('#q'); if(!field)return;
 const notes=[...document.querySelectorAll('[data-note]')], buttons=[...document.querySelectorAll('[data-tag]')], count=document.querySelector('#count');
 let tag='All'; document.querySelector('.filters').hidden=false;
 const render=()=>{let n=0;const q=field.value.trim().toLowerCase(); for(const card of notes){const show=(tag==='All'||card.dataset.tags.split('|').includes(tag))&&card.textContent.toLowerCase().includes(q);card.hidden=!show;n+=Number(show)}count.textContent=n?n+' '+(n===1?'note':'notes')+' found.':'No matching notes. Try another keyword or select All.';};
 field.addEventListener('input',render);
 for(const b of buttons)b.addEventListener('click',()=>{tag=b.dataset.tag;for(const a of buttons)a.setAttribute('aria-pressed',String(a===b));render()});
 render();
})();
