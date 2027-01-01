---
title: 'CSRF and SameSite cookie mechanics'
description: 'Understand cookie attachment, cross-origin requests, CSRF tokens, and CORS misconceptions.'
tags: ['CSRF', 'Cookies', 'SameSite', 'CORS']
difficulty: 'intermediate'
category: 'Authentication'
owasp: 'A01:2021 - Broken Access Control'
cwe: 'CWE-352'
readTime: '10 min'
summary: 'Cookie mode, origin checks, and CSRF defense in depth.'
pubDate: 2027-01-01
---

## Browser attachment behavior

`SameSite=Strict` limits cookies to same-site requests. `Lax` permits top-level safe navigations.
`None` requires `Secure` and is sent with cross-site requests. SameSite is not a complete CSRF control.

## CORS is not CSRF

CORS controls JavaScript response visibility. A form, image, navigation, or non-preflighted request can
still trigger a state change. CSRF defenses validate request origin or an unguessable, session-bound token.

## Defensive pattern

1. Set `Secure`, `HttpOnly`, and an appropriate `SameSite` mode.
2. Validate `Origin` and fall back to `Referer` only when the security policy requires it.
3. Require an unpredictable CSRF token for unsafe methods.
4. Bind token/session identity server-side and rotate after privilege changes.
5. Reject malformed or missing tokens before side effects.
