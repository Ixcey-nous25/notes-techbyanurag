(() => {
  const root = document.documentElement;
  if (root.dataset.noteFilterScriptReady === 'true') return;
  root.dataset.noteFilterScriptReady = 'true';

  let observer;
  const topicRules = {
    web: ['web', 'xss', 'csrf', 'ssrf', 'sqli', 'dom', 'upload', 'smuggling', 'appsec'],
    api: ['api', 'jwt', 'auth', 'oauth', 'idor', 'bola', 'csrf'],
    linux: ['linux', 'active-directory', 'active directory', 'privilege'],
    recon: ['recon', 'nmap', 'burp', 'tooling', 'methodology'],
  };

  const normalize = (value) => value.normalize('NFKC').trim().toLowerCase();
  const stopWords = new Set([
    'a', 'about', 'after', 'an', 'and', 'are', 'as', 'at', 'be', 'by',
    'can', 'could', 'do', 'does', 'for', 'from', 'how', 'in', 'into',
    'is', 'it', 'of', 'on', 'or', 'the', 'this', 'to', 'was', 'what',
    'when', 'where', 'which', 'with',
  ]);
  const shortSecurityTerms = new Set(['sqli', 'xss', 'ad', 'ci', 'cd', 'os', 'ip']);
  const queryTerms = (value) => [...new Set(normalize(value).match(/[\p{L}\p{N}]+/gu) ?? [])]
    .filter((term) => (term.length >= 3 || shortSecurityTerms.has(term)) && !stopWords.has(term))
    .slice(0, 16);
  const wordSet = (value) => new Set(value.match(/[\p{L}\p{N}]+/gu) ?? []);
  const sanitizeParam = (value, allowed) => {
    const normalized = normalize(value).slice(0, 80);
    return allowed.includes(normalized) ? normalized : '';
  };

  const initialize = () => {
    const consoleElement = document.querySelector('[data-note-console]');
    const search = document.querySelector('[data-note-search]');
    const clearSearch = document.querySelector('[data-note-search-clear]');
    const status = document.querySelector('[data-note-filter-status]');
    const grid = document.querySelector('[data-note-grid]');
    const tagDrawer = document.querySelector('[data-tag-drawer]');
    const tagSearch = document.querySelector('[data-tag-search]');
    const tagOptions = document.querySelector('[data-tag-options]');
    const activeFilters = document.querySelector('[data-active-filters]');
    const reset = document.querySelector('[data-note-reset]');
    const sort = document.querySelector('[data-note-sort]');
    const empty = document.querySelector('[data-note-empty]');

    if (
      !(consoleElement instanceof HTMLElement) ||
      !(search instanceof HTMLInputElement) ||
      !(clearSearch instanceof HTMLButtonElement) ||
      !(status instanceof HTMLElement) ||
      !(grid instanceof HTMLElement) ||
      !(tagDrawer instanceof HTMLDetailsElement) ||
      !(tagSearch instanceof HTMLInputElement) ||
      !(tagOptions instanceof HTMLElement) ||
      !(activeFilters instanceof HTMLElement) ||
      !(reset instanceof HTMLButtonElement) ||
      !(sort instanceof HTMLSelectElement) ||
      !(empty instanceof HTMLElement)
    ) {
      observer?.disconnect();
      return;
    }
    if (search.dataset.noteFilterReady === 'true') return;
    search.dataset.noteFilterReady = 'true';

    let difficulty = 'all';
    let topic = 'all';
    let selectedTags = new Set();
    let layout = 'grid';
    let debounceTimer;
    const difficultyButtons = [...consoleElement.querySelectorAll('[data-note-difficulty]')];
    const topicButtons = [...consoleElement.querySelectorAll('[data-note-topic]')];
    const layoutButtons = [...consoleElement.querySelectorAll('[data-note-layout]')];

    const cards = () => [...grid.querySelectorAll('a[href][data-note-tags]')];
    const cardText = (card) =>
      normalize(`${card.dataset.noteTags ?? ''} ${card.querySelector('h2')?.textContent ?? ''} ${card.querySelector('p')?.textContent ?? ''}`);
    const cardTags = (card) =>
      (card.dataset.noteTags ?? '').split(/\s+/).map(normalize).filter(Boolean);

    const highlight = (element, original, terms) => {
      if (!(element instanceof HTMLElement) || !terms.length) {
        if (element instanceof HTMLElement) element.textContent = original;
        return;
      }
      const fragments = [];
      let cursor = 0;
      const matches = [];
      const selectedTerms = new Set(terms);
      for (const match of original.matchAll(/[\p{L}\p{N}]+/gu)) {
        if (selectedTerms.has(normalize(match[0]))) {
          matches.push([match.index, match.index + match[0].length]);
          if (matches.length >= 80) break;
        }
      }
      matches.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
      for (const [start, end] of matches) {
        if (end <= cursor) continue;
        if (start > cursor) fragments.push(document.createTextNode(original.slice(cursor, start)));
        const mark = document.createElement('mark');
        mark.className = 'rounded-sm bg-mint-500/20 px-0.5 text-inherit';
        mark.textContent = original.slice(start, end);
        fragments.push(mark);
        cursor = end;
      }
      if (cursor < original.length) fragments.push(document.createTextNode(original.slice(cursor)));
      element.replaceChildren(...fragments);
    };

    const allTags = () => {
      const tags = new Map();
      for (const card of cards()) {
        for (const tag of cardTags(card)) {
          if (!tags.has(tag)) tags.set(tag, tag);
        }
      }
      return [...tags.keys()].sort((a, b) => a.localeCompare(b));
    };

    const renderTagOptions = () => {
      const query = normalize(tagSearch.value);
      tagOptions.replaceChildren();
      for (const tag of allTags()) {
        if (query && !tag.startsWith(query)) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.tagValue = tag;
        button.setAttribute('aria-pressed', String(selectedTags.has(tag)));
        button.className = 'min-h-11 rounded-full border border-ink-600 px-3 py-2 font-mono text-xs text-slate-300 aria-[pressed=true]:border-mint-500/50 aria-[pressed=true]:bg-mint-500/10 aria-[pressed=true]:text-mint-300';
        button.textContent = `#${tag}`;
        tagOptions.append(button);
      }
    };

    const addFilterChip = (label, remove) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'min-h-11 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 text-xs text-cyan-200';
      chip.textContent = `${label} ×`;
      chip.addEventListener('click', remove);
      activeFilters.append(chip);
    };

    const syncUrl = () => {
      const url = new URL(window.location.href);
      const params = url.searchParams;
      ['q', 'difficulty', 'topic', 'tags', 'sort', 'view'].forEach((key) => params.delete(key));
      if (search.value.trim()) params.set('q', search.value.trim().slice(0, 200));
      if (difficulty !== 'all') params.set('difficulty', difficulty);
      if (topic !== 'all') params.set('topic', topic);
      if (selectedTags.size) params.set('tags', [...selectedTags].slice(0, 20).join(','));
      if (sort.value !== 'newest') params.set('sort', sort.value);
      if (layout !== 'grid') params.set('view', layout);
      window.history.replaceState({}, '', `${url.pathname}${params.size ? `?${params.toString()}` : ''}${url.hash}`);
    };

    const apply = () => {
      const terms = queryTerms(search.value);
      const cardList = cards();
      let visible = 0;
      const difficultyCounts = { all: 0, beginner: 0, intermediate: 0, advanced: 0 };

      for (const card of cardList) {
        const level = normalize(card.dataset.noteDifficulty ?? '');
        if (difficultyCounts[level] !== undefined) difficultyCounts[level]++;
        difficultyCounts.all++;
        const haystack = wordSet(cardText(card));
        const matchesQuery =
          !search.value.trim() || !terms.length || terms.every((term) => haystack.has(term));
        const matchesDifficulty = difficulty === 'all' || level === difficulty;
        const matchesTopic = topic === 'all' || topicRules[topic].some((term) =>
          cardTags(card).some((tag) => tag.startsWith(normalize(term)))
        );
        const matchesTags = [...selectedTags].every((tag) => cardTags(card).includes(tag));
        const show = matchesQuery && matchesDifficulty && matchesTopic && matchesTags;
        card.hidden = !show;
        if (show) visible++;

        const title = card.querySelector('h2');
        const description = card.querySelector('p');
        const titleOriginal = title?.dataset.originalText ?? title?.textContent ?? '';
        const descriptionOriginal = description?.dataset.originalText ?? description?.textContent ?? '';
        if (title instanceof HTMLElement) {
          title.dataset.originalText ??= titleOriginal;
          highlight(title, titleOriginal, terms);
        }
        if (description instanceof HTMLElement) {
          description.dataset.originalText ??= descriptionOriginal;
          highlight(description, descriptionOriginal, terms);
        }
      }

      for (const button of difficultyButtons) {
        const value = sanitizeParam(button.dataset.noteDifficulty ?? 'all', ['all', 'beginner', 'intermediate', 'advanced']);
        button.setAttribute('aria-pressed', String(value === difficulty));
        const count = button.querySelector('[data-difficulty-count]');
        if (count) count.textContent = `(${difficultyCounts[value] ?? 0})`;
      }
      for (const button of topicButtons) {
        button.setAttribute('aria-pressed', String((button.dataset.noteTopic ?? 'all') === topic));
      }
      for (const button of layoutButtons) {
        button.setAttribute('aria-pressed', String((button.dataset.noteLayout ?? 'grid') === layout));
      }

      activeFilters.replaceChildren();
      if (search.value.trim()) addFilterChip(`Query: ${search.value.trim().slice(0, 60)}`, () => { search.value = ''; apply(); });
      if (difficulty !== 'all') addFilterChip(difficulty, () => { difficulty = 'all'; apply(); });
      if (topic !== 'all') addFilterChip(topic, () => { topic = 'all'; apply(); });
      for (const tag of selectedTags) addFilterChip(`#${tag}`, () => { selectedTags.delete(tag); renderTagOptions(); apply(); });
      const hasFilters = Boolean(search.value.trim() || difficulty !== 'all' || topic !== 'all' || selectedTags.size);
      reset.hidden = !hasFilters;
      empty.hidden = visible !== 0;
      status.textContent = `Showing ${visible} of ${cardList.length} notes`;
      grid.classList.toggle('note-list-view', layout === 'list');
      grid.className = layout === 'list'
        ? 'mt-4 grid grid-cols-1 gap-4'
        : 'mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3';
      renderTagOptions();
      syncUrl();
    };

    const scheduleApply = () => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(apply, 140);
    };

    search.addEventListener('input', scheduleApply);
    clearSearch.addEventListener('click', () => { search.value = ''; search.focus(); apply(); });
    tagSearch.addEventListener('input', renderTagOptions);
    tagOptions.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest('[data-tag-value]');
      if (!(button instanceof HTMLButtonElement)) return;
      const tag = normalize(button.dataset.tagValue ?? '');
      if (!tag) return;
      if (selectedTags.has(tag)) selectedTags.delete(tag);
      else selectedTags.add(tag);
      apply();
    });
    difficultyButtons.forEach((button) => button.addEventListener('click', () => {
      difficulty = sanitizeParam(button.dataset.noteDifficulty ?? 'all', ['all', 'beginner', 'intermediate', 'advanced']) || 'all';
      apply();
    }));
    topicButtons.forEach((button) => button.addEventListener('click', () => {
      topic = sanitizeParam(button.dataset.noteTopic ?? 'all', ['all', 'web', 'api', 'linux', 'recon']) || 'all';
      apply();
    }));
    layoutButtons.forEach((button) => button.addEventListener('click', () => {
      layout = button.dataset.noteLayout === 'list' ? 'list' : 'grid';
      apply();
    }));
    const sortCards = () => {
      const currentCards = cards();
      const multiplier = sort.value === 'difficulty'
        ? { beginner: 0, intermediate: 1, advanced: 2 }
        : null;
      const sortedCards = [...currentCards].sort((a, b) => {
        if (sort.value === 'az') return (a.querySelector('h2')?.textContent ?? '').localeCompare(b.querySelector('h2')?.textContent ?? '');
        if (sort.value === 'difficulty') return (multiplier?.[normalize(a.dataset.noteDifficulty ?? '')] ?? 9) - (multiplier?.[normalize(b.dataset.noteDifficulty ?? '')] ?? 9);
        return (Date.parse(b.dataset.notePubdate ?? '') || 0) - (Date.parse(a.dataset.notePubdate ?? '') || 0);
      });
      if (sortedCards.some((card, index) => card !== currentCards[index])) {
        sortedCards.forEach((card) => grid.append(card));
      }
    };

    sort.addEventListener('change', () => {
      sortCards();
      apply();
    });
    reset.addEventListener('click', () => {
      search.value = '';
      difficulty = 'all';
      topic = 'all';
      selectedTags.clear();
      sort.value = 'newest';
      layout = 'grid';
      sortCards();
      apply();
    });
    document.querySelector('[data-note-empty-reset]')?.addEventListener('click', () => reset.click());
    document.querySelector('[data-ask-notes-handoff]')?.addEventListener('click', () => {
      const input = document.querySelector('[data-ask-notes-question]');
      if (input instanceof HTMLInputElement) {
        input.value = search.value.trim().slice(0, 300);
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        input.focus({ preventScroll: true });
      }
    });

    const params = new URL(window.location.href).searchParams;
    search.value = (params.get('q') ?? '').slice(0, 200);
    difficulty = sanitizeParam(params.get('difficulty') ?? 'all', ['all', 'beginner', 'intermediate', 'advanced']) || 'all';
    topic = sanitizeParam(params.get('topic') ?? 'all', ['all', 'web', 'api', 'linux', 'recon']) || 'all';
    sort.value = sanitizeParam(params.get('sort') ?? 'newest', ['newest', 'difficulty', 'az']) || 'newest';
    layout = sanitizeParam(params.get('view') ?? 'grid', ['grid', 'list']) || 'grid';
    selectedTags = new Set((params.get('tags') ?? '').split(',').map(normalize).filter((tag) => allTags().includes(tag)).slice(0, 20));

    document.addEventListener('keydown', (event) => {
      if (event.key === '/' && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        search.focus();
      }
    });

    observer?.disconnect();
    observer = new MutationObserver(() => {
      sortCards();
      apply();
    });
    observer.observe(grid, { childList: true });
    sortCards();
    apply();
  };

  document.addEventListener('astro:before-swap', () => observer?.disconnect());
  document.addEventListener('astro:page-load', initialize);
  initialize();
})();
