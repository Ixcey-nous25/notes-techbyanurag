(() => {
  const panel = document.querySelector('[data-ask-notes]');
  if (!(panel instanceof HTMLElement)) return;

  const form = panel.querySelector('[data-ask-notes-form]');
  const questionField = panel.querySelector('[data-ask-notes-question]');
  const submitButton = panel.querySelector('[data-ask-notes-submit]');
  const status = panel.querySelector('[data-ask-notes-status]');
  const results = panel.querySelector('[data-ask-notes-results]');
  const answer = panel.querySelector('[data-ask-notes-answer]');
  const sources = panel.querySelector('[data-ask-notes-sources]');
  if (
    !(form instanceof HTMLFormElement) ||
    !(questionField instanceof HTMLInputElement) ||
    !(submitButton instanceof HTMLButtonElement) ||
    !(status instanceof HTMLElement) ||
    !(results instanceof HTMLElement) ||
    !(answer instanceof HTMLElement) ||
    !(sources instanceof HTMLUListElement)
  ) {
    return;
  }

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
      link.rel = 'noopener noreferrer';
      link.className = 'text-mint-300 underline decoration-mint-500/40 underline-offset-4 hover:text-mint-200';
      link.textContent = item.title.slice(0, 180);
      listItem.append(link);
      sources.append(listItem);
    }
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
      results.hidden = false;
      status.textContent = 'Answer grounded in the published notes.';
    } catch {
      status.textContent = 'Could not reach Ask My Notes. Please try again.';
    } finally {
      submitButton.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
})();
