// Keep homepage consultation links independent of the generic hash-reset handler.
(() => {
    const contact = document.getElementById('contact');
    if (!contact) return;
    const search = document.getElementById('project-search-input');
    const heading = contact.querySelector('h2') || contact;
    const homePaths = new Set(['/', '/index.html']);
    const viewport = window.visualViewport;
    let searchWasFocused = false;
    let cancelPending = () => {};

    const contactLink = (event) => {
        const link = event.target.closest?.('a[href]');
        if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return null;
        const url = new URL(link.href, location.href);
        return url.origin === location.origin && homePaths.has(url.pathname) && (!url.search || url.search === location.search) && url.hash === '#contact' ? link : null;
    };

    const scrollToContact = () => {
        const nav = document.querySelector('nav.site-info-navbar');
        const rect = nav?.getBoundingClientRect();
        const navBottom = rect && getComputedStyle(nav).visibility !== 'hidden' ? Math.max(0, rect.bottom) : 0;
        const top = contact.getBoundingClientRect().top + window.scrollY - navBottom - 12;
        window.scrollTo({top: Math.max(0, top), behavior: 'auto'});
    };

    const jump = ({keyboard = false, wasEditing = false, link = null} = {}) => {
        cancelPending();
        const active = document.activeElement;
        wasEditing ||= active === search;
        if (active === search) active.blur();
        if (keyboard) {
            if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
            heading.focus({preventScroll: true});
        } else {
            link?.blur();
        }
        const nav = link?.closest('.site-info-navbar');
        const menu = nav?.querySelector('.navbar-collapse.show');
        const toggler = nav?.querySelector('.navbar-toggler');
        const mobileMenu = menu && toggler && getComputedStyle(toggler).display !== 'none';
        let finished = false;
        let frame = 0, timer = 0, fallback = 0;
        const stop = () => {
            finished = true;
            cancelAnimationFrame(frame);
            clearTimeout(timer);
            clearTimeout(fallback);
            viewport?.removeEventListener('resize', onResize);
            document.removeEventListener('pointerdown', stop, true);
            document.removeEventListener('focusin', onFocus, true);
            menu?.removeEventListener('hidden.bs.collapse', move);
        };
        const move = () => {
            if (finished) return;
            scrollToContact();
        };
        const onFocus = (event) => {
            if (contact.contains(event.target) && event.target !== heading) stop();
        };
        const onResize = () => {
            clearTimeout(timer);
            timer = setTimeout(move, 90);
        };
        cancelPending = stop;
        // Recalculate once the mobile menu or iOS keyboard has finished closing.
        if (wasEditing || mobileMenu) {
            viewport?.addEventListener('resize', onResize, {passive: true});
            document.addEventListener('pointerdown', stop, true);
            document.addEventListener('focusin', onFocus, true);
            fallback = setTimeout(() => { move(); stop(); }, 600);
        }
        if (mobileMenu && window.bootstrap?.Collapse) {
            menu.addEventListener('hidden.bs.collapse', move, {once: true});
            window.bootstrap.Collapse.getOrCreateInstance(menu, {toggle: false}).hide();
        } else if (mobileMenu) {
            menu.classList.remove('show');
            toggler.setAttribute('aria-expanded', 'false');
        }
        frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => {
                move();
                if (!wasEditing && !mobileMenu) stop();
            });
        });
    };

    // On iOS the search input may lose focus before the click itself arrives.
    document.addEventListener('pointerdown', (event) => {
        searchWasFocused = Boolean(contactLink(event) && document.activeElement === search);
    }, true);
    document.addEventListener('click', (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        const link = contactLink(event);
        if (!link) return;
        event.preventDefault();
        const wasEditing = searchWasFocused || document.activeElement === search;
        searchWasFocused = false;
        jump({keyboard: event.detail === 0 && !event.pointerType, wasEditing, link});
    }, true);
    // Preserve direct visits and the existing project's form preselection.
    // The initial hash is not a hashchange; do not discard it before main.js reads it.
    if (location.hash === '#contact') {
        if (document.readyState === 'complete') jump();
        else window.addEventListener('load', () => jump(), {once: true});
    }
})();
