/* Search rendered text in the current page, with no network or navigation. */
(() => {
  if (document.querySelector('#home-project-search, .project-search, [data-directory-search]')) return;
  const styles = document.createElement('link');
  styles.rel = 'stylesheet';
  styles.href = '/css/page-local-search.css?v=20261221';
  document.head.append(styles);
  const root = document.querySelector('main') || document.body;
  const normalize = text => text.normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/\s+/g,' ').trim();
  const searchVocabulary = import('/js/search-synonyms.js?v=20261226').catch(() => null);
  let panel, input, status, list, opener, selected, generation = 0;
  const targets = () => [...root.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,dt,dd,summary,figcaption,th,td,caption,blockquote,address,strong')].filter(node => {
    if (node.closest('header, footer, nav, [hidden], [aria-hidden="true"], form, dialog, .floating, .carousel-item:not(.active)')) return false;
    if (!node.getClientRects().length) return false;
    if (node.matches('strong') && node.closest('p,li,th,td,dd,dt,blockquote,h1,h2,h3,h4,h5,h6')) return false;
    return !node.matches('li,blockquote') || !node.querySelector('p,li,blockquote');
  });
  function clearTarget() { selected?.classList.remove('page-search-current'); selected = null; }
  function jump(node) {
    clearTarget();
    selected = node;
    node.classList.add('page-search-current');
    ++generation;
    panel.close();
    const focusable = node.matches('a[href], button, [tabindex], summary');
    if (!focusable) node.setAttribute('tabindex','-1');
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'center', behavior:'auto'});
    if (!focusable) node.addEventListener('blur', () => node.removeAttribute('tabindex'), {once:true});
    const current = node;
    const serial = generation;
    setTimeout(() => { if (selected === current && serial === generation) clearTarget(); }, 6000);
  }
  async function render() {
    const vocabulary = await searchVocabulary;
    list.replaceChildren();
    const q = normalize(input.value);
    if (!q) { status.textContent = ''; return; }
    const hits = [];
    for (const node of targets()) {
      let text = node.innerText.trim().replace(/\s+/g,' ');
      const start = normalize(text).indexOf(q);
      const rank = vocabulary?.score(text, q) || (start >= 0 ? 90 : 0);
      if (!rank) continue;
      const left = Math.max(0,start-45), right = Math.min(text.length,Math.max(0,start)+q.length+105);
      hits.push({node,rank,label:(left?'…':'')+text.slice(left,right)+(right<text.length?'…':'')});
    }
    hits.sort((a,b) => b.rank - a.rank);
    status.textContent = hits.length ? (hits.length > 30 ? 'Hiển thị 30 trong '+hits.length : hits.length)+' kết quả trên trang này.' : 'Không tìm thấy từ khóa trên trang này.';
    for (const {node,label} of hits.slice(0,30)) {
      const li = document.createElement('li'), btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = label;
      btn.addEventListener('click', () => jump(node));
      li.append(btn); list.append(li);
    }
  }
  function make() {
    panel = document.createElement('dialog');
    if (typeof panel.showModal !== 'function') return false;
    panel.id = 'page-search';
    panel.setAttribute('aria-labelledby','page-search-title');
    panel.innerHTML = '<div class="page-search-title"><h2 id="page-search-title">Tìm trong trang này</h2><button type="button" class="page-search-close" aria-label="Đóng tìm kiếm">×</button></div><form role="search" aria-label="Tìm nội dung trên trang"><label class="page-search-label" for="page-search-keyword">Từ khóa</label><div class="page-search-row"><input type="search" id="page-search-keyword" placeholder="Nhập từ khóa…" maxlength="120" autocomplete="off" enterkeyhint="search"><button type="submit">Tìm</button></div></form><p role="status"></p><ul class="page-search-results"></ul>';
    document.body.append(panel);
    input = panel.querySelector('input');
    status = panel.querySelector('[role="status"]');
    list = panel.querySelector('ul');
    panel.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); panel.close(); }
    });
    panel.querySelector('form').addEventListener('submit', e => { e.preventDefault(); render(); });
    input.addEventListener('input', render);
    panel.querySelector('.page-search-close').addEventListener('click', () => panel.close());
    panel.addEventListener('close', () => { if (!selected && !panel.open) opener?.focus({preventScroll:true}); });
    return true;
  }
  document.addEventListener('click', e => {
    const trigger = e.target.closest?.('a.site-nav-search');
    if (!trigger || e.defaultPrevented) return;
    e.preventDefault();
    if (!panel && !make()) return;
    if (typeof panel.showModal !== 'function') return;
    opener = trigger;
    trigger.setAttribute('aria-haspopup','dialog');
    const collapse = trigger.closest('nav')?.querySelector('.navbar-collapse.show');
    if (collapse && window.bootstrap?.Collapse) window.bootstrap.Collapse.getOrCreateInstance(collapse,{toggle:false}).hide();
    const watchMenu = trigger.closest('.watch-header-row')?.querySelector('.watch-menu-toggle[aria-expanded="true"]');
    watchMenu?.click();
    clearTarget();
    if (!panel.open) panel.showModal();
    input.focus({preventScroll:true}); input.select();
    render();
  });
})();
