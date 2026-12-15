/* Search only the current project. No network request and no stored search history. */
(() => {
    const root = document.querySelector('.project-search');
    if (!root) return;
    const form = root.querySelector('form');
    const input = root.querySelector('input[type="search"]');
    const results = root.querySelector('.project-search-results');
    const list = results.querySelector('ul');
    const status = root.querySelector('[role="status"]');
    const fold = (text) => text.toLowerCase().normalize('NFD')
        .replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
    const plain = (text) => text.replace(/\s+/g, ' ').trim();
    const parts = (node) => {
        const block = node.closest('details');
        if (node.matches('summary') && block) return plain(block.textContent);
        const nearby = [];
        for (let el = node.nextElementSibling; el && !el.matches('h1,h2,h3,h4,h5,h6,section'); el = el.nextElementSibling) {
            nearby.push(plain(el.textContent));
        }
        return nearby.join(' ').slice(0, 4000);
    };

    const entries = [...document.querySelectorAll(
        'main :is(h1,h2,h3,h4,h5,h6,.faq-item > summary,.featured-projects-card > summary), .project-hero h1'
    )].map((node, i) => {
        const title = plain(node.textContent);
        if (!title) return null;
        if (!node.id) {
            const slug = fold(title).slice(0,64).trim().replace(/ /g, '-');
            let id = 'project-search-heading-' + (slug || i + 1);
            while (document.getElementById(id)) id += '-x';
            node.id = id;
        }
        return { node, title, key: fold(title), body: fold(parts(node)), featured: node.hasAttribute('data-project-jump-target') };
    }).filter(Boolean);
    if (!entries.length) return;
    root.hidden = false;

    const close = () => { results.hidden = true; };
    const show = () => {
        const q = fold(input.value);
        const terms = q.split(' ').filter(Boolean);
        const options = !terms.length ? entries.filter(x => x.featured) : entries
            .filter(x => terms.every(term => (x.key + ' ' + x.body).includes(term)))
            .map(x => ({...x, score: (x.key === q ? 100 : 0) + (x.key.includes(q) ? 40 : 0)
                + terms.filter(term => x.key.split(' ').includes(term)).length * 9
                + (x.body.includes(q) ? 2 : 0)}))
            .sort((a,b) => b.score - a.score);

        list.replaceChildren();
        status.textContent = terms.length ? (options.length ? 'Tìm thấy ' + options.length + ' mục.' : 'Không tìm thấy mục phù hợp.') : 'Các mục thường xem';
        for (const entry of options) {
            const li = document.createElement('li');
            const anchor = document.createElement('a');
            anchor.href = '#' + entry.node.id;
            anchor.textContent = entry.title;
            anchor.addEventListener('click', (event) => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                go(entry.node, true);
            });
            li.append(anchor);
            list.append(li);
        }
        results.hidden = false;
    };

    function go(node, updateUrl) {
        // Reveal matching headings inside collapsed details and the existing project tabs.
        const closed = [];
        const panels = [];
        for (let el=node; el && el !== document.body; el=el.parentElement) {
            if (el.matches('details:not([open])')) closed.unshift(el);
            if (el.id && el.matches('.amenity-panel,.location-panel,.pay-panel,.tab-pane')) panels.unshift(el);
        }
        for (const el of closed) el.open = true;
        const controls = [...document.querySelectorAll('button:is(.amenities-tab,.location-tab,.tab-btn,[data-bs-toggle="tab"])')];
        for (const panel of panels) {
            if (panel.classList.contains('active')) continue;
            controls.find(button => button.dataset.target === panel.id || button.dataset.bsTarget === '#' + panel.id)?.click();
        }
        close();
        if (updateUrl) history.pushState(null, '', '#' + encodeURIComponent(node.id));
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '-1');
            node.focus({preventScroll:true});
            let viewportAnchor = node;
            for (let el=node.parentElement; el && el !== document.body; el=el.parentElement) {
                if (el.scrollHeight > el.clientHeight && /^(auto|scroll)$/.test(getComputedStyle(el).overflowY)) {
                    el.scrollTop += viewportAnchor.getBoundingClientRect().top - el.getBoundingClientRect().top - 10;
                    viewportAnchor = el;
                }
            }
            const navbar = document.querySelector('nav.navbar.fixed-top');
            const offset = Math.max(0, navbar?.getBoundingClientRect().bottom || 0) + 14;
            window.scrollTo({top: Math.max(0, viewportAnchor.getBoundingClientRect().top + window.scrollY - offset), behavior:'auto'});
        }));
    }

    input.addEventListener('focus', show);
    input.addEventListener('input', show);
    input.addEventListener('search', show);
    root.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') { close(); input.focus(); close(); }
    });
    document.addEventListener('click', (event) => {
        if (!root.contains(event.target)) close();
    });
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (results.hidden) show();
        list.querySelector('a')?.click();
    });
    if (location.hash.startsWith('#project-search-heading-')) {
        const direct = document.getElementById(location.hash.slice(1));
        if (direct) go(direct, false);
    }
})();
