import { getCollection } from 'astro:content';
import { site } from '../config/site.ts';
import { getSupabase, type NoteRow } from '../lib/supabase';
import { renderSafeNoteMarkdown } from '../lib/render-note-markdown';

const MAX_BODY_CHARS = 6000;

interface IndexedNote {
  title: string;
  url: string;
  tags: string[];
  summary: string;
  body: string;
}

function toPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|h[1-6]|li|pre|blockquote|tr|div)>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_BODY_CHARS);
}

function noteUrl(slug: string): string {
  const path = slug.split('/').map(encodeURIComponent).join('/');
  return new URL(`/${path}/`, site.url).href;
}

async function createEntry(
  slug: string,
  title: string,
  summary: string,
  tags: string[],
  body: string,
): Promise<IndexedNote> {
  const safeHtml = await renderSafeNoteMarkdown(body);
  return {
    title: title.trim().slice(0, 180),
    url: noteUrl(slug),
    tags: tags.filter((tag) => typeof tag === 'string').slice(0, 20).map((tag) => tag.slice(0, 40)),
    summary: summary.trim().slice(0, 500),
    body: toPlainText(safeHtml),
  };
}

export async function GET(): Promise<Response> {
  const entries = await getCollection('notes');
  const notesByUrl = new Map<string, IndexedNote>();

  const fileNotes = await Promise.all(
    entries.map((entry) =>
      createEntry(
        entry.id,
        entry.data.title,
        entry.data.description,
        entry.data.tags,
        entry.body ?? '',
      ),
    ),
  );
  for (const note of fileNotes) notesByUrl.set(note.url, note);

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('notes')
      .select('slug, title, description, body, tags, published')
      .eq('published', true);

    if (error) throw error;

    const databaseNotes = await Promise.all(
      ((data ?? []) as Pick<NoteRow, 'slug' | 'title' | 'description' | 'body' | 'tags' | 'published'>[])
        .filter((note) => note.published && note.slug && note.title && typeof note.body === 'string')
        .map((note) =>
          createEntry(
            note.slug,
            note.title,
            note.description,
            Array.isArray(note.tags) ? note.tags : [],
            note.body,
          ),
        ),
    );

    for (const note of databaseNotes) {
      if (!notesByUrl.has(note.url)) notesByUrl.set(note.url, note);
    }
  } catch {
    console.warn('Skipping database notes while building the notes index.');
  }

  const notes = [...notesByUrl.values()].sort((a, b) => a.title.localeCompare(b.title));
  return new Response(JSON.stringify(notes), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
