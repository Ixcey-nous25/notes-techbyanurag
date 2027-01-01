(() => {
  function initialize() {
    const vault = document.querySelector('[data-pdf-vault]');
    if (!(vault instanceof HTMLElement) || vault.dataset.ready === 'true') return;
    vault.dataset.ready = 'true';
    const search = vault.querySelector('[data-pdf-search]');
    const filters = [...vault.querySelectorAll('[data-pdf-filter]')];
    const cards = [...vault.querySelectorAll('[data-pdf-card]')];
    const empty = vault.querySelector('[data-pdf-empty]');
    let category = 'All';
    const apply = () => {
      const query = search instanceof HTMLInputElement ? search.value.toLowerCase().trim() : '';
      let visibleCount = 0;
      for (const card of cards) {
        const visible = (category === 'All' || card.dataset.category === category) &&
          (!query || (card.dataset.search ?? '').toLowerCase().includes(query));
        card.hidden = !visible;
        if (visible) visibleCount++;
      }
      if (empty instanceof HTMLElement) empty.hidden = visibleCount !== 0;
    };
    search?.addEventListener('input', apply);
    for (const filter of filters) {
      filter.addEventListener('click', () => {
        category = filter.dataset.pdfFilter ?? 'All';
        for (const item of filters) item.setAttribute('aria-pressed', String(item === filter));
        apply();
      });
    }
  }
  document.addEventListener('astro:page-load', initialize);
  initialize();
})();
