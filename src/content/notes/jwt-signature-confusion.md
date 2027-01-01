---
title: 'JWT security & signature confusion'
description: 'Review alg none, RS256 to HS256 confusion, kid injection, claim validation, and key policy.'
tags: ['JWT', 'RS256', 'HS256', 'kid']
difficulty: 'advanced'
category: 'Authentication'
owasp: 'A02:2021 - Cryptographic Failures'
cwe: 'CWE-347'
readTime: '13 min'
summary: 'Reject unsafe JWT algorithm and key combinations.'
pubDate: 2027-01-01
---

## Fixed algorithm allowlist

Parse the header only after an allowlisted algorithm is expected. Reject `alg: none`, algorithm-family
mismatches, mixed signing keys, and unsupported algorithms.

## RS256 to HS256

An HS256 implementation may use the RSA public key as an HMAC secret. Do not reuse key material across
algorithms and never let a caller choose HMAC when RSA is configured.

## `kid` injection

Treat `kid` as an opaque key identifier. Map it through an allowlist or fixed key store. Do not let
it construct filesystem paths, SQL identifiers, or shell commands.

## Claims

Validate issuer, audience, expiration, not-before, subject format, and nonce where applicable.
Prefer short-lived tokens, key rotation, revocation for sensitive operations, and minimal claims.
