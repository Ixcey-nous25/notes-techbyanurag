---
title: 'HTTP request smuggling (CL.TE / TE.CL)'
description: 'Understand desynchronization mechanics, HTTP/2 downgrade risk, controlled testing, and mitigations.'
tags: ['HTTP', 'Smuggling', 'CL.TE', 'TE.CL']
difficulty: 'advanced'
category: 'Protocol Security'
owasp: 'A04:2021 - Insecure Design'
cwe: 'CWE-444'
readTime: '14 min'
summary: 'Frontend/backend framing disagreement and mitigations.'
pubDate: 2027-01-01
---

## Framing disagreement

CL.TE frontends use `Content-Length` while backends prefer a final `Transfer-Encoding: chunked` body.
TE.CL reverses the interpretation. The resulting second request can cross security boundaries.

## HTTP/2

Modern proxies normalize HTTP/2 into HTTP/1.1. Confirm that downstream frames preserve one unambiguous
length model and reject conflicting `Content-Length` and `Transfer-Encoding` headers.

## Safe testing

- Obtain written authorization and isolate the target.
- Compare timing and response behavior with benign differential probes.
- Avoid credentials, third-party traffic, and persistent state where possible.
- Stop after evidence distinguishes the two parsers.

## Mitigation

Normalize at one strict proxy layer, reject conflicting or duplicate framing, disable HTTP/1 request
reuse for ambiguous cases, reject obfuscated transfer-coding syntax, and align HTTP/2 downgrade.
