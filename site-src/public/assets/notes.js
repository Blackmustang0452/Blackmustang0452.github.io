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
 const url = new URL(location.href);
 field.value = url.searchParams.get('q') || '';
 const requestedTag = url.searchParams.get('tag');
 let tag = buttons.some(button => button.dataset.tag === requestedTag) ? requestedTag : 'All';
 document.querySelector('.filters').hidden = false;

 function render() {
   const query = field.value.trim().toLowerCase();
   let visible = 0;
   for (const note of notes) {
     const matchesTag = tag === 'All' || note.dataset.tags.split('|').includes(tag);
     note.hidden = !(matchesTag && (note.textContent + ' ' + note.dataset.tags).toLowerCase().includes(query));
     if (!note.hidden) visible++;
   }
   for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.tag === tag));
   count.textContent = visible ? '找到 ' + visible + ' 篇笔记。' : '没有找到匹配的笔记。请换个关键词，或选择“全部”。';
 }
 function updateFilters() {
   const next = new URL(location.href);
   if (field.value) next.searchParams.set('q', field.value);
   else next.searchParams.delete('q');
   if (tag === 'All') next.searchParams.delete('tag');
   else next.searchParams.set('tag', tag);
   history.replaceState(history.state, '', next);
   render();
 }
 field.addEventListener('input', updateFilters);
 for (const button of buttons) button.addEventListener('click', () => {
   tag = button.dataset.tag;
   updateFilters();
 });
 render();
})();
