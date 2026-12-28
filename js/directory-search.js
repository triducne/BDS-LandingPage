(() => {
  const form=document.querySelector('[data-directory-search]');
  if(!form)return;
  const input=form.querySelector('input'), results=document.querySelector('#directory-results');
  const status=results.querySelector('[role=status]'), list=results.querySelector('ul');
  const video=document.body.classList.contains('video-directory');
  const blog=document.body.classList.contains('blog-directory'), prefix=video?'/video/':(blog?'/blog/':'/ha-tang/');
  const selector=blog?'.blog-list li > a':'.hub-slide h3 > a, .hub-more li > a';
  const clean=s=>s.normalize('NFD').toLocaleLowerCase('vi').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
  const searchVocabulary = import('/js/search-synonyms.js?v=20261226').catch(() => null);
  const data=new Map();
  for(const a of document.querySelectorAll(selector)){
    const u=new URL(a.href), label=[...a.childNodes].filter(n=>n.nodeType===3||n.getAttribute?.('aria-hidden')!=='true').map(n=>n.textContent).join('').trim();
    if(u.origin!==location.origin||!u.pathname.startsWith(prefix)||!label||data.has(u.pathname))continue;
    data.set(u.pathname,{label,key:clean(label+' '+(a.closest('[data-topic]')?.dataset.topic||'')+' '+u.pathname.slice(prefix.length).replace(/\.html$/,''))});
  }
  function clear(){list.replaceChildren();status.textContent='';results.hidden=true;}
  form.addEventListener('submit',async e=>{
    e.preventDefault();const vocabulary=await searchVocabulary;const q=clean(input.value);
    if(!q){clear();input.focus();return;}
    const hits=[...data].map(item=>({item,rank:vocabulary?vocabulary.score(item[1].key,q):(q.split(' ').every(x=>item[1].key.includes(x))?1:0)})).filter(x=>x.rank).sort((a,b)=>b.rank-a.rank).map(x=>x.item);
    list.replaceChildren(...hits.map(([href,a])=>{const li=document.createElement('li'), link=document.createElement('a');link.href=href;link.textContent=a.label;li.append(link);return li;}));
    results.hidden=false;
    status.textContent=hits.length?hits.length+(video?' video phù hợp':' bài phù hợp'):(video?'Không tìm thấy video phù hợp. Thử từ khóa khác.':'Không tìm thấy bài phù hợp. Thử từ khóa khác.');
  });
  input.addEventListener('input',()=>{if(!input.value.trim())clear();});
  document.addEventListener('click',e=>{
    const link=e.target.closest?.('a.site-nav-search');
    if(!link||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.defaultPrevented)return;
    e.preventDefault();
    const menu=link.closest('nav')?.querySelector('.navbar-collapse.show');
    if(menu&&window.bootstrap?.Collapse)window.bootstrap.Collapse.getOrCreateInstance(menu,{toggle:false}).hide();
    input.focus({preventScroll:true});
    input.scrollIntoView({block:'start'});
  });
  form.hidden=false;
})();
