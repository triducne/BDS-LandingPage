const normalizeSectionSearch = (text) => text.toLowerCase().normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();

document.querySelectorAll('[data-section-search]').forEach((section) => {
    const toggle = section.querySelector('.section-search-toggle');
    if (!toggle) return;
    const panel = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!panel || !section.contains(panel)) return;
    const form = panel.querySelector('.section-search-form');
    if (!form) return;
    const input = form.querySelector('[type="search"]');
    const status = panel.querySelector('.section-search-status');
    const results = panel.querySelector('.section-search-results');
    const carousel = section.querySelector('.project-carousel');
    if (!input || !status || !results || !carousel) return;
    const itemLabel = section.dataset.sectionSearch;
    const entries = new Map();

    section.querySelectorAll('.project-card-slide').forEach((card) => {
        const href = card.querySelector('a[href]').href;
        const title = card.querySelector('.home-card-heading, h5').textContent.trim();
        const description = card.querySelector('.project-description')?.textContent.trim() || '';
        entries.set(href, { title, description });
    });
    const extraLinks = section.querySelector('template.section-search-extra')?.content.querySelectorAll('a[href]') ?? [];
    extraLinks.forEach((link) => {
        const href = new URL(link.getAttribute('href'), document.baseURI).href;
        if (!entries.has(href)) {
            entries.set(href, { title: link.textContent.trim(), description: '' });
        }
    });
    const searchVocabulary = import('/js/search-synonyms.js?v=20261226').catch(() => null);
    const items = [...entries].map(([href, item]) => ({
        ...item,
        href,
        searchText: normalizeSectionSearch(`${item.title} ${item.description}`),
    }));

    async function showMatches() {
        const vocabulary = await searchVocabulary;
        const query = normalizeSectionSearch(input.value);
        results.replaceChildren();
        carousel.hidden = Boolean(query);
        if (!query) {
            status.textContent = '';
            return;
        }

        const words = query.split(' ');
        const matches = items.map(item => ({...item,rank:vocabulary?vocabulary.score(item.searchText,query):(words.every(word=>item.searchText.includes(word))?1:0)})).filter(item=>item.rank).sort((a,b)=>b.rank-a.rank);
        status.textContent = matches.length
            ? `Tìm thấy ${matches.length} ${itemLabel}`
            : `Không tìm thấy ${itemLabel} phù hợp.`;

        for (const match of matches) {
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.href = match.href;
            link.textContent = match.title;
            if (match.description) {
                const description = document.createElement('small');
                description.textContent = match.description;
                link.append(description);
            }
            item.append(link);
            results.append(item);
        }
    }

    function setOpen(open) {
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        if (open) {
            input.focus();
        } else {
            input.value = '';
            showMatches();
            toggle.focus();
        }
    }

    toggle.addEventListener('click', () => setOpen(panel.hidden));
    input.addEventListener('input', showMatches);
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        showMatches();
    });
    form.addEventListener('reset', (event) => {
        event.preventDefault();
        input.value = '';
        showMatches();
        input.focus();
    });
    panel.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            setOpen(false);
        }
    });
    toggle.hidden = false;
});
