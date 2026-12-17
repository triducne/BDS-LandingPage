(() => {
    'use strict';

    const setup = () => {
        const galleries = Array.from(document.querySelectorAll('.carousel.slide[data-site-manual-gallery]'));
        if (!galleries.length) return;

        const BootstrapCarousel = window.bootstrap?.Carousel;
        const photoGalleries = galleries.filter((gallery) => gallery.hasAttribute('data-site-image-gallery'));
        const pending = new Set();
        let paint = 0;

        const placeArrows = (gallery) => {
            const stage = gallery.querySelector(':scope > .carousel-inner > .carousel-item.active .carousel-img-container');
            if (!stage) return;
            const photo = stage.querySelector('.carousel-img-main') || stage.querySelector('img');
            const picture = photo?.getBoundingClientRect();
            const rect = picture?.height ? picture : stage.getBoundingClientRect();
            const outer = gallery.getBoundingClientRect();
            if (!rect.height || !outer.height) return;
            // Controls are positioned in the carousel's padding box. Never count the
            // tracker, thumbnail, progress or caption space below the current image.
            const y = Math.round((rect.top - outer.top - gallery.clientTop + rect.height / 2) * 100) / 100;
            const next = y + 'px';
            if (gallery.style.getPropertyValue('--site-gallery-photo-mid') !== next) {
                gallery.style.setProperty('--site-gallery-photo-mid', next);
            }
        };

        const queue = (gallery) => {
            pending.add(gallery);
            if (!paint) {
                paint = requestAnimationFrame(() => {
                    pending.forEach(placeArrows);
                    pending.clear();
                    paint = 0;
                });
            }
        };

        const owner = new WeakMap();
        const observer = typeof ResizeObserver === 'function' ? new ResizeObserver((entries) => {
            for (const entry of entries) {
                const gallery = owner.get(entry.target);
                if (gallery) queue(gallery);
            }
        }) : null;
        const watch = (el, gallery) => {
            if (!el || !observer) return;
            owner.set(el, gallery);
            observer.observe(el);
        };

        for (const gallery of galleries) {
            // ride:false blocks Bootstrap's click/swipe paths from rearming autoplay.
            // Eager manual initialization makes touch/keyboard work before any click.
            const instance = BootstrapCarousel?.getOrCreateInstance(gallery, {
                ride: false, interval: false, touch: true, keyboard: true,
            });
            instance?.pause();
        }

        for (const gallery of photoGalleries) {
            watch(gallery, gallery);
            for (const stage of gallery.querySelectorAll(':scope > .carousel-inner > .carousel-item .carousel-img-container')) {
                watch(stage, gallery);
                watch(stage.querySelector('.carousel-img-main'), gallery);
            }
            gallery.addEventListener('slid.bs.carousel', () => queue(gallery));
            gallery.addEventListener('load', (event) => {
                if (event.target instanceof HTMLImageElement) queue(gallery);
            }, true);
            queue(gallery);
        }
        window.addEventListener('resize', () => photoGalleries.forEach(queue), { passive: true });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setup, { once: true });
    } else {
        setup();
    }
})();
