type NoteField = 'title' | 'description' | 'tags' | 'difficulty' | 'body' | 'turnstileToken';
type FieldErrors = Partial<Record<NoteField, string>>;

interface SubmissionResponse {
    error?: unknown;
    fieldErrors?: unknown;
    pullRequestNumber?: unknown;
    pullRequestUrl?: unknown;
  }

declare global {
  interface Window {
    turnstile?: { reset(): void };
  }
}

const initializeNoteSubmission = () => {
  const form = document.querySelector<HTMLFormElement>('#note-creator');
  if (!form || form.dataset.ready === 'true') return;
  form.dataset.ready = 'true';
  const status = document.querySelector<HTMLElement>('#note-creator-status');
  const fieldOrder: NoteField[] = [
    'title',
    'description',
    'tags',
    'difficulty',
    'body',
    'turnstileToken',
  ];
  const controlSelectors: Record<NoteField, string> = {
    title: '[name="title"]',
    description: '[name="description"]',
    tags: '[name="tags"]',
    difficulty: '[name="difficulty"]',
    body: '[name="body"]',
    turnstileToken: '#turnstile-widget',
  };
  let submitAttempted = false;
  let isSubmitting = false;

  const fieldValue = (name: Exclude<NoteField, 'turnstileToken'>) =>
    form?.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      `[name="${name}"]`
    )?.value ?? '';

  const hasErrors = (errors: FieldErrors) => Object.keys(errors).length > 0;

  const validateFields = (): FieldErrors => {
    const errors: FieldErrors = {};
    const title = fieldValue('title').trim();
    const description = fieldValue('description').trim();
    const body = fieldValue('body').trim();
    const tags = fieldValue('tags')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
    const difficulty = fieldValue('difficulty');
    const token = String(new FormData(form!).get('cf-turnstile-response') ?? '').trim();

    if (!title) errors.title = 'Title is required.';
    else if (title.length < 4) errors.title = 'Title must be at least 4 characters.';
    else if (title.length > 120) errors.title = 'Title must be 120 characters or fewer.';

    if (!description) errors.description = 'Short description is required.';
    else if (description.length < 10) {
      errors.description = 'Short description must be at least 10 characters.';
    } else if (description.length > 300) {
      errors.description = 'Short description must be 300 characters or fewer.';
    }

    const tagIssues = new Set<string>();
    if (tags.length > 8) tagIssues.add('Use no more than 8 tags.');
    if (tags.some((tag) => tag.length > 32)) {
      tagIssues.add('Each tag must be 32 characters or fewer.');
    }
    if (tags.some((tag) => !/[a-z0-9]/i.test(tag))) {
      tagIssues.add('Each tag must contain at least one letter or number.');
    }
    if (tagIssues.size > 0) errors.tags = [...tagIssues].join(' ');

    if (!['beginner', 'intermediate', 'advanced'].includes(difficulty)) {
      errors.difficulty = 'Select a valid difficulty level.';
    }

    if (!body) errors.body = 'Note content is required.';
    else if (body.length < 20) errors.body = 'Note content must be at least 20 characters.';
    else if (body.length > 16_000) {
      errors.body = 'Note content must be 16,000 characters or fewer.';
    }

    if (!token) errors.turnstileToken = 'Complete the verification challenge.';
    else if (token.length > 2_048) {
      errors.turnstileToken = 'The verification response is too long. Reload the challenge.';
    }
    return errors;
  };

  const renderFieldErrors = (errors: FieldErrors) => {
    if (!form) return;
    for (const field of fieldOrder) {
      const control = form.querySelector<HTMLElement>(controlSelectors[field]);
      const errorElement = form.querySelector<HTMLElement>(`[data-field-error="${field}"]`);
      const message = errors[field];
      if (message) control?.setAttribute('aria-invalid', 'true');
      else control?.removeAttribute('aria-invalid');
      if (errorElement) {
        errorElement.textContent = message ?? '';
        errorElement.hidden = !message;
      }
    }
  };

  const readFieldErrors = (value: unknown): FieldErrors => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
    const source = value as Record<string, unknown>;
    const errors: FieldErrors = {};
    for (const field of fieldOrder) {
      if (typeof source[field] === 'string' && source[field].trim()) {
        errors[field] = source[field];
      }
    }
    return errors;
  };

  const focusFirstInvalid = (errors: FieldErrors) => {
    if (!form) return;
    const firstInvalid = fieldOrder.find((field) => errors[field]);
    if (!firstInvalid) return;
    const control = form.querySelector<HTMLElement>(controlSelectors[firstInvalid]);
    control?.focus({ preventScroll: true });
    control?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const showValidationErrors = (errors: FieldErrors) => {
    renderFieldErrors(errors);
    if (status) {
      status.textContent = hasErrors(errors) ? 'Please correct the highlighted fields.' : '';
    }
    focusFirstInvalid(errors);
  };

  const refreshErrorsAfterEdit = () => {
    if (!submitAttempted) return;
    const errors = validateFields();
    renderFieldErrors(errors);
    if (!hasErrors(errors) && status?.textContent === 'Please correct the highlighted fields.') {
      status.textContent = '';
    }
  };

  form?.addEventListener('input', refreshErrorsAfterEdit);
  form?.addEventListener('change', refreshErrorsAfterEdit);

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!status || !form) return;
    if (isSubmitting) return;

    submitAttempted = true;
    const validationErrors = validateFields();
    if (hasErrors(validationErrors)) {
      showValidationErrors(validationErrors);
      return;
    }
    renderFieldErrors({});

    const endpoint = form.dataset.endpoint;
    if (!endpoint) {
      status.textContent = 'Publishing is not configured. Please try again later.';
      return;
    }

    const formData = new FormData(form);
    const token = String(formData.get('cf-turnstile-response') ?? '');
    const tags = String(formData.get('tags') ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    isSubmitting = true;
    if (submitButton) submitButton.disabled = true;
    status.textContent = 'Submitting your note for review...';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.get('title'),
          description: formData.get('description'),
          tags,
          difficulty: formData.get('difficulty'),
          body: formData.get('body'),
          turnstileToken: token,
        }),
      });

      let responseValue: unknown;
      try {
        responseValue = await response.json();
      } catch {
        throw new Error('The submission response could not be read.');
      }
      if (
        typeof responseValue !== 'object' ||
        responseValue === null ||
        Array.isArray(responseValue)
      ) {
        throw new Error('The submission response was invalid.');
      }
      const result = responseValue as SubmissionResponse;
      if (!response.ok) {
        const fieldErrors = readFieldErrors(result.fieldErrors);
        if (hasErrors(fieldErrors)) {
          showValidationErrors(fieldErrors);
        } else {
          status.textContent =
            typeof result.error === 'string'
              ? result.error
              : 'The submission could not be accepted.';
        }
        window.turnstile?.reset();
        return;
      }

      if (
        typeof result.pullRequestUrl !== 'string' ||
        typeof result.pullRequestNumber !== 'number'
      ) {
        throw new Error('The review request response was invalid.');
      }
      const pullRequestUrl = new URL(result.pullRequestUrl);
      if (pullRequestUrl.origin !== 'https://github.com') {
        throw new Error('The review request link was invalid.');
      }

      const link = document.createElement('a');
      link.href = pullRequestUrl.href;
      link.textContent = `Pull request #${result.pullRequestNumber}`;
      link.className = 'text-mint-300 underline';
      link.rel = 'noopener noreferrer';
      status.replaceChildren(document.createTextNode('Submitted for review: '), link);
      form.reset();
      submitAttempted = false;
      renderFieldErrors({});
      window.turnstile?.reset();
    } catch (error) {
      status.textContent =
        error instanceof Error ? error.message : 'The submission could not be completed.';
      window.turnstile?.reset();
    } finally {
      isSubmitting = false;
      if (submitButton) submitButton.disabled = false;
    }
  });
};

document.addEventListener('astro:page-load', initializeNoteSubmission);
initializeNoteSubmission();
