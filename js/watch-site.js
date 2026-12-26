(()=>{const button=document.querySelector('.watch-menu-toggle'),nav=document.querySelector('#watch-primary-nav');if(!button||!nav)return;const set=(open)=>{button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'Đóng menu':'Mở menu');nav.toggleAttribute('data-open',open);};button.addEventListener('click',()=>set(button.getAttribute('aria-expanded')!=='true'));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.hasAttribute('data-open')){set(false);button.focus();}});nav.addEventListener('click',e=>{if(e.target.closest('a'))set(false);});})();
for(const trigger of document.querySelectorAll('a.site-nav-search')) trigger.setAttribute('href','#page-search');
if(!document.querySelector('#home-project-search, .project-search, [data-directory-search]')) {
        const localSearch = document.createElement('script');
        localSearch.src = '/js/page-local-search.js?v=20261226-synonyms';
        document.head.append(localSearch);
    }
