---
title: 'Broken object level authorization (IDOR / BOLA)'
description: 'A repeatable ownership and object-access testing methodology with server-side remediation.'
tags: ['IDOR', 'BOLA', 'Authorization', 'OWASP API']
difficulty: 'intermediate'
category: 'API Security'
owasp: 'API1:2023 - Broken Object Level Authorization'
cwe: 'CWE-639'
readTime: '11 min'
summary: 'Test object ownership at every API operation.'
pubDate: 2027-01-01
---

## Method

Create at least two owned test accounts and one object for each account. Substitute object
identifiers in read, update, delete, export, and nested-resource operations. Also test bulk and
GraphQL endpoints.

## Server-side requirement

Authorization is a policy decision, not a client-side hidden field. For every request, verify:

1. Authenticated subject
2. Object or tenant owner
3. Requested action
4. Object existence and visibility
5. Field-level policy

## Test matrix

| Operation | Own object | Other object | Anonymous |
|---|---:|---:|---:|
| GET | 200 | 403/404 | 401/403 |
| PATCH | 200 | 403/404 | 401/403 |
| DELETE | 200 | 403/404 | 401/403 |

Use opaque IDs as defense-in-depth; they do not replace authorization.
