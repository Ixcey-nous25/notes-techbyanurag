import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import worker from './index.ts';

const ORIGIN = 'https://notes.techbyanurag.me';
const API_KEY = 'test-gemini-secret';
const notes = [
  {
    title: 'IDOR hunting: a checklist that still works',
    url: `${ORIGIN}/idor-hunting-checklist/`,
    tags: ['idor', 'web', 'methodology'],
    summary: 'A practical checklist for object-level authorization failures.',
    body: 'Check whether the server verifies ownership for every requested object.',
  },
  {
    title: 'Nmap recon pipeline',
    url: `${ORIGIN}/nmap-recon-pipeline/`,
    tags: ['recon', 'nmap'],
    summary: 'A repeatable asset-discovery process.',
    body: 'Use a fast discovery sweep, enumerate live hosts, then triage results.',
  },
];

function request({
  origin = ORIGIN,
  method = 'POST',
  payload = { question: 'How do I test IDOR ownership checks?' },
  body,
  ip = '192.0.2.10',
  contentType = 'application/json',
} = {}) {
  const headers = new Headers();
  if (origin !== null) headers.set('Origin', origin);
  if (ip) headers.set('CF-Connecting-IP', ip);
  if (contentType) headers.set('Content-Type', contentType);
  return new Request('https://ask-notes.example.workers.dev/', {
    method,
    headers,
    body: method === 'POST' ? (body ?? JSON.stringify(payload)) : undefined,
  });
}

function assertCors(response, origin = ORIGIN) {
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
  assert.match(response.headers.get('Vary') ?? '', /Origin/);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff');
}

async function withFetchMock(t, handler) {
  const previousFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    calls.push({ url, init });
    return handler(url, init);
  };
  t.after(() => {
    globalThis.fetch = previousFetch;
  });
  return calls;
}

test('allows only the production origin and loopback development origins', async (t) => {
  const calls = await withFetchMock(t, () => {
    throw new Error('Rejected origins must not reach upstream services.');
  });
  const denied = await worker.fetch(
    request({ origin: 'https://notes.techbyanurag.me.attacker.test' }),
    { GEMINI_API_KEY: API_KEY },
  );
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get('Access-Control-Allow-Origin'), null);
  assert.deepEqual(await denied.json(), { error: 'Origin is not allowed.' });
  assert.equal(calls.length, 0);

  for (const origin of [ORIGIN, 'http://localhost:4321', 'http://127.0.0.1:8787']) {
    const response = await worker.fetch(request({ method: 'OPTIONS', origin }), {});
    assert.equal(response.status, 204);
    assertCors(response, origin);
    assert.equal(response.headers.get('Access-Control-Allow-Methods'), 'POST, OPTIONS');
  }
});

test('rejects malformed, oversized, non-string, empty, long, and extra-field payloads', async () => {
  const cases = [
    { body: '{' },
    { payload: { question: 42 } },
    { payload: { question: '' } },
    { payload: { question: 'q'.repeat(301) } },
    { payload: { question: 'valid question', extra: 'unexpected' } },
  ];

  for (const [index, options] of cases.entries()) {
    const response = await worker.fetch(
      request({ ...options, ip: `192.0.2.${20 + index}` }),
      { GEMINI_API_KEY: API_KEY },
    );
    assert.equal(response.status, 400);
    assertCors(response);
    assert.equal(typeof (await response.json()).error, 'string');
  }

  const oversized = await worker.fetch(
    request({
      body: `{"question":"${'x'.repeat(5000)}"}`,
      ip: '192.0.2.30',
    }),
    { GEMINI_API_KEY: API_KEY },
  );
  assert.equal(oversized.status, 413);
  assertCors(oversized);
  assert.deepEqual(await oversized.json(), { error: 'Request is too large.' });
});

test('returns a safe configuration error when the Gemini secret is missing', async (t) => {
  const calls = await withFetchMock(t, () => {
    throw new Error('A missing key must be handled before any upstream call.');
  });
  const response = await worker.fetch(request({ ip: '192.0.2.40' }), {});
  assert.equal(response.status, 503);
  assertCors(response);
  assert.deepEqual(await response.json(), {
    error: 'Ask My Notes is not configured yet.',
  });
  assert.equal(calls.length, 0);
});

test('retrieves relevant notes, calls Gemini with the secret header, and returns trusted source URLs', async (t) => {
  let geminiRequest;
  const calls = await withFetchMock(t, async (url, init) => {
    if (url.href === `${ORIGIN}/notes-index.json`) {
      return Response.json([
        ...notes,
        {
          title: 'IDOR ownership checks',
          url: 'https://attacker.example/forged-note/',
          tags: ['idor', 'ownership'],
          summary: 'A forged external citation.',
          body: 'This entry must not be used or cited.',
        },
      ]);
    }
    if (url.href === 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent') {
      geminiRequest = { url, init, body: JSON.parse(init.body) };
      return Response.json({
        candidates: [{
          content: {
            parts: [{
              text: 'The checklist says to verify server-side ownership for each object.',
            }],
          },
        }],
      });
    }
    throw new Error(`Unexpected upstream URL: ${url.href}`);
  });

  const response = await worker.fetch(request({ ip: '192.0.2.50' }), {
    GEMINI_API_KEY: API_KEY,
  });
  assert.equal(response.status, 200);
  assertCors(response);
  const payload = await response.json();
  assert.equal(typeof payload.answer, 'string');
  assert.deepEqual(payload.sources, [{
    title: notes[0].title,
    url: notes[0].url,
  }]);

  assert.equal(calls.length, 2);
  assert.equal(geminiRequest.init.headers['x-goog-api-key'], API_KEY);
  assert.equal(geminiRequest.url.search, '');
  assert.match(geminiRequest.body.systemInstruction.parts[0].text, /only with facts explicitly supported/i);
  assert.match(geminiRequest.body.contents[0].parts[0].text, /ownership checks/);
  assert.match(geminiRequest.body.contents[0].parts[0].text, /IDOR hunting/);
  assert.doesNotMatch(geminiRequest.body.contents[0].parts[0].text, /forged external citation/);
});

test('returns a grounded no-match response without calling Gemini', async (t) => {
  const calls = await withFetchMock(t, (url) => {
    if (url.href === `${ORIGIN}/notes-index.json`) return Response.json(notes);
    throw new Error('Gemini must not run when retrieval finds no relevant note.');
  });
  const response = await worker.fetch(
    request({
      payload: { question: 'quantum astrophysics' },
      ip: '192.0.2.55',
    }),
    { GEMINI_API_KEY: API_KEY },
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    answer: 'I could not find a relevant answer in the published notes.',
    sources: [],
  });
  assert.equal(calls.length, 1);
});

test('does not expose upstream failure details to clients', async (t) => {
  await withFetchMock(t, async (url) => {
    if (url.href === `${ORIGIN}/notes-index.json`) return Response.json(notes);
    return new Response('private upstream diagnostic', { status: 500 });
  });

  const response = await worker.fetch(request({ ip: '192.0.2.60' }), {
    GEMINI_API_KEY: API_KEY,
  });
  assert.equal(response.status, 502);
  const payload = await response.text();
  assert.doesNotMatch(payload, /private upstream diagnostic|test-gemini-secret/);
  assert.deepEqual(JSON.parse(payload), {
    error: 'Ask My Notes is temporarily unavailable.',
  });
});

test('limits each client IP to 15 requests per minute', async () => {
  const ip = '192.0.2.70';
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const response = await worker.fetch(request({ ip }), {});
    assert.equal(response.status, 503);
  }

  const limited = await worker.fetch(request({ ip }), {});
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('Retry-After'), '60');
  assert.deepEqual(await limited.json(), {
    error: 'Too many requests. Please try again in a minute.',
  });
});

test('uses the Cloudflare IP rate-limit binding and fails closed if it is unavailable', async () => {
  const keys = [];
  const allowed = await worker.fetch(
    request({ ip: '192.0.2.80' }),
    {
      ASK_NOTES_LIMITER: {
        async limit({ key }) {
          keys.push(key);
          return { success: true };
        },
      },
    },
  );
  assert.equal(allowed.status, 503);
  assert.deepEqual(keys, ['192.0.2.80']);

  const limited = await worker.fetch(
    request({ ip: '192.0.2.81' }),
    {
      ASK_NOTES_LIMITER: {
        async limit() {
          return { success: false };
        },
      },
    },
  );
  assert.equal(limited.status, 429);

  const unavailable = await worker.fetch(
    request({ ip: '192.0.2.82' }),
    {
      ASK_NOTES_LIMITER: {
        async limit() {
          throw new Error('internal limiter detail');
        },
      },
    },
  );
  assert.equal(unavailable.status, 503);
  assert.doesNotMatch(await unavailable.text(), /internal limiter detail/);
});

test('the browser client uses safe DOM APIs and is loaded as an external script', async () => {
  const script = await readFile(new URL('../../public/scripts/ask-notes.js', import.meta.url), 'utf8');
  const page = await readFile(new URL('../../src/pages/index.astro', import.meta.url), 'utf8');
  assert.match(page, /<script defer src="\/scripts\/ask-notes\.js"><\/script>/);
  assert.match(script, /textContent/);
  assert.match(script, /createElement/);
  assert.doesNotMatch(script, /\.innerHTML\b|insertAdjacentHTML|eval\s*\(/);
});
