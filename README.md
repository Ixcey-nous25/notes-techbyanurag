# Anurag Notes

Standalone Astro notes site deployed at `https://notes.techbyanurag.me`.

## Local development

```sh
npm ci
cp .env.example .env
npm run dev
```

`.env` is ignored by Git. The Supabase publishable key is used by browser code and is not a substitute for database Row Level Security. The site queries only published notes; keep the `notes` table's RLS policy enabled and grant public roles read-only access. Apply both SQL migrations in order before enabling the database-backed notes.

## GitHub Pages deployment

In the repository's **Settings → Pages**, select **GitHub Actions** as the build and deployment source. Add the following repository Actions secrets (these are public Supabase client values and will be included in the browser build):

```sh
gh secret set PUBLIC_SUPABASE_URL --repo Ixcey-nous25/notes-techbyanurag --body 'https://oxswzjnglziznljrmvya.supabase.co'
gh secret set PUBLIC_SUPABASE_ANON_KEY --repo Ixcey-nous25/notes-techbyanurag --body 'sb_publishable_S6OYyQgJXEiOLxKdoPNX6g_beU1xEkJ'
```

The note-submission form additionally requires the repository Actions variables `PUBLIC_NOTE_SUBMIT_URL` and `PUBLIC_TURNSTILE_SITE_KEY`. Deploy `workers/note-submitter` separately with Wrangler, install the configured GitHub App on this repository with contents and pull-request permissions, and set its `GITHUB_APP_PRIVATE_KEY` and `TURNSTILE_SECRET_KEY` as Worker secrets. Configure the Turnstile site key for `notes.techbyanurag.me`.

## Checks

```sh
npx astro check
npm run build
npm run test:security
```
