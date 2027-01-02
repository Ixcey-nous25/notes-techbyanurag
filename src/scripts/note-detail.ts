import { getSupabase } from '../lib/supabase';
  import {
    renderSafeNoteMarkdownTree,
    safeNoteAttributes,
    safeNoteTags,
    type SafeNoteNode,
  } from '../lib/render-note-markdown';

  interface DbNote {
    slug: string;
    title: string;
    description: string;
    body: string;
    tags: string[] | null;
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    created_at: string;
  }

const initializeNoteDetail = () => {
  const article = document.getElementById('note-article');
  if (!(article instanceof HTMLElement) || article.dataset.dbNoteReady === 'true') return;
  article.dataset.dbNoteReady = 'true';
  const slug = decodeURIComponent(
    window.location.pathname.replace(/^\/|\/+$/g, '')
  );

  const tone: Record<string, string> = {
    beginner: 'border-mint-500/40 text-mint-400',
    intermediate: 'border-signal-400/40 text-signal-400',
    advanced: 'border-alert-400/40 text-alert-400',
  };

  const createMarkdownNode = (node: SafeNoteNode): Node => {
    if (node.type === 'text') return document.createTextNode(node.value);
    if (!safeNoteTags.has(node.tagName)) return document.createDocumentFragment();

    const element = document.createElement(node.tagName);
    for (const [name, value] of Object.entries(node.properties)) {
      if (!safeNoteAttributes.has(name)) continue;
      const attributeName = name === 'className' ? 'class' : name;
      if (name === 'className' && Array.isArray(value) && value.every((part) => typeof part === 'string')) {
        element.setAttribute(attributeName, value.join(' '));
      } else if (typeof value === 'string' || typeof value === 'number') {
        if ((name === 'href' || name === 'src') && /^\s*(?:javascript|data|vbscript):/i.test(String(value))) continue;
        element.setAttribute(attributeName, String(value));
      }
    }

    for (const child of node.children) element.append(createMarkdownNode(child));
    return element;
  };

  // Database note bodies are sanitized again before they touch the DOM.
  const renderDbNote = async (row: DbNote) => {
    const toneClass = tone[row.difficulty] ?? tone.intermediate;
    const isoDate = new Date(row.created_at).toISOString();
    const safeTags = (Array.isArray(row.tags) ? row.tags : [])
      .filter((tag): tag is string => typeof tag === 'string')
      .map((tag) => tag.replace(/[^a-z0-9-]/gi, ''));
    const safeNodes = await renderSafeNoteMarkdownTree(row.body);

    const title = document.getElementById('note-title');
    const description = document.getElementById('note-description');
    const difficulty = document.getElementById('note-difficulty');
    const dateEl = document.getElementById('note-date');
    const tagsEl = document.getElementById('note-tags');
    const article = document.getElementById('note-article');

    if (title) title.textContent = row.title;
    if (description) description.textContent = row.description;
    if (difficulty) {
      difficulty.textContent = row.difficulty;
      difficulty.className = toneClass;
    }
    if (dateEl) {
      dateEl.setAttribute('datetime', isoDate);
      dateEl.textContent = isoDate.slice(0, 10);
    }
    if (tagsEl) {
      while (tagsEl.firstChild) tagsEl.removeChild(tagsEl.firstChild);
      for (const tag of safeTags) {
        const span = document.createElement('span');
        span.textContent = `#${tag}`;
        tagsEl.appendChild(span);
      }
    }
    if (article) article.replaceChildren(...safeNodes.map(createMarkdownNode));

    document.title = `${row.title} — Anurag Notes`;
  };

  const loadDbNote = async () => {
    if (!slug || /[^a-z0-9-]/i.test(slug)) return;
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('notes')
        .select('slug, title, description, body, tags, difficulty, created_at')
        .eq('slug', slug)
        .eq('published', true)
        .maybeSingle();

      if (error) throw error;
      if (data) await renderDbNote(data as DbNote);
    } catch {
      // Static content is already on the page; only log the refresh failure.
      console.warn('Could not refresh note from database.');
    }
  };

  void loadDbNote();
};

document.addEventListener('astro:page-load', initializeNoteDetail);
initializeNoteDetail();
