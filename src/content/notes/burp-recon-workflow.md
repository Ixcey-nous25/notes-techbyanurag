---
title: 'Burp Suite & recon workflow cheatsheet'
description: 'A high-signal reconnaissance and testing workflow using Proxy, Repeater, Intruder, and Collaborator.'
tags: ['Burp Suite', 'Recon', 'Repeater', 'Intruder', 'Collaborator']
difficulty: 'intermediate'
category: 'Tooling'
owasp: 'N/A'
cwe: 'CWE-16'
readTime: '10 min'
summary: 'Rapid Burp workflow for authorized web application testing.'
pubDate: 2027-01-01
---

## Recon

Enumerate visible assets from the supplied scope. Map hosts, routes, parameters, authentication
boundaries, file types, API schemas, third-party dependencies, and state changes.

## Proxy

Browse the application normally with scope filtering. Save relevant requests and remove noisy static
assets. Review redirects, cookies, security headers, and API calls.

## Repeater

Test one variable at a time. Preserve baseline, status, length, redirect, timing, and response
differences. Never modify production state without authorization.

## Intruder

Use sparingly and within rate limits. Prefer single-position probes, bounded lists, and resource
aware thread counts. Stop when the signal is clear.

## Collaborator and DOM Invader

Use Collaborator only for supplied in-scope services. DOM Invader can help identify DOM sources,
sinks, and postMessage behavior without adding third-party scripts to the tested app.
