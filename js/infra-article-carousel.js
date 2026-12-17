(() => {
    const rail = document.querySelector('[data-hub-article-rail]');
    const controls = document.querySelector('[data-hub-carousel-controls]');
    if (!rail || !controls) return;

    const prev = controls.querySelector('[data-hub-prev]');
    const next = controls.querySelector('[data-hub-next]');
    const count = controls.querySelector('[data-hub-position]');
    const cards = [...rail.querySelectorAll('.hub-slide')];
    let current = 0;
    let idleTimer;

    const slides = () => cards.filter(card => !card.hidden);
    const show = () => {
        const size = slides().length;
        current = Math.max(0, Math.min(current, size - 1));
        controls.hidden = size < 2;
        prev.disabled = current === 0;
        next.disabled = current >= size - 1;
        const position = `${size ? current + 1 : 0} / ${size}`;
        if (count.textContent !== position) count.textContent = position;
    };
    const go = (page, smooth = true) => {
        const visible = slides();
        current = Math.max(0, Math.min(page, visible.length - 1));
        if (visible[current]) {
            const left = rail.scrollLeft + visible[current].getBoundingClientRect().left
                - rail.getBoundingClientRect().left - rail.clientLeft;
            rail.scrollTo({left, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto'});
        } else {
            rail.scrollLeft = 0;
        }
        show();
    };
    prev.addEventListener('click', () => go(current - 1));
    next.addEventListener('click', () => go(current + 1));
    rail.addEventListener('scroll', () => {
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
            if (!rail.clientWidth) return;
            current = Math.round(rail.scrollLeft / rail.clientWidth);
            show();
        }, 110);
    }, {passive:true});
    rail.addEventListener('keydown', event => {
        if (event.target !== rail) return;
        const delta = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
        if (!delta) return;
        event.preventDefault();
        go(current + delta);
    });
    document.querySelector('.hub-filters')?.addEventListener('click', event => {
        if (event.target.closest('[data-filter]')) requestAnimationFrame(() => go(0, false));
    });
    if ('ResizeObserver' in window) new ResizeObserver(() => go(current,false)).observe(rail);
    window.addEventListener('pageshow', () => {
        if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
            requestAnimationFrame(() => requestAnimationFrame(() => go(0, false)));
        }
    });
    rail.classList.add('hub-carousel-ready');
    show();
})();
