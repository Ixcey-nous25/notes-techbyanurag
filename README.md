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

In the repository's **Settings → Pages**, select **GitHub Actions** as the build and deployment source. Add `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY` as repository Actions secrets using the project-specific values from Supabase. These are publishable browser values, not service-role secrets; never expose a service-role key.

```sh
gh secret set PUBLIC_SUPABASE_URL --repo Ixcey-nous25/notes-techbyanurag
gh secret set PUBLIC_SUPABASE_ANON_KEY --repo Ixcey-nous25/notes-techbyanurag
```

The note-submission form additionally requires the repository Actions variables `PUBLIC_NOTE_SUBMIT_URL` and `PUBLIC_TURNSTILE_SITE_KEY`. Deploy `workers/note-submitter` separately with Wrangler, install the configured GitHub App on this repository with contents and pull-request permissions, and set its `GITHUB_APP_PRIVATE_KEY` and `TURNSTILE_SECRET_KEY` as Worker secrets. Configure the Turnstile site key for `notes.techbyanurag.me`.

The static `/notes-index.json` endpoint lists the published note content for the retrieval-only **Ask My Notes** assistant. Its Worker exposes a CORS-restricted `GET` response for shared portal search and enforces a three-site origin allowlist plus Cloudflare's per-IP limit of 15 requests per minute. The `POST` endpoint retrieves matching notes and asks Gemini to answer from the best three; the page displays the bounded related-note list and safe text snippets separately. Deploy `workers/ask-notes` separately, set its `GEMINI_API_KEY` as a Wrangler secret, then set the GitHub Actions variable `PUBLIC_ASK_NOTES_URL` to that Worker’s HTTPS URL so the UI and CSP allow the configured endpoint.

```sh
cd workers/ask-notes
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

## Checks

```sh
npx astro check
npm run build
npm run test:security
```
