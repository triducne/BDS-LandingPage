const BACKEND_LEAD_URL = 'https://script.google.com/macros/s/AKfycbxv-4sksalpFZB44TkaJ2uz4UBjYIOLaZAeKizPf3nlO-SkoiRN45e9EbQ9k5GQ7aY/exec';

const HEADER_HASHES = ['#news', '#projects', '#about', '#contact'];
const isHeaderAnchor = (hash) => HEADER_HASHES.includes(hash);

// Ensure returned visits (back/forward or bfcache) don't restore scroll to a previous anchor
window.addEventListener('pageshow', (event) => {
    try {
        const navEntries = performance && performance.getEntriesByType ? performance.getEntriesByType('navigation') : [];
        const navType = (navEntries && navEntries[0] && navEntries[0].type) || '';if (event.persisted || navType === 'back_forward') {
            if (window.history && typeof window.history.replaceState === 'function') {
                window.history.replaceState(null, '', window.location.pathname + window.location.search);
            }
            window.scrollTo(0, 0);
        }
    } catch (e) {
        // ignore — best-effort only
    }

    // Runtime handler: allow removing the Zalo checkbox option via the 'Bỏ' button
    try {
        const removeBtn = document.getElementById('removeZaloBtn');
        if (removeBtn) {
            removeBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const input = document.getElementById('contactByZalo');
                if (input) input.checked = false;
                const wrapper = removeBtn.closest('.form-check');
                if (wrapper) wrapper.remove();
            });
        }
    } catch (err) {
        console.error('removeZaloBtn handler error', err);
    }
});

// Also handle popstate (back/forward) to aggressively remove header anchors when they appear
window.addEventListener('popstate', () => {
    try {if (isHeaderAnchor(window.location.hash)) {
            if (window.history && typeof window.history.replaceState === 'function') {
                window.history.replaceState(null, '', window.location.pathname + window.location.search);
            }
            window.scrollTo(0, 0);
        }
    } catch (e) {}
});

window.addEventListener('hashchange', () => {
    try {
        if (isHeaderAnchor(window.location.hash)) {
            if (window.history && typeof window.history.replaceState === 'function') {
                window.history.replaceState(null, '', window.location.pathname + window.location.search);
            }
            window.scrollTo(0, 0);
        }
    } catch (e) {}
});

document.addEventListener("DOMContentLoaded", async () => {
    if(!document.querySelector('#home-project-search, .project-search, [data-directory-search]')) {
        const localSearch = document.createElement('script');
        localSearch.src = '/js/page-local-search.js?v=20261226-synonyms';
        document.head.append(localSearch);
    }
    if (window.history && typeof window.history.scrollRestoration === 'string') {
        window.history.scrollRestoration = 'manual';
    }const loadHTMLIncludes = async () => {
        const includes = document.querySelectorAll('[data-include]');
        await Promise.all(Array.from(includes).map(async (el) => {
            const src = el.dataset.include;
            if (!src) return;
            try {
                const response = await fetch(src);
                if (!response.ok) {
                    throw new Error(`Failed to load include: ${src} (${response.status})`);
                }
                el.innerHTML = await response.text();
            } catch (error) {
                console.error('Error loading include', src, error);
            }
        }));
    };

    await loadHTMLIncludes();

    const currentInfoLink = Array.from(document.querySelectorAll('.site-info-navbar .nav-link'))
        .find(link => link.pathname === window.location.pathname && !link.hash);
    currentInfoLink?.setAttribute('aria-current', 'page');

    // Keep the fixed contact shortcuts out of the way of reading and form interactions.
    const floatingActions = document.querySelector('body > .floating, [data-include^="/shared/floating.html"] > .floating');
    if (floatingActions) {
        const smallScreen = matchMedia('(max-width: 991.98px)');
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
        const footer = document.querySelector('.site-footer');
        const homeHero = document.getElementById('home-opening');
        const desktopHome = () => homeHero && !smallScreen.matches;
        const homeContact = document.querySelector('#home-opening [data-wide="home-bio-contacts"], .hero.home-bio .home-bio-contacts');
        const homeContactLinks = [...(homeContact?.querySelectorAll('a[href^="tel:"], a[href^="https://zalo.me/"]') || [])];
        const fastContactPhone = matchMedia('(max-width: 767.98px), (max-width: 940px) and (orientation: landscape) and (pointer: coarse)');
        const homePage = document.body.classList.contains('homepage');
        const isFastContactPage = homePage || document.body.matches('.project-page.project-appearance');
        const searchPanels = Array.from(document.querySelectorAll('.project-search-results, .section-search-panel'));
        const protectedActions = Array.from(document.querySelectorAll('.section-search-toggle, .home-project-search, #form button[type="submit"], #leadForm button[type="submit"]'));
        const overlapsAction = () => {
            const fixed = floatingActions.getBoundingClientRect();
            return protectedActions.some((action) => {
                if (!isOnScreen(action)) return false;
                const target = action.getBoundingClientRect();
                return target.right + 8 > fixed.left && target.left - 8 < fixed.right
                    && target.bottom + 10 > fixed.top && target.top - 10 < fixed.bottom;
            });
        };
        const visual = window.visualViewport;
        let scrolling = false;
        let idleTimer = 0;
        let frame = 0;
        let lastHidden;
        const isOnScreen = (node) => {
            if (!node || node.hidden) return false;
            const rect = node.getBoundingClientRect();
            const top = visual?.offsetTop || 0;
            return rect.height > 0 && rect.bottom > top && rect.top < top + (visual?.height || innerHeight) - 10;
        };
        const hasPassedHomeContacts = () => {
            const top = visual?.offsetTop || 0;
            const nav = document.querySelector('.site-info-navbar');
            const navBottom = nav && getComputedStyle(nav).visibility === 'visible' ? nav.getBoundingClientRect().bottom : top;
            const visibleTop = Math.max(top, navBottom);
            return homeContactLinks.length > 0 && homeContactLinks.every((link) => {
                const rect = link.getBoundingClientRect();
                return rect.height > 0 && rect.bottom <= visibleTop;
            });
        };
        const render = () => {
            frame = 0;
            const focused = document.activeElement;
            const editing = focused?.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, select, [contenteditable="true"]');
            // A keyboard user already on a contact link can finish using it.
            const phoneHome = homePage && fastContactPhone.matches && homeContactLinks.length > 0;
            const mobileBlocked = phoneHome
                ? scrolling || !hasPassedHomeContacts() || overlapsAction()
                : smallScreen.matches && (scrolling || overlapsAction() || (homeContact?.matches('.home-bio-contacts') && isOnScreen(homeContact)));
            const desktopContactBlocked = desktopHome() && (scrolling || homeHero.getBoundingClientRect().bottom > (visual?.offsetTop || 0));
            const hidden = !floatingActions.contains(focused) && Boolean(editing || isOnScreen(footer)
                || searchPanels.some(isOnScreen) || isOnScreen(document.querySelector('.lead-project-picker[open] .lead-project-panel')) || mobileBlocked || desktopContactBlocked);
            if (lastHidden === hidden) return;
            lastHidden = hidden;
            floatingActions.classList.toggle('is-hidden', hidden);
            floatingActions.inert = hidden;
            floatingActions.style.opacity = hidden ? '0' : '';
            floatingActions.style.transform = hidden ? 'translateY(8px)' : '';
            floatingActions.style.pointerEvents = hidden ? 'none' : '';
            floatingActions.setAttribute('data-contact-ready', '');
        };
        const queue = () => { if (!frame) frame = requestAnimationFrame(render); };
        const endContactScroll = () => {
            clearTimeout(idleTimer);
            scrolling = false;
            queue();
        };
        const onScroll = () => {
            const desktop = desktopHome();
            if (smallScreen.matches || desktop) {
                scrolling = true;
                clearTimeout(idleTimer);
                const delay = desktop ? 160 : fastContactPhone.matches && isFastContactPage ? (homePage ? 160 : 240) : 720;
                idleTimer = setTimeout(endContactScroll, delay);
            }
            queue();
        };
        if (isFastContactPage) {
            document.addEventListener('scrollend', (event) => {
                if (event.target === document && fastContactPhone.matches && scrolling) endContactScroll();
            }, {passive:true});
        }
        document.addEventListener('toggle', event => {
            if (event.target.matches?.('.lead-project-picker')) queue();
        }, true);
        const syncMotion = () => { floatingActions.style.transition = reducedMotion.matches ? 'none' : ''; };
        syncMotion();
        reducedMotion.addEventListener?.('change', syncMotion);
        window.addEventListener('scroll', onScroll, {passive:true});
        window.addEventListener('resize', queue, {passive:true});
        visual?.addEventListener('resize', queue, {passive:true});
        for (const event of ['focusin','focusout','input','search','click','keydown']) {
            document.addEventListener(event, queue);
        }
        if ('MutationObserver' in window) {
            const observer = new MutationObserver(queue);
            for (const panel of searchPanels) observer.observe(panel, {attributes:true,attributeFilter:['hidden']});
        }
        render();
    }

    // Keep the initial viewport position intact while the page content loads.
    // Forcing scroll to top during this phase can cause visible jumpiness on mobile Safari.

    // Only clear #news when the URL actually contains it on load.
    const NAVBAR_OFFSET = 96;
    const scrollToTarget = (target, smooth = true) => {
        const scrollTop = target.getBoundingClientRect().top + window.pageYOffset - NAVBAR_OFFSET;
        window.scrollTo({ top: Math.max(0, scrollTop), behavior: smooth ? 'smooth' : 'auto' });
    };

    const initAnchorNav = () => {
        document.querySelectorAll('a.nav-link[href^="#"]').forEach(link => {
            const href = link.getAttribute('href');
            if (!href || href.length <= 1) return;
            const targetId = href.slice(1);
            const target = document.getElementById(targetId);
            if (!target) return;

            link.addEventListener('click', (event) => {
                event.preventDefault();
                scrollToTarget(target);
                if (window.history && typeof window.history.replaceState === 'function') {
                    window.history.replaceState(null, '', window.location.pathname + window.location.search);
                }
            });
        });
    };

    initAnchorNav();

    if (document.body.classList.contains('homepage')) {
        const newsJump = document.querySelector('.site-info-navbar [data-news-jump]');
        newsJump?.addEventListener('click', () => {
            const menu = newsJump.closest('.navbar-collapse');
            if (menu?.classList.contains('show') && window.bootstrap?.Collapse) {
                window.bootstrap.Collapse.getOrCreateInstance(menu, {toggle: false}).hide();
            }
        });
    }

    // Don't auto-scroll to hash on initial page load
    // This prevents jumping on fresh visits
    // Users can still navigate by clicking links or directly using anchors

    const form = document.getElementById("leadForm");

    // Preserve the originating project, without locking the visitor to that choice.
    const leadProjects = new Map([
        ['the-win-city', 'The Win City'],
        ['tt-genesis', 'TT Genesis'],
        ['khai-hoan-prime', 'Khải Hoàn Prime'],
        ['terra-luxury', 'Terra Luxury'],
        ['arcadia-at-lavila', 'Arcadia At Lavila'],
        ['vlasta-premier', 'Vlasta Premier'],
        ['sunshine-sky-city', 'Sunshine Sky City'],
        ['noble-crystal-riverside', 'Noble Crystal Riverside'],
        ['the-peak-garden', 'The Peak Garden'],
        ['destino-centro', 'Destino Centro'],
    ]);
    const projectSlug = pathname => pathname.match(/^\/([a-z0-9-]+)\.html$/)?.[1] || '';
    const previousPage = document.referrer ? new URL(document.referrer) : null;
    const sourceSlug = previousPage?.origin === location.origin ? projectSlug(previousPage.pathname) : '';
    const requestedSlug = new URLSearchParams(location.search).get('du-an');
    const incomingSlug = leadProjects.has(requestedSlug) ? requestedSlug : sourceSlug;
    const currentSlug = projectSlug(location.pathname);
    const projectField = form?.querySelector('#project[name="project"]');

    if (leadProjects.has(currentSlug) && projectField?.type === 'hidden' &&
            projectField.value === leadProjects.get(currentSlug)) {
        const select = document.createElement('select');
        select.id = projectField.id;
        select.name = projectField.name;
        select.className = 'form-select mb-3';
        select.setAttribute('aria-label', 'Dự án quan tâm');
        select.add(new Option('Cần tư vấn chọn dự án', ''));
        for (const name of leadProjects.values()) {
            const isCurrent = name === projectField.value;
            select.add(new Option(name, name, isCurrent, isCurrent));
        }
        projectField.replaceWith(select);
    } else if (document.body.classList.contains('homepage') && projectField instanceof HTMLSelectElement &&
               !projectField.value && (location.hash === '#contact' || leadProjects.has(requestedSlug))) {
        const name = leadProjects.get(incomingSlug);
        if (Array.from(projectField.options).some(option => option.value === name)) {
            projectField.value = name;
            projectField.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    const leadSelect = form?.querySelector('select#project[name="project"]');
    if (leadSelect) {
        leadSelect.insertAdjacentHTML('afterend', '<details class="lead-project-picker mb-3"><summary class="form-select" aria-controls="lead-project-options"><span>Dự án quan tâm</span><strong data-project-value hidden></strong></summary><div id="lead-project-options" class="lead-project-panel"><label class="visually-hidden" for="lead-project-search">Tìm theo tên dự án</label><input id="lead-project-search" class="form-control" type="search" autocomplete="off" placeholder="Tìm theo tên dự án…"><p class="lead-project-status" role="status"></p><div class="lead-project-results" role="group" aria-label="Chọn dự án"></div><button class="lead-project-guidance" type="button">Cần tư vấn chọn dự án</button></div></details>');
        const picker = leadSelect.nextElementSibling;
        const trigger = picker.querySelector('summary');
        const value = picker.querySelector('[data-project-value]');
        const input = picker.querySelector('input[type="search"]');
        const status = picker.querySelector('[role="status"]');
        const results = picker.querySelector('.lead-project-results');
        const guidance = picker.querySelector('.lead-project-guidance');
        const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
        const options = Array.from(leadSelect.options).filter(option => option.value);
        let wantsGuidance = false;
        let shown = [];
        const sync = () => {
            value.textContent = leadSelect.value ? leadSelect.selectedOptions[0].textContent.trim() : wantsGuidance ? guidance.textContent : '';
            value.hidden = !value.textContent;
            if (picker.open) render();
        };
        const choose = selected => {
            wantsGuidance = !selected;
            leadSelect.value = selected;
            picker.open = false;
            leadSelect.dispatchEvent(new Event('change', {bubbles: true}));
            trigger.focus({preventScroll: true});
        };
        const makeOption = option => {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = option.textContent.trim();
            button.setAttribute('aria-pressed', String(option.value === leadSelect.value));
            button.addEventListener('click', () => choose(option.value));
            return button;
        };
        function render() {
            const term = normalize(input.value);
            if (!term) {
                const ranking = [leadSelect.value, 'Arcadia At Lavila', 'The Win City', 'TT Genesis'];
                shown = [...new Set(ranking)].map(name => options.find(option => option.value === name)).filter(Boolean).concat(options);
                shown = [...new Set(shown)].slice(0, 3);
                status.textContent = shown.length ? 'Gợi ý nhanh' : 'Chưa có dự án để chọn.';
            } else {
                const words = term.split(' ');
                const matches = options.filter(option => words.every(word => normalize(option.textContent).includes(word)));
                matches.sort((a, b) => Number(normalize(b.textContent).startsWith(term)) - Number(normalize(a.textContent).startsWith(term)));
                shown = matches.slice(0, 5);
                status.textContent = !matches.length ? 'Không tìm thấy dự án. Thử tên khác nhé.'
                    : matches.length > 5 ? 'Hiện 5/' + matches.length + ' kết quả. Gõ thêm để lọc.'
                    : matches.length + ' kết quả';
            }
            results.replaceChildren(...shown.map(makeOption));
            guidance.setAttribute('aria-pressed', String(wantsGuidance && !leadSelect.value));
        }
        trigger.addEventListener('click', event => {
            event.preventDefault();
            picker.open = !picker.open;
            if (picker.open) {
                input.value = '';
                render();
                if (matchMedia('(pointer: fine)').matches) input.focus({preventScroll: true});
            }
        });
        trigger.addEventListener('keydown', event => {
            if (event.key !== 'ArrowDown') return;
            event.preventDefault();
            if (!picker.open) {
                picker.open = true;
                input.value = '';
                render();
            }
            input.focus({preventScroll: true});
        });
        input.addEventListener('input', render);
        input.addEventListener('keydown', event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                if (!event.isComposing && normalize(input.value) && shown.length === 1) choose(shown[0].value);
            } else if (event.key === 'ArrowDown' && results.firstElementChild) {
                event.preventDefault();
                results.firstElementChild.focus();
            }
        });
        picker.addEventListener('keydown', event => {
            if (event.key === 'Escape' && picker.open) {
                event.preventDefault();
                picker.open = false;
                trigger.focus({preventScroll: true});
            }
        });
        document.addEventListener('pointerdown', event => {
            if (picker.open && !picker.contains(event.target)) picker.open = false;
        });
        guidance.addEventListener('click', () => choose(''));
        leadSelect.addEventListener('change', sync);
        form.addEventListener('reset', () => {
            wantsGuidance = false;
            picker.open = false;
            setTimeout(sync, 0);
        });
        sync();
        leadSelect.hidden = true;
    }

    // Carry a known project through the standalone Contact page to the homepage form.
    if (location.pathname === '/contact.html' && leadProjects.has(incomingSlug)) {
        for (const link of document.querySelectorAll('a[href="/#contact"]')) {
            const target = new URL(link.href);
            target.searchParams.set('du-an', incomingSlug);
            link.href = target.pathname + target.search + target.hash;
        }
    }

    // Ensure checkbox rows in the lead form are clickable (defensive runtime fix)
    (function ensureLeadFormCheckboxesClickable(){
        const leadFormContainer = document.querySelector('#form .contact-form') || document.querySelector('#form');
        if (!leadFormContainer) return;
        const rows = leadFormContainer.querySelectorAll('.form-check.custom-check');
        rows.forEach(row => {
            try {
                row.style.pointerEvents = 'auto';
                if (!row.style.position) row.style.position = 'relative';
                row.style.zIndex = '9999';
                // make the whole row toggle the checkbox when clicked
                row.setAttribute('tabindex', '0');
                row.addEventListener('click', (e) => {
                    const input = row.querySelector('input[type="checkbox"]');
                    if (!input) return;
                    if (e.target === input) return; // let native behavior run
                    e.preventDefault();
                    input.checked = !input.checked;
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                });
                // keyboard accessibility: Space or Enter toggles
                row.addEventListener('keydown', (e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        const input = row.querySelector('input[type="checkbox"]');
                        if (!input) return;
                        input.click();
                    }
                });
            } catch (err) {
                // defensive: don't break main script
                console.error('ensureLeadFormCheckboxesClickable error', err);
            }
        });
    })();

    if (form) {
        const btn = form.querySelector('button[type="submit"], button:not([type])');
        const originalText = btn ? btn.innerText : '';
        let pendingLeadId = '';
        let pendingLeadKey = '';

        form.addEventListener("submit", async (e) => {

        e.preventDefault();

        const name =
            document.getElementById("name")?.value.trim();

        const phone =
            document.getElementById("phone")?.value.trim();

        const project =
            document.getElementById("project")?.value || "";

        const contactByZalo =
            document.getElementById("contactByZalo")?.checked ? 'yes' : 'no';

        const financeAdvice =
            document.getElementById("financeAdvice")?.checked ? 'yes' : 'no';

        if (!name) {
            alert("Vui lòng nhập họ tên");
            return;
        }

        if (!phone) {
            alert("Vui lòng nhập số điện thoại");
            return;
        }

        if (!/^[0-9+\s()-]{8,15}$/.test(phone)) {
            alert("Số điện thoại không hợp lệ");
            return;
        }

        const leadKey = JSON.stringify([name, phone, project, contactByZalo, financeAdvice]);
        if (pendingLeadKey !== leadKey || !pendingLeadId) {
            pendingLeadId = typeof crypto.randomUUID === 'function'
                ? crypto.randomUUID()
                : Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
            pendingLeadKey = leadKey;
        }
        btn.disabled = true;
        btn.innerText = "ĐANG GỬI...";
        document.getElementById("message")?.replaceChildren();

        try {
            const params = new URLSearchParams({
                name,
                phone,
                project,
                contactByZalo,
                financeAdvice,
                path: window.location.pathname || '/',
                requestId: pendingLeadId,
            });

            const response = await fetch(BACKEND_LEAD_URL, {
                method: 'POST',
                mode: 'cors',
                credentials: 'omit',
                referrerPolicy: 'no-referrer',
                body: params,
            });
            const result = await response.json().catch(() => null);
            const success = response.ok && result?.success === true;
            const message = document.getElementById('message');

            if (!success) {
                if (message) {
                    message.innerHTML = '<div class="alert alert-danger mt-3" role="alert">Không thể lưu đăng ký. Anh/chị vui lòng thử lại.</div>';
                }
                return;
            }

            pendingLeadId = '';
            pendingLeadKey = '';
            form.reset();
            const currentPage = window.location.pathname || '/index.html';
            const normalizedPage = currentPage.startsWith('/') ? currentPage : `/${currentPage}`;
            try {
                sessionStorage.setItem('leadProject', project || '');
                sessionStorage.setItem('leadReturnUrl', normalizedPage);
            } catch (storageError) {
                console.warn('Unable to persist lead thank-you state', storageError);
            }
            window.location.href = '/thank-you.html';

        } catch (error) {

            console.error(error);

            const message = document.getElementById("message");

            if (message) {
                message.innerHTML = `
                <div class="alert alert-danger mt-3">
                    ❌ Không thể gửi dữ liệu.
                    Vui lòng thử lại sau.
                </div>
                `;
            }

        } finally {

            btn.disabled = false;
            btn.innerText = originalText;

        }

    });
    }

    const syncCarouselThumbnails = (carouselId) => {
        const carouselEl = document.getElementById(carouselId);
        if (!carouselEl) return;

        const thumbs = carouselEl.querySelectorAll('.carousel-thumb-btn');
        const carouselInstance = (window.bootstrap && window.bootstrap.Carousel)
            ? window.bootstrap.Carousel.getOrCreateInstance(carouselEl)
            : null;

        const setActiveThumb = (index) => {
            thumbs.forEach((thumb, i) => {
                thumb.classList.toggle('active', i === index);
            });
        };

        if (carouselInstance) {
            carouselEl.addEventListener('slid.bs.carousel', (event) => {
                setActiveThumb(event.to);
            });
        }

        const indicatorButtons = carouselEl.querySelectorAll('[data-bs-slide-to]');

        thumbs.forEach((thumb, index) => {
            thumb.addEventListener('click', (event) => {
                event.preventDefault();
                if (carouselInstance && typeof carouselInstance.to === 'function') {
                    carouselInstance.to(index);
                } else if (indicatorButtons[index]) {
                    indicatorButtons[index].click();
                }
                setActiveThumb(index);
            });
        });
    };

    const syncCarouselTracker = (carouselEl) => {
        const carouselId = carouselEl.id;
        const items = Array.from(carouselEl.querySelectorAll(':scope > .carousel-inner > .carousel-item'));
        const total = items.length;
        if (total < 2 || carouselEl.dataset.positionCounterReady === 'true') return;

        const progressFill = document.getElementById(`${carouselId}-progress`);
        let counter = document.getElementById(`${carouselId}-counter`);
        if (!counter) {
            counter = document.createElement('div');
            counter.id = `${carouselId}-counter`;
            carouselEl.after(counter);
        }
        counter.classList.add('site-carousel-position');
        const makePart = (type, value) => {
            const part = document.createElement('span');
            part.className = `site-carousel-${type}`;
            part.textContent = value;
            part.setAttribute('aria-hidden', 'true');
            return part;
        };
        const current = makePart('current', '');
        const divider = makePart('divider', '/');
        const count = makePart('total', String(total).padStart(2, '0'));
        const status = document.createElement('span');
        status.className = 'site-carousel-sr';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-atomic', 'true');
        // Auto-playing slides must not announce repeatedly while visitors are reading.
        if (carouselEl.getAttribute('data-bs-ride') === 'carousel') status.setAttribute('aria-live', 'off');
        counter.replaceChildren(current, divider, count, status);
        carouselEl.dataset.positionCounterReady = 'true';

        const updateTracker = (index) => {
            if (!Number.isInteger(index) || index < 0 || index >= total) return;
            if (progressFill) progressFill.style.width = `${((index + 1) / total) * 100}%`;
            const number = index + 1;
            current.textContent = String(number).padStart(2, '0');
            const spoken = `Ảnh ${number} trên ${total}.`;
            if (status.textContent !== spoken) status.textContent = spoken;
        };
        updateTracker(Math.max(0, items.findIndex((item) => item.classList.contains('active'))));
        carouselEl.addEventListener('slid.bs.carousel', (event) => {
            if (event.target === carouselEl) updateTracker(event.to);
        });
    };

    // Initialize single-frame payment tabs
    const initPaymentTabs = () => {
        const frame = document.querySelector('.payment-frame');
        if (!frame) return;

        const tabs = frame.querySelectorAll('.tab-btn');
        const panels = frame.querySelectorAll('.pay-panel');

        const activate = (targetId) => {
            tabs.forEach(t => t.classList.toggle('active', t.dataset.target === targetId));
            panels.forEach(p => p.classList.toggle('active', p.id === targetId));
            // smooth scroll into view on small screens
            const activePanel = frame.querySelector(`#${targetId}`);
            if (activePanel) {
                activePanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        };

        tabs.forEach(t => {
            t.addEventListener('click', (e) => {
                const target = t.dataset.target;
                if (!target) return;
                activate(target);
            });
        });
    };

    const initLocationTabs = () => {
        const tabs = document.querySelectorAll('.location-tab');
        const panels = document.querySelectorAll('.location-panel');
        if (!tabs.length || !panels.length) return;

        const activate = (targetId) => {
            tabs.forEach(tab => tab.classList.toggle('active', tab.dataset.target === targetId));
            panels.forEach(panel => panel.classList.toggle('active', panel.id === targetId));
            const activePanel = document.getElementById(targetId);
            if (activePanel) {
                activePanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        };

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const target = tab.dataset.target;
                if (!target) return;
                activate(target);
            });
        });
    };

    initLocationTabs();
    const initAmenityTabs = () => {
        const tabs = document.querySelectorAll('.amenities-tab');
        const panels = document.querySelectorAll('.amenity-panel');
        if (!tabs.length || !panels.length) return;

        const activate = (targetId) => {
            tabs.forEach(tab => tab.classList.toggle('active', tab.dataset.target === targetId));
            panels.forEach(panel => panel.classList.toggle('active', panel.id === targetId));
            const activePanel = document.getElementById(targetId);
            if (activePanel) {
                activePanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        };

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const target = tab.dataset.target;
                if (!target) return;
                activate(target);
            });
        });
    };

    initAmenityTabs();

    const initSpecSelectors = () => {
        const specSelectors = document.querySelectorAll('.spec-selector');
        specSelectors.forEach(selector => {
            const dropdownToggle = selector.querySelector('.spec-dropdown-toggle');
            const layoutMenu = selector.querySelector('.spec-layout-menu');
            const layoutButtons = selector.querySelectorAll('.spec-layout-btn');
            const resultCard = selector.querySelector('.spec-result-card');
            const resultTitle = selector.querySelector('.spec-result-title');
            const resultSize = selector.querySelector('.spec-result-size');
            if (!dropdownToggle || !layoutMenu || !layoutButtons.length || !resultCard || !resultTitle || !resultSize) return;

            const layouts = Array.from(layoutButtons).map(btn => ({
                label: btn.dataset.label || btn.textContent.trim(),
                price: btn.dataset.price || btn.dataset.size || ''
            }));

            dropdownToggle.addEventListener('click', () => {
                const expanded = dropdownToggle.getAttribute('aria-expanded') === 'true';
                dropdownToggle.setAttribute('aria-expanded', String(!expanded));
                layoutMenu.hidden = !layoutMenu.hidden;
            });

            const showResult = (index) => {
                const layout = layouts[index];
                if (!layout) return;
                layoutButtons.forEach((btn, idx) => btn.classList.toggle('active', idx === index));
                dropdownToggle.querySelector('span').textContent = layout.label;
                resultTitle.textContent = layout.label;
                resultSize.textContent = layout.price;
                resultCard.style.display = 'block';
            };

            layoutButtons.forEach((btn, index) => {
                btn.addEventListener('click', () => {
                    dropdownToggle.setAttribute('aria-expanded', 'false');
                    layoutMenu.hidden = true;
                    showResult(index);
                });
            });
        });
    };

    initSpecSelectors();
    syncCarouselThumbnails('amenitiesCarousel');
    syncCarouselThumbnails('apartmentCarousel');
    syncCarouselThumbnails('paymentCarousel');
    syncCarouselThumbnails('scheduleCarousel');
    syncCarouselThumbnails('legalCarousel');

    document.querySelectorAll('.carousel.slide[id]').forEach(syncCarouselTracker);

    const initCarousel = (sectionId) => {
        const section = document.getElementById(sectionId);
        if (!section) return;

        const track = section.querySelector('.project-carousel-track');
        const prev = section.querySelector('.carousel-nav-prev');
        const next = section.querySelector('.carousel-nav-next');
        const dotsContainer = section.querySelector('.carousel-dots');
        const counter = section.querySelector('.home-card-counter');
        const counterCurrent = counter?.querySelector('[data-carousel-current]');
        const counterTotal = counter?.querySelector('[data-carousel-total]');
        const counterStatus = counter?.querySelector('[data-carousel-status]');
        const cards = Array.from(section.querySelectorAll('.project-card-slide'));

        if (!track || !prev || !next || cards.length === 0) return;

        const homeRail = (sectionId === 'projects' || sectionId === 'news') && document.body.classList.contains('homepage');
        if (homeRail) {
            const phone = matchMedia('(max-width: 991.98px), (pointer: coarse)');
            const lockVerticalOffset = () => {
                if (phone.matches && track.scrollTop !== 0) track.scrollTop = 0;
            };
            track.addEventListener('scroll', lockVerticalOffset, {passive:true});
            lockVerticalOffset();
        }

        let groupSize = window.innerWidth < 768 ? 1 : 2;
        let pages = Math.max(1, Math.ceil(cards.length / groupSize));
        let activePage = 0;

        const pagesHost = homeRail ? section.querySelector('[data-home-card-pages]') : null;
        let pageWindowKey = '';
        let railIdleTimer;

        const buildPageButton = (page) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.page = String(page);
            button.textContent = String(page + 1);
            button.setAttribute('aria-label', `Đến nhóm ${page + 1} trên ${pages}`);
            return button;
        };

        const visiblePageNumbers = () => {
            if (pages <= 4) return Array.from({length: pages}, (_, i) => i);
            const last = pages - 1;
            if (activePage <= 1 || activePage >= last - 1) return [0, 1, -1, last - 1, last];
            if (activePage < pages / 2) {
                return [activePage - 1, activePage, -1, last - 1, last];
            }
            return [0, 1, -1, activePage, Math.min(last, activePage + 1)];
        };

        const renderPageChooser = () => {
            if (!pagesHost) return;
            const windowPages = visiblePageNumbers();
            const key = `${pages}:${windowPages.join(',')}`;
            if (key !== pageWindowKey) {
                const focused = pagesHost.contains(document.activeElement) ? document.activeElement : null;
                const pageWithFocus = focused?.dataset.page;
                pageWindowKey = key;
                const fragment = document.createDocumentFragment();
                for (const page of windowPages) {
                    if (page !== -1) {
                        fragment.appendChild(buildPageButton(page));
                        continue;
                    }
                    const menu = document.createElement('details');
                    menu.className = 'home-card-page-menu';
                    const summary = document.createElement('summary');
                    summary.textContent = '…';
                    summary.setAttribute('aria-label', 'Chọn nhanh nhóm thẻ');
                    const all = document.createElement('div');
                    all.className = 'home-card-all-pages';
                    for (let i = 0; i < pages; i++) all.appendChild(buildPageButton(i));
                    menu.append(summary, all);
                    fragment.appendChild(menu);
                }
                pagesHost.replaceChildren(fragment);
                if (focused) {
                    const replacement = pageWithFocus != null
                        ? pagesHost.querySelector(`:scope > button[data-page="${pageWithFocus}"]`)
                        : pagesHost.querySelector('summary');
                    (replacement || pagesHost.querySelector(`:scope > button[data-page="${activePage}"]`))
                        ?.focus({preventScroll: true});
                }
            }
            pagesHost.querySelectorAll('button[data-page]').forEach(button => {
                if (Number(button.dataset.page) === activePage) button.setAttribute('aria-current', 'page');
                else button.removeAttribute('aria-current');
            });
        };

        if (pagesHost) {
            pagesHost.addEventListener('click', event => {
                const item = event.target.closest('button[data-page]');
                if (!item) return;
                const menu = item.closest('details');
                scrollToPage(Number(item.dataset.page));
                if (menu) {
                    pagesHost.querySelector('details')?.removeAttribute('open');
                    pagesHost.querySelector(`:scope > button[data-page="${activePage}"]`)
                        ?.focus({preventScroll: true});
                }
            });
            pagesHost.addEventListener('keydown', event => {
                if (event.key !== 'Escape') return;
                const menu = pagesHost.querySelector('details[open]');
                if (!menu) return;
                menu.open = false;
                menu.querySelector('summary')?.focus({preventScroll: true});
            });
            document.addEventListener('click', event => {
                if (!pagesHost.contains(event.target)) pagesHost.querySelector('details[open]')?.removeAttribute('open');
            });
            // Wait for a native swipe or smooth scroll to settle before reading the active group.
            track.addEventListener('scroll', () => {
                clearTimeout(railIdleTimer);
                railIdleTimer = setTimeout(() => {
                    const maximum = Math.max(0, track.scrollWidth - track.clientWidth);
                    const left = track.scrollLeft;
                    let nearest = 0;
                    if (maximum > 2 && left >= maximum - 2) {
                        nearest = pages - 1;
                    } else if (left > 2) {
                        const box = track.getBoundingClientRect();
                        const pad = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
                        let best = Infinity;
                        for (let page = 0; page < pages; page++) {
                            const card = cards[Math.min(page * groupSize, cards.length - 1)];
                            const goal = Math.min(maximum, Math.max(0, left + card.getBoundingClientRect().left - box.left - track.clientLeft - pad));
                            const delta = Math.abs(goal - left);
                            if (delta < best) { nearest = page; best = delta; }
                        }
                    }
                    if (nearest !== activePage) {
                        activePage = nearest;
                        updateButtons();
                        updateDots();
                    }
                }, 140);
            }, {passive: true});
        }

        const createDots = () => {
            if (!dotsContainer) return;
            dotsContainer.innerHTML = '';
            for (let page = 0; page < pages; page++) {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.className = page === activePage ? 'active' : '';
                if (homeRail) {
                    const label = sectionId === 'projects' ? 'Dự án nổi bật' : 'Tin tức thị trường';
                    dot.setAttribute('aria-label', `${label}: nhóm ${page + 1} trên ${pages}`);
                    if (page === activePage) dot.setAttribute('aria-current', 'true');
                }
                dot.addEventListener('click', () => {
                    scrollToPage(page);
                });
                dotsContainer.appendChild(dot);
            }
        };

        const updateDots = () => {
            renderPageChooser();
            if (counter && counterCurrent && counterTotal && counterStatus) {
                const current = activePage + 1;
                const label = sectionId === 'projects' ? 'Dự án nổi bật' : 'Tin tức thị trường';
                const position = groupSize === 1 ? 'thẻ' : 'nhóm thẻ';
                const text = `${label}: ${position} ${current} trên ${pages}.`;
                counterCurrent.textContent = String(current).padStart(2, '0');
                counterTotal.textContent = String(pages).padStart(2, '0');
                if (counterStatus.textContent !== text) counterStatus.textContent = text;
                counter.hidden = false;
            }
            if (!dotsContainer) return;
            Array.from(dotsContainer.children).forEach((dot, index) => {
                const isCurrent = index === activePage;
                dot.classList.toggle('active', isCurrent);
                if (homeRail) {
                    if (isCurrent) dot.setAttribute('aria-current', 'true');
                    else dot.removeAttribute('aria-current');
                }
            });
        };

        const updateButtons = () => {
            prev.disabled = activePage <= 0;
            next.disabled = activePage >= pages - 1;
        };

        let activeObserver;
        const observeCards = () => {
            if (pagesHost) return;
            if (activeObserver) {
                activeObserver.disconnect();
            }

            activeObserver = new IntersectionObserver((entries) => {
                const visibleEntry = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

                if (!visibleEntry) return;

                const index = cards.indexOf(visibleEntry.target);
                if (index < 0) return;

                const newPage = Math.floor(index / groupSize);
                if (newPage !== activePage) {
                    activePage = Math.max(0, Math.min(newPage, pages - 1));
                    updateButtons();
                    updateDots();
                }
            }, {
                root: track,
                threshold: [0.55, 0.75]
            });

            cards.forEach((card) => activeObserver.observe(card));
        };

        const scrollToPage = (page, smooth = true) => {
            const isMobile = window.innerWidth < 768;
            activePage = Math.max(0, Math.min(page, pages - 1));
            const index = activePage * groupSize;
            const card = cards[Math.min(index, cards.length - 1)];
            if (card) {
                const noMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
                const behavior = (smooth && !isMobile && !noMotion) ? 'smooth' : 'auto';
                if (homeRail) {
                    // Scroll only the card rail; scrollIntoView can also scroll the page vertically.
                    const padding = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
                    const offset = card.getBoundingClientRect().left - track.getBoundingClientRect().left;
                    const left = track.scrollLeft + offset - track.clientLeft - padding;
                    track.scrollTo({left: Math.max(0, left), top: 0, behavior});
                } else {
                    card.scrollIntoView({behavior, inline: 'start', block: 'nearest'});
                }
            }
            updateButtons();
            updateDots();
        };

        prev.addEventListener('click', () => {
            if (!prev.disabled) {
                scrollToPage(activePage - 1);
            }
        });
        next.addEventListener('click', () => {
            if (!next.disabled) {
                scrollToPage(activePage + 1);
            }
        });

        // Recompute groupSize/pages on resize - debounced and performance optimized
        let resizeTimeout;
        let isRecomputing = false;
        const recompute = () => {
            if (isRecomputing) return;
            isRecomputing = true;
            requestAnimationFrame(() => {
                groupSize = window.innerWidth < 768 ? 1 : 2;
                pages = Math.max(1, Math.ceil(cards.length / groupSize));
                if (activePage >= pages) activePage = pages - 1;
                createDots();
                updateButtons();
                updateDots();
                observeCards();
                isRecomputing = false;
            });
        };

        if (pagesHost && sectionId === 'news') {
            window.addEventListener('pageshow', () => {
                if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
                    requestAnimationFrame(() => requestAnimationFrame(() => scrollToPage(0, false)));
                }
            });
        }

        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(recompute, 200);
        }, { passive: true });

        createDots();
        observeCards();
        updateButtons();
        updateDots();
    };

    initCarousel('projects');
    initCarousel('news');

    // init single-panel payment switcher - defer to idle time on mobile
    if ('requestIdleCallback' in window) {
        requestIdleCallback(() => initPaymentTabs(), { timeout: 2000 });
    } else {
        initPaymentTabs();
    }

});

// Hide empty .info-box elements, but keep boxes containing embedded media.
(() => {
    const hideEmptyInfoBoxes = () => {
        document.querySelectorAll('.info-box').forEach(el => {
            const text = (el.innerText || el.textContent || '').replace(/\u00A0/g, '').trim();
            const hasEmbeddedMedia = el.querySelector('iframe, video, audio, object, embed') !== null;
            if (text.length === 0 && !hasEmbeddedMedia) {
                el.classList.add('empty');
            } else {
                el.classList.remove('empty');
            }
        });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', hideEmptyInfoBoxes);
    } else {
        hideEmptyInfoBoxes();
    }

    // Observe changes inside info-boxes (for any dynamic content)
    const observer = new MutationObserver(hideEmptyInfoBoxes);
    document.querySelectorAll('.info-box').forEach(node => {
        observer.observe(node, { childList: true, subtree: true, characterData: true });
    });
})();

// Init scrollable FAQ sidebar and interactions
function initFaqSidebar(){
    try{
        const faqSection = document.getElementById('faq');
        if(!faqSection) return;
        const details = Array.from(faqSection.querySelectorAll('.faq-list details'));
        const navList = document.getElementById('faq-nav-list');
        if(!navList || !details.length) return;

        navList.innerHTML = '';

        details.forEach((detail, idx) => {
            const summary = detail.querySelector('summary');
            const text = summary ? summary.textContent.trim() : `Câu hỏi ${idx+1}`;
            const li = document.createElement('li');
            li.textContent = text;
            li.tabIndex = 0;
            li.addEventListener('click', () => openDetail(idx));
            li.addEventListener('keydown', (e) => { if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(idx); } });
            navList.appendChild(li);
        });

        function openDetail(index){
            details.forEach((d,i)=> d.open = (i===index));
            Array.from(navList.children).forEach((c,i)=> c.classList.toggle('active', i===index));
            const scrollEl = faqSection.querySelector('.faq-scroll');
            const target = details[index];
            if(scrollEl && target){
                const top = target.offsetTop - scrollEl.offsetTop - 12;
                scrollEl.scrollTo({ top, behavior: 'smooth' });
            } else if(target){
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }

        // Ensure only one open at a time and update active nav state
        details.forEach((detail, idx) => {
            detail.addEventListener('toggle', () => {
                if(detail.open){
                    details.forEach((d,i)=> { if(d !== detail) d.open = false; });
                    Array.from(navList.children).forEach((c,i)=> c.classList.toggle('active', i===idx));
                } else {
                    Array.from(navList.children).forEach((c,i)=> c.classList.remove('active'));
                }
            });
        });

    } catch (err){
        console.error('initFaqSidebar error', err);
    }
}

document.addEventListener('DOMContentLoaded', initFaqSidebar);

// FAQ scroll progress indicator
function initFaqProgress(){
    try{
        const faqSection = document.getElementById('faq');
        if(!faqSection) return;
        const scrollEl = faqSection.querySelector('.faq-scroll');
        const fill = faqSection.querySelector('.faq-progress-fill');
        if(!scrollEl || !fill) return;

        function update(){
            const scrollTop = scrollEl.scrollTop;
            const scrollHeight = scrollEl.scrollHeight - scrollEl.clientHeight;
            const pct = scrollHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100)) : 0;
            fill.style.width = pct + '%';
        }

        scrollEl.addEventListener('scroll', update, { passive: true, capture: false });
        // update on resize and initial - with debounce
        let resizeTimeout;
        const debouncedUpdate = () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(update, 150);
        };
        window.addEventListener('resize', debouncedUpdate, { passive: true });
        update();
    }catch(err){ console.error('initFaqProgress', err); }
}

document.addEventListener('DOMContentLoaded', initFaqProgress);

// Ensure carousel captions do not show until their main image has loaded
document.addEventListener('DOMContentLoaded', () => {
    try {
        const imgs = document.querySelectorAll('.carousel-item .carousel-img-main');
        imgs.forEach(img => {
            const item = img.closest('.carousel-item');
            if (!item) return;
            const markLoaded = () => item.classList.add('loaded');
            if (img.complete && img.naturalWidth) {
                markLoaded();
            } else {
                img.addEventListener('load', markLoaded);
                img.addEventListener('error', markLoaded);
            }
        });
    } catch (err) {
        console.warn('carousel image load handler error', err);
    }
});
