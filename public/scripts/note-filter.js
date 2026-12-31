(() => {
  const root = document.documentElement;
  if (root.dataset.noteFilterScriptReady === 'true') return;
  root.dataset.noteFilterScriptReady = 'true';

  let observer;
  const initializeNoteFilter = () => {
  const search = document.querySelector('[data-note-search]');
  const tagFilter = document.querySelector('[data-note-tag-filter]');
  const status = document.querySelector('[data-note-filter-status]');
  const grid = document.getElementById('notes-index');
  if (
    !(search instanceof HTMLInputElement) ||
    !(tagFilter instanceof HTMLSelectElement) ||
    !(status instanceof HTMLElement) ||
    !(grid instanceof HTMLElement)
  ) {
    observer?.disconnect();
    observer = undefined;
    return;
  }
  if (search.dataset.noteFilterReady === 'true') return;
  search.dataset.noteFilterReady = 'true';
  observer?.disconnect();

  const normalize = (value) => value.normalize('NFKC').trim().toLowerCase();
  const updateTagOptions = () => {
    const selected = tagFilter.value;
    tagFilter.querySelectorAll('option[data-generated]').forEach((option) => option.remove());
    const tags = new Map();
    grid.querySelectorAll('a[data-note-tags]').forEach((card) => {
      for (const tag of card.dataset.noteTags.split(/\s+/).filter(Boolean)) {
        const key = normalize(tag);
        if (key && !tags.has(key)) tags.set(key, tag);
      }
    });
    for (const [key, label] of [...tags.entries()].sort((a, b) => a[1].localeCompare(b[1]))) {
      const option = document.createElement('option');
      option.value = key;
      option.dataset.generated = 'true';
      option.textContent = `#${label}`;
      tagFilter.append(option);
    }
    tagFilter.value = tags.has(selected) ? selected : '';
  };

  const filterNotes = () => {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    const selectedTag = tagFilter.value;
    const cards = [...grid.querySelectorAll('a[href]')];
    let visible = 0;
    for (const card of cards) {
      const text = normalize(card.textContent ?? '');
      const tags = (card.dataset.noteTags ?? '').split(/\s+/).map(normalize);
      const matchesText = terms.every((term) => text.includes(term));
      const matchesTag = !selectedTag || tags.includes(selectedTag);
      card.hidden = !(matchesText && matchesTag);
      if (!card.hidden) visible += 1;
    }
    status.textContent = `${visible} of ${cards.length} published note${cards.length === 1 ? '' : 's'}`;
  };

  search.addEventListener('input', filterNotes);
  tagFilter.addEventListener('change', filterNotes);
  observer = new MutationObserver(() => {
    updateTagOptions();
    filterNotes();
  });
  observer.observe(grid, { childList: true });
  updateTagOptions();
  filterNotes();
  };

  document.addEventListener('astro:before-swap', () => observer?.disconnect());
  document.addEventListener('astro:page-load', initializeNoteFilter);
  initializeNoteFilter();
})();
