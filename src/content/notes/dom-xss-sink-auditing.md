---
title: 'DOM-based XSS & JavaScript sink auditing'
description: 'Trace untrusted browser sources through dangerous sinks and apply CSP and DOMPurify defenses.'
tags: ['XSS', 'DOM', 'CSP', 'DOMPurify']
difficulty: 'advanced'
category: 'Web Application Security'
owasp: 'A03:2021 - Injection'
cwe: 'CWE-79'
readTime: '12 min'
summary: 'A source-to-sink methodology for finding and defeating DOM-based XSS.'
pubDate: 2027-01-01
---

## Threat model

DOM XSS occurs when attacker-controlled browser data reaches a dangerous JavaScript sink without
appropriate encoding or sanitization. The server may never receive the payload, so server-side logs
and response filtering cannot prove safety.

## Source inventory

Audit: `location`, `location.search`, `location.hash`, URL objects, `document.referrer`,
`window.name`, `postMessage` data, storage values, DOM attributes, and data supplied by third-party
widgets. Classify data provenance and expected data type.

## Sink inventory

High-risk sinks include `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`,
`eval`, `Function`, `setTimeout(string)`, `setInterval(string)`, `execCommand`, and
URL/navigation sinks. Framework-specific sink equivalents require framework guidance.

## Auditing workflow

1. Mark each source and follow taint to a sink.
2. Record URL decoding and HTML decoding performed before the sink.
3. Test whether a payload is interpreted as text or markup.
4. Build a minimal proof for a target environment; stop before data exfiltration or persistence.
5. Verify in Chromium with CSP reporting enabled.

## Defenses

Prefer text APIs (`textContent`, safe DOM construction). If HTML is required, sanitize with a
current DOMPurify build using a strict allowlist and call `Sanitize` on strings only. DOMPurify is
not a substitute for eliminating sinks. A nonce-based CSP without `unsafe-inline` and without
`unsafe-eval` blocks many injected scripts, but CSP is defense-in-depth rather than input validation.

## Test checklist

- Hash, query, and fragment sources
- `postMessage` origin/type validation
- Storage values crossing navigation boundaries
- Sanitizer bypass after DOM mutation
- Trusted Types coverage and violation reports
