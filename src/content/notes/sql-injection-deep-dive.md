---
title: 'SQL injection deep dive'
description: 'UNION, boolean/time blind SQLi methodology and parameterized-query remediation.'
tags: ['SQLi', 'UNION', 'Blind SQLi', 'Parameterization']
difficulty: 'advanced'
category: 'Database Security'
owasp: 'A03:2021 - Injection'
cwe: 'CWE-89'
readTime: '16 min'
summary: 'A structured SQLi testing and remediation guide.'
pubDate: 2027-01-01
---

## Core model

SQL injection occurs when untrusted data changes SQL structure rather than remaining only a value.
Use parameterized statements and account-specific database permissions.

## UNION-based

Determine column count and compatible types. An authorized test environment is required. Confirm
existing table and column names before executing proof queries; avoid dumping unnecessary records.

```sql
SELECT id, username FROM users WHERE id = ?;
```

## Boolean-based blind

Observe a stable true/false application difference. Test one condition at a time and compare exact
response characteristics. Differential character extraction is not a reason to collect production data.

## Time-based blind

Use DB-specific delay functions only in low volume. Confirm a baseline first, repeat each measurement,
and stop when a controlled proof demonstrates the flaw.

## Remediation

- Use parameterized queries for every dynamic value.
- Permit only application-required tables and operations.
- Avoid identifier interpolation; validate and map identifiers to allowlisted names.
- Disable detailed database errors in responses.
- Centralize SQL execution and log queries safely.
