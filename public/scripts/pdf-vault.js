(() => {
  const initialize = () => {
    const vault = document.querySelector('[data-pdf-vault]');
    if (!(vault instanceof HTMLElement) || vault.dataset.ready === 'true') return;
    vault.dataset.ready = 'true';
    const search = vault.querySelector('[data-pdf-search]');
    const clear = vault.querySelector('[data-pdf-clear]');
    const filters = [...vault.querySelectorAll('[data-pdf-filter]')];
    const cards = [...vault.querySelectorAll('[data-pdf-card]')];
    const empty = vault.querySelector('[data-pdf-empty]');
    const status = vault.querySelector('[data-pdf-status]');
    if (!(search instanceof HTMLInputElement) || !(clear instanceof HTMLButtonElement)) return;

    const allowedCategories = new Set(['All', 'Web', 'Infrastructure', 'Workflow']);
    const params = new URL(window.location.href).searchParams;
    search.value = (params.get('q') ?? '').slice(0, 200);
    let category = allowedCategories.has(params.get('category') ?? '') ? (params.get('category') ?? 'All') : 'All';

    const apply = () => {
      const query = search.value.normalize('NFKC').trim().toLowerCase();
      let visibleCount = 0;
      for (const card of cards) {
        const visible = (category === 'All' || card.dataset.category === category) &&
          (!query || (card.dataset.search ?? '').toLowerCase().includes(query));
        card.hidden = !visible;
        if (visible) visibleCount++;
      }
      if (empty instanceof HTMLElement) empty.hidden = visibleCount !== 0;
      if (status instanceof HTMLElement) status.textContent = `Showing ${visibleCount} of ${cards.length} PDFs`;
      for (const filter of filters) {
        filter.setAttribute('aria-pressed', String((filter.dataset.pdfFilter ?? 'All') === category));
      }
      const url = new URL(window.location.href);
      url.searchParams.delete('q');
      url.searchParams.delete('category');
      if (search.value.trim()) url.searchParams.set('q', search.value.trim().slice(0, 200));
      if (category !== 'All') url.searchParams.set('category', category);
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    };

    search.addEventListener('input', apply);
    clear.addEventListener('click', () => { search.value = ''; search.focus(); apply(); });
    for (const filter of filters) {
      filter.addEventListener('click', () => {
        category = allowedCategories.has(filter.dataset.pdfFilter ?? '') ? (filter.dataset.pdfFilter ?? 'All') : 'All';
        apply();
      });
    }
    apply();
  };
  document.addEventListener('astro:page-load', initialize);
  initialize();
})();
