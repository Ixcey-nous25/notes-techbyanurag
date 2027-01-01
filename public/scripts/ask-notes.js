(() => {
  const root = document.documentElement;
  if (root.dataset.askNotesScriptReady === 'true') return;
  root.dataset.askNotesScriptReady = 'true';

  const initializeAskNotes = () => {
  const panel = document.querySelector('[data-ask-notes]');
  if (!(panel instanceof HTMLElement)) return;
  if (panel.dataset.askNotesReady === 'true') return;

  const form = panel.querySelector('[data-ask-notes-form]');
  const questionField = panel.querySelector('[data-ask-notes-question]');
  const submitButton = panel.querySelector('[data-ask-notes-submit]');
  const status = panel.querySelector('[data-ask-notes-status]');
  const results = panel.querySelector('[data-ask-notes-results]');
  const answer = panel.querySelector('[data-ask-notes-answer]');
  const sources = panel.querySelector('[data-ask-notes-sources]');
  const relatedPanel = panel.querySelector('[data-ask-notes-related]');
  const relatedList = panel.querySelector('[data-ask-notes-related-list]');
  if (
    !(form instanceof HTMLFormElement) ||
    !(questionField instanceof HTMLInputElement) ||
    !(submitButton instanceof HTMLButtonElement) ||
    !(status instanceof HTMLElement) ||
    !(results instanceof HTMLElement) ||
    !(answer instanceof HTMLElement) ||
    !(sources instanceof HTMLUListElement) ||
    !(relatedPanel instanceof HTMLElement) ||
    !(relatedList instanceof HTMLUListElement)
  ) {
    return;
  }
  panel.dataset.askNotesReady = 'true';

  panel.querySelectorAll('[data-ask-prompt]').forEach((button) => {
    if (!(button instanceof HTMLButtonElement)) return;
    button.addEventListener('click', () => {
      questionField.value = button.dataset.askPrompt?.slice(0, 300) ?? '';
      questionField.focus();
      questionField.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  const endpoint = panel.dataset.endpoint ?? '';
  const isAllowedEndpoint = () => {
    try {
      const url = new URL(endpoint);
      if (url.username || url.password) return false;
      if (url.protocol === 'https:') return true;
      return (
        url.protocol === 'http:' &&
        (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
      );
    } catch {
      return false;
    }
  };
  if (!isAllowedEndpoint()) {
    questionField.disabled = true;
    submitButton.disabled = true;
    return;
  }

  const clearResults = () => {
    answer.textContent = '';
    sources.replaceChildren();
    relatedList.replaceChildren();
    relatedPanel.hidden = true;
    results.hidden = true;
  };

  const renderSources = (items) => {
    sources.replaceChildren();
    if (!Array.isArray(items)) return;

    for (const item of items) {
      if (!item || typeof item.title !== 'string' || typeof item.url !== 'string') continue;
      let url;
      try {
        url = new URL(item.url);
      } catch {
        continue;
      }
      if (url.origin !== 'https://notes.techbyanurag.me' || url.protocol !== 'https:') continue;

      const listItem = document.createElement('li');
      const link = document.createElement('a');
      link.href = url.href;
      link.target = '_blank';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.className = 'text-mint-300 underline decoration-mint-500/40 underline-offset-4 hover:text-mint-200';
      link.textContent = item.title.slice(0, 180);
      listItem.append(link);
      sources.append(listItem);
    }
  };

  const renderRelated = (items) => {
    relatedList.replaceChildren();
    if (!Array.isArray(items)) {
      relatedPanel.hidden = true;
      return;
    }

    for (const item of items) {
      if (!item || typeof item.title !== 'string' || typeof item.url !== 'string') continue;
      let url;
      try {
        url = new URL(item.url);
      } catch {
        continue;
      }
      if (url.origin !== 'https://notes.techbyanurag.me' || url.protocol !== 'https:') continue;

      const card = document.createElement('li');
      const link = document.createElement('a');
      const snippet = document.createElement('p');
      const tags = document.createElement('p');
      card.className = 'rounded-lg border border-ink-700 bg-ink-900/60 p-3';
      link.href = url.href;
      link.rel = 'noopener noreferrer';
      link.className = 'font-display text-sm font-500 text-mint-300 underline decoration-mint-500/30 underline-offset-4';
      link.textContent = item.title.slice(0, 180);
      snippet.className = 'mt-2 text-xs leading-relaxed text-slate-400';
      snippet.textContent = typeof item.snippet === 'string' ? item.snippet.slice(0, 240) : '';
      tags.className = 'mt-2 font-mono text-[10px] text-slate-500';
      tags.textContent = Array.isArray(item.tags)
        ? item.tags.filter((tag) => typeof tag === 'string').slice(0, 8).map((tag) => `#${tag.slice(0, 40)}`).join(' ')
        : '';
      card.append(link, snippet, tags);
      relatedList.append(card);
    }
    relatedPanel.hidden = relatedList.childElementCount === 0;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearResults();
    status.textContent = '';

    const question = questionField.value.trim();
    if (!question || [...question].length > 300) {
      status.textContent = 'Enter a question of 1–300 characters.';
      questionField.focus();
      return;
    }

    submitButton.disabled = true;
    form.setAttribute('aria-busy', 'true');
    status.textContent = 'Searching published notes…';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      const payload = await response.json();

      if (!response.ok || typeof payload.answer !== 'string') {
        const message = typeof payload.error === 'string'
          ? payload.error.slice(0, 300)
          : 'Ask My Notes is temporarily unavailable.';
        status.textContent = message;
        return;
      }

      answer.textContent = payload.answer.slice(0, 5000);
      renderSources(payload.sources);
      renderRelated(payload.related);
      results.hidden = false;
      status.textContent = 'Answer grounded in the published notes.';
    } catch {
      status.textContent = 'Could not reach Ask My Notes. Please try again.';
    } finally {
      submitButton.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
  };

  document.addEventListener('astro:page-load', initializeAskNotes);
  initializeAskNotes();
})();
