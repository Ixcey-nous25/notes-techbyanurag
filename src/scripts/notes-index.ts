import { getSupabase } from '../lib/supabase';

interface NoteCard {
    slug: string;
    title: string;
    description: string;
    tags: string[] | null;
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    created_at: string;
  }

const initializeNotesIndex = () => {
  const grid = document.getElementById('notes-index');
  if (!(grid instanceof HTMLElement) || grid.dataset.dbNotesReady === 'true') return;
  grid.dataset.dbNotesReady = 'true';

  const tone: Record<string, string> = {
    beginner: 'border-mint-500/40 text-mint-400',
    intermediate: 'border-signal-400/40 text-signal-400',
    advanced: 'border-alert-400/40 text-alert-400',
  };

  const createNoteCard = (note: NoteCard) => {
    if (
      typeof note.slug !== 'string' ||
      typeof note.title !== 'string' ||
      typeof note.description !== 'string' ||
      !['beginner', 'intermediate', 'advanced'].includes(note.difficulty)
    ) return null;

    const parsedDate = new Date(note.created_at);
    if (Number.isNaN(parsedDate.valueOf())) return null;

    const toneClass = tone[note.difficulty] ?? tone.intermediate;
    const path = `/${encodeURIComponent(note.slug)}/`;
    const card = document.createElement('a');
    card.href = path;
    card.className = 'group flex flex-col rounded-xl border border-ink-700/80 bg-ink-900/60 p-5 transition duration-200 hover:-translate-y-1 hover:border-mint-500/40 hover:bg-ink-850';
    card.dataset.tiltCard = '';
    card.dataset.reveal = 'up';
    card.dataset.noteTags = (Array.isArray(note.tags) ? note.tags : []).filter((tag) => typeof tag === 'string').join(' ');
    card.dataset.noteDifficulty = note.difficulty;
    card.dataset.noteCategory = card.dataset.noteTags.toLowerCase();
    card.dataset.notePubdate = parsedDate.toISOString();
    card.classList.add('is-visible');

    const metadata = document.createElement('div');
    metadata.className = 'flex items-center justify-between gap-2';
    const level = document.createElement('span');
    level.className = `rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${toneClass}`;
    level.textContent = note.difficulty;
    const time = document.createElement('time');
    time.className = 'font-mono text-[11px] text-slate-400';
    time.dateTime = parsedDate.toISOString();
    time.textContent = parsedDate.toISOString().slice(0, 10);
    metadata.append(level, time);

    const title = document.createElement('h2');
    title.className = 'mt-4 font-display text-base font-medium leading-snug text-slate-100 group-hover:text-mint-300';
    title.textContent = note.title;
    const description = document.createElement('p');
    description.className = 'mt-2 flex-1 text-sm text-slate-400';
    description.textContent = note.description;

    const tags = document.createElement('div');
    tags.className = 'mt-4 flex flex-wrap gap-1.5';
    for (const tag of Array.isArray(note.tags) ? note.tags : []) {
      if (typeof tag !== 'string') continue;
      const tagElement = document.createElement('span');
      tagElement.className = 'rounded bg-ink-800 px-2 py-0.5 font-mono text-[10px] text-slate-400';
      tagElement.textContent = `#${tag}`;
      tags.append(tagElement);
    }

    card.append(metadata, title, description, tags);
    return card;
  };

  const loadDbNotes = async () => {
    if (!grid) return;
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('notes')
        .select('slug, title, description, tags, difficulty, created_at')
        .eq('published', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (!data) return;

      for (const note of data as NoteCard[]) {
        const card = createNoteCard(note);
        if (!card) continue;
        const existingCard = Array.from(grid.querySelectorAll('a[href]'))
          .find((link) => link.getAttribute('href') === card.getAttribute('href'));
        existingCard?.remove();
        grid.insertBefore(card, grid.firstChild);
        document.getElementById('notes-empty')?.remove();
      }
    } catch {
      console.warn('Could not load notes from the database.');
    }
  };

  void loadDbNotes();
};

document.addEventListener('astro:page-load', initializeNotesIndex);
initializeNotesIndex();
