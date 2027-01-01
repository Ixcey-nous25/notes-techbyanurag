---
title: 'SSRF & cloud metadata defense'
description: 'Defend URL fetchers against IMDSv2, DNS rebinding, redirects, and private-network targets.'
tags: ['SSRF', 'IMDSv2', 'DNS Rebinding', 'Cloud']
difficulty: 'advanced'
category: 'Cloud Security'
owasp: 'A10:2021 - SSRF'
cwe: 'CWE-918'
readTime: '14 min'
summary: 'Server-side request allowlisting and cloud metadata hardening.'
pubDate: 2027-01-01
---

## Control objective

An SSRF primitive lets a server make attacker-selected requests. Defenses must survive redirects, DNS
rebinding, alternate IP encodings, and service-specific protocols.

## Cloud metadata

Prefer workload identity and disable credential metadata access when unnecessary. Require IMDSv2
tokens where supported. Add hop limits and firewall rules as additional boundaries.

## Safe URL design

- Parse a URL and require explicit HTTPS when the provider permits it.
- Allowlist destination hosts and resolve with revalidation.
- Reject private, loopback, link-local, multicast, and reserved ranges.
- Revalidate the resolved address immediately before connect.
- Disable or tightly validate redirects.
- Never pass raw URLs to a shell or system downloader.

## DNS rebinding

Resolve and pin to an approved address for the request lifetime. Test that the system rejects a name
whose lookup differs after redirect or between validation and connection.
