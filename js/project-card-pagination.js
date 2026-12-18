(() => {
  'use strict';
  const setup = () => {
    const terms = document.getElementById("arcadia-payment-methods");
    terms?.addEventListener("click", (event) => {
      const selected = event.target.closest("button[data-target]");
      if (selected) terms.querySelectorAll("button[data-target]").forEach((button) => button.setAttribute("aria-pressed", String(button === selected)));
    });
    const Carousel = window.bootstrap?.Carousel;
    if (!Carousel) return;
    for (const gallery of document.querySelectorAll('.carousel.slide')) {
      const slides = [...gallery.querySelectorAll(':scope > .carousel-inner > .carousel-item')];
      if (slides.length < 2) continue;
      const instance = Carousel.getOrCreateInstance(gallery, {ride: false, interval: false, touch: true, keyboard: true, wrap: false});
      instance.pause();
      const length = slides.length, last = length - 1;
      let active = Math.max(0, slides.findIndex(slide => slide.classList.contains('active')));
      let busy = false, pageWindow = '';
      const button = (label, className) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.setAttribute('aria-label', label);
        if (className) el.className = className;
        return el;
      };
      const sibling = (dir) => {
        const prev = dir === 'prev';
        const el = button(prev ? 'Ảnh hoặc mục trước' : 'Ảnh hoặc mục tiếp theo', 'carousel-nav carousel-nav-' + dir);
        el.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + (prev ? 'M14 6l-6 6 6 6' : 'M10 6l6 6-6 6') + '"/></svg>';
        el.addEventListener('click', () => navigate(active + (prev ? -1 : 1)));
        return el;
      };
      const nav = document.createElement('nav');
      nav.className = 'home-card-pager';
      const section = gallery.closest('section');
      const name = gallery.getAttribute('aria-label') || section?.querySelector('h2')?.textContent.trim();
      nav.setAttribute('aria-label', name ? 'Chuyển ảnh hoặc mục: ' + name : 'Chuyển ảnh hoặc mục');
      const choices = document.createElement('div');
      choices.className = 'home-card-page-choices';
      const prev = sibling('prev'), next = sibling('next');
      const status = document.createElement('span');
      status.className = 'visually-hidden';
      status.setAttribute('role', 'status');
      const pageButton = (page) => {
        const el = button('Chọn mục ' + (page + 1) + ' trên ' + length);
        el.dataset.page = page;
        el.textContent = page + 1;
        return el;
      };
      const selectPages = () => {
        if (length <= 5) return slides.map((_, i) => i);
        if (active <= 1 || active >= last - 1) return [0, 1, -1, last - 1, last];
        return active < length / 2
          ? [active - 1, active, -1, last - 1, last]
          : [0, 1, -1, active, active + 1];
      };
      const sync = (moveFocus = false) => {
        const pages = selectPages(), key = pages.join(',');
        const focused = document.activeElement;
        if ((focused === prev && active === 0) || (focused === next && active === last)) moveFocus = true;
        if (pageWindow !== key) {
          if (choices.contains(focused)) moveFocus = true;
          const items = pages.map(page => {
            if (page >= 0) return pageButton(page);
            const menu = document.createElement('details');
            menu.className = 'home-card-page-menu';
            const summary = document.createElement('summary');
            summary.textContent = '…';
            summary.setAttribute('aria-label', 'Chọn nhanh ảnh hoặc mục');
            const all = document.createElement('div');
            all.className = 'home-card-all-pages';
            all.append(...slides.map((_, i) => pageButton(i)));
            menu.append(summary, all);
            return menu;
          });
          choices.replaceChildren(...items);
          pageWindow = key;
        }
        for (const el of choices.querySelectorAll('button[data-page]')) {
          if (+el.dataset.page === active) el.setAttribute('aria-current', 'page');
          else el.removeAttribute('aria-current');
        }
        prev.disabled = active === 0;
        next.disabled = active === last;
        status.textContent = 'Mục ' + (active + 1) + ' trên ' + length;
        if (moveFocus) choices.querySelector(':scope > button[aria-current]')?.focus({preventScroll: true});
      };
      const navigate = (page) => {
        if (!busy && page >= 0 && page <= last && page !== active) instance.to(page);
      };
      choices.addEventListener('click', event => {
        const selected = event.target.closest('button[data-page]');
        if (!selected) return;
        const menu = selected.closest('details');
        if (menu) {
          menu.open = false;
          choices.querySelector(':scope > button[aria-current]')?.focus({preventScroll: true});
        }
        navigate(+selected.dataset.page);
      });
      choices.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        const menu = choices.querySelector('details[open]');
        if (!menu) return;
        menu.open = false;
        menu.querySelector('summary')?.focus({preventScroll: true});
      });
      document.addEventListener('click', event => {
        if (!choices.contains(event.target)) choices.querySelector('details[open]')?.removeAttribute('open');
      });
      gallery.addEventListener('slide.bs.carousel', event => {
        if (event.target === gallery) busy = true;
      });
      gallery.addEventListener('slid.bs.carousel', event => {
        if (event.target !== gallery) return;
        active = event.to;
        busy = false;
        sync();
      });
      nav.append(prev, choices, next, status);
      gallery.append(nav);
      gallery.classList.add('project-card-gallery');
      sync();
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, {once: true});
  else setup();
})();
