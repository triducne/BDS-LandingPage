/* Close the mobile list before native fragment navigation computes the position. */
document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('.project-jump-mobile a.project-jump-link');
    link?.closest('details')?.removeAttribute('open');
});
