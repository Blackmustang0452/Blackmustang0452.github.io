(() => {
 const toggle=document.querySelector('.theme'), root=document.documentElement, media=matchMedia('(prefers-color-scheme: dark)');
 const sync=()=>toggle?.setAttribute('aria-pressed', String((root.dataset.theme|| (media.matches?'dark':'light'))==='dark'));
 sync(); media.addEventListener?.('change',sync);
 toggle?.addEventListener('click',()=>{root.dataset.theme=toggle.getAttribute('aria-pressed')==='true'?'light':'dark';try{localStorage.setItem('notes-theme',root.dataset.theme)}catch{}sync()});
 const field=document.querySelector('#q'); if(!field)return;
 const notes=[...document.querySelectorAll('[data-note]')], buttons=[...document.querySelectorAll('[data-tag]')], count=document.querySelector('#count');
 let tag='全部'; document.querySelector('.filters').hidden=false;
 const render=()=>{let n=0;const q=field.value.trim().toLowerCase(); for(const card of notes){const show=(tag==='全部'||card.dataset.tags.split('|').includes(tag))&&card.textContent.toLowerCase().includes(q);card.hidden=!show;n+=Number(show)}count.textContent=n?'找到 '+n+' 篇文章':'没有匹配的文章。试试其他关键词，或切回「全部」。'};
 field.addEventListener('input',render);
 for(const b of buttons)b.addEventListener('click',()=>{tag=b.dataset.tag;for(const a of buttons)a.setAttribute('aria-pressed',String(a===b));render()});
 render();
})();
