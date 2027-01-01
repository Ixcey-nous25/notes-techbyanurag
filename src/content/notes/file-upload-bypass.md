---
title: 'File upload bypass & server execution risks'
description: 'Test extension, MIME, magic-byte, server mapping, and isolated-storage defenses.'
tags: ['Uploads', 'MIME', 'Magic Bytes', '.htaccess']
difficulty: 'advanced'
category: 'Web Application Security'
owasp: 'A04:2021 - Insecure Design'
cwe: 'CWE-434'
readTime: '12 min'
summary: 'Treat uploads as untrusted objects and prevent server interpretation.'
pubDate: 2027-01-01
---

## Upload controls

Validation must include size, content format, dimensions or structure, archive entries, and filename
handling. Client-side checks are informational only.

## Content identification

Verify magic bytes and parse the file with a hardened library. Do not trust `Content-Type`, extension,
or filename alone. Re-encode known-safe image formats and reject polyglots.

## Execution prevention

- Store objects outside the application root.
- Serve through an object store or dedicated origin.
- Disable script execution, directory listings, SSI, and server-side handlers.
- Never copy user filenames directly into executable directories.
- Strip dangerous metadata and archive entries.

## Storage hardening

Use random server-generated names, signed download URLs, short-lived access, malware scanning, and
least-privilege object permissions.
