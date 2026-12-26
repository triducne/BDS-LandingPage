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
    const searchVocabulary = import('/js/search-synonyms.js?v=20261226').catch(() => null);
    const leadHeading = document.getElementById('leadForm')?.closest('#form')?.querySelector('h2,h3') ||
        document.querySelector('.contact-copy h2');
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
        return { node, title, key: fold(title), body: fold(parts(node)), lead: node === leadHeading };
    }).filter(Boolean);
    if (!entries.length) return;
    root.hidden = false;
    // Keep the desktop form aligned to the rendered cards, even when a template uses different gutters.
    const quickCards = [...document.querySelectorAll('.hero-highlights .hero-quick .quick-card')];
    if (quickCards.length) {
        const desktop = matchMedia('(min-width:992px)');
        const alignSearch = () => {
            const bounds = quickCards.map(card => card.getBoundingClientRect()).filter(rect => rect.width > 0);
            if (!bounds.length) return;
            const left = Math.min(...bounds.map(rect => rect.left));
            const right = Math.max(...bounds.map(rect => rect.right));
            root.style.setProperty('--project-search-card-width', (right - left) + 'px');
            if (desktop.matches) {
                const box = root.getBoundingClientRect();
                const shift = parseFloat(root.style.getPropertyValue('--project-search-card-shift')) || 0;
                root.style.setProperty('--project-search-card-shift', ((left + right - box.left - box.right) / 2 + shift) + 'px');
            }
        };
        alignSearch();
        desktop.addEventListener('change', alignSearch);
        if (typeof ResizeObserver === 'function') {
            const observer = new ResizeObserver(alignSearch);
            quickCards.forEach(card => observer.observe(card));
        } else {
            window.addEventListener('resize', alignSearch, {passive:true});
        }
    }


    const close = () => {
        results.hidden = true;
        root.dispatchEvent(new Event('project-search-closed'));
    };
    root.addEventListener('project-search-dismiss', () => {
        close();
        input.blur();
    });
    const show = async () => {
        const vocabulary = await searchVocabulary;
        const q = fold(input.value);
        const terms = q.split(' ').filter(Boolean);
        if (!terms.length) {
            results.hidden = true;
            status.textContent = '';
            list.replaceChildren();
            return;
        }
        const options = entries
            .map(x => {
                const alias = x.lead ? (vocabulary?.leadAliases || 'dang ky tu van lien he nhan bang gia bao gia') : '';
                const text = x.key + ' ' + x.body + ' ' + alias;
                const match = vocabulary ? vocabulary.score(text, q) : (terms.every(term => text.includes(term)) ? 1 : 0);
                const titleMatch = vocabulary?.score(x.key + ' ' + alias, q) || 0;
                const intendedLead = x.lead && (vocabulary?.consultationIntent(q) || q === 'dang') && match;
                return {...x, match, score: (intendedLead ? 250 : 0) + titleMatch + match
                    + (x.key === q ? 100 : 0) + (x.key.includes(q) ? 40 : 0)};
            })
            .filter(x => x.match > 0)
            .sort((a,b) => b.score - a.score);

        list.replaceChildren();
        status.textContent = options.length ? 'Tìm thấy ' + options.length + ' mục.' : 'Không tìm thấy mục phù hợp.';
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
        input.blur();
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
        if (event.key === 'Escape') {
            event.preventDefault();
            root.dispatchEvent(new Event('project-search-dismiss'));
        }
    });
    document.addEventListener('click', (event) => {
        if (!root.contains(event.target) && !event.target.closest('.project-search-nav-button')) close();
    });
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        await show();
        list.querySelector('a')?.click();
    });
    if (location.hash.startsWith('#project-search-heading-')) {
        const direct = document.getElementById(location.hash.slice(1));
        if (direct) go(direct, false);
    }
})();

/* Keep long related lists compact, without dropping links from search or the full view. */
(() => {
    if (!document.body.classList.contains('project-appearance')) return;
    const fold = (s) => s.toLowerCase().normalize('NFD')
        .replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
    const searchVocabulary = import('/js/search-synonyms.js?v=20261226').catch(() => null);
    const limit = 3;
    for (const panel of document.querySelectorAll('details.featured-projects-card')) {
        const list = panel.querySelector(':scope > .featured-projects-list');
        if (!list) continue;
        const rows = [...list.querySelectorAll(':scope > .featured-projects-item')];
        if (rows.length <= limit) continue;
        const keys = rows.map(row => fold(row.textContent));
        const controls = document.createElement('div');
        controls.className = 'related-list-tools';
        const input = document.createElement('input');
        input.type = 'search';
        input.placeholder = 'Tìm trong mục này…';
        input.autocomplete = 'off';
        input.setAttribute('aria-label', 'Tìm trong ' + (panel.querySelector('summary > span')?.textContent.trim() || 'danh sách'));
        controls.append(input);
        list.before(controls);
        const status = document.createElement('p');
        status.className = 'related-list-status mb-0';
        status.setAttribute('role','status');
        const footer = document.createElement('div');
        footer.className = 'related-list-footer';
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'related-list-toggle';
        footer.append(toggle,status);
        list.after(footer);

        let expanded = false;
        const render = async () => {
            const vocabulary = await searchVocabulary;
            const words = fold(input.value).split(' ').filter(Boolean);
            let shown = 0;
            rows.forEach((row,i) => {
                const visible = words.length ? (vocabulary ? vocabulary.score(keys[i], input.value) > 0 : words.every(w => keys[i].includes(w))) : (expanded || i < limit);
                row.hidden = !visible;
                if (visible) shown++;
            });
            toggle.hidden = words.length > 0;
            toggle.textContent = expanded ? 'Thu gọn' : 'Xem tất cả (' + rows.length + ')';
            status.textContent = words.length ? (shown ? 'Tìm thấy ' + shown + ' mục.' : 'Không tìm thấy mục phù hợp.') : '';
        };
        input.addEventListener('input',render);
        input.addEventListener('search',render);
        toggle.addEventListener('click',() => { expanded = !expanded; render(); });
        render();
    }
})();

/* A project-only header shortcut; focus stays on the existing local search field. */
(() => {
    const body = document.body;
    const search = document.querySelector('.project-search');
    const input = search?.querySelector('input[type="search"]');
    if (!body.classList.contains('project-appearance') || !input) return;
    const install = () => {
        const nav = document.querySelector('nav.site-info-navbar');
        const toggler = nav?.querySelector('.navbar-toggler');
        const glyph = search.querySelector('form svg');
        if (!toggler || !glyph) return false;
        if (nav.querySelector('.project-search-nav-button')) return true;
        const button = document.createElement('button');
        button.className = 'project-search-nav-button';
        button.type = 'button';
        button.setAttribute('aria-label', 'Tìm thông tin dự án');
        button.setAttribute('aria-controls', input.id);
        button.title = 'Tìm thông tin dự án';
        const setActive = (active) => {
            const label = active ? 'Đóng tìm thông tin dự án' : 'Tìm thông tin dự án';
            button.setAttribute('aria-pressed', String(active));
            button.setAttribute('aria-label', label);
            button.title = label;
        };
        setActive(false);
        input.addEventListener('focus', () => setActive(true));
        search.addEventListener('project-search-closed', () => setActive(false));
        search.addEventListener('focusout', () => requestAnimationFrame(() => {
            if (document.activeElement !== button && !search.contains(document.activeElement)) setActive(false);
        }));
        button.append(glyph.cloneNode(true));
        toggler.before(button);
        button.addEventListener('click', () => {
            if (button.getAttribute('aria-pressed') === 'true') {
                search.dispatchEvent(new Event('project-search-dismiss'));
                button.focus({preventScroll:true});
                return;
            }
            setActive(true);
            const menu = nav.querySelector('.navbar-collapse.show');
            if (menu && window.bootstrap?.Collapse) {
                window.bootstrap.Collapse.getOrCreateInstance(menu, { toggle:false }).hide();
            }
            input.focus({preventScroll:true});
            requestAnimationFrame(() => {
                const bottom = menu ? button.getBoundingClientRect().bottom + 8 : nav.getBoundingClientRect().bottom;
                window.scrollTo({
                    top: Math.max(0, search.getBoundingClientRect().top + window.scrollY - bottom - 14),
                    behavior: 'auto'
                });
            });
        });
        return true;
    };
    if (install()) return;
    const host = document.querySelector('[data-include^="/shared/site-navbar.html"]');
    if (!host) return;
    const observer = new MutationObserver(() => { if (install()) observer.disconnect(); });
    observer.observe(host, {childList:true,subtree:true});
})();
