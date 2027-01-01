---
title: 'Linux privilege escalation methodology'
description: 'A repeatable methodology for SUID/SGID, capabilities, cron, PATH, services, and evidence capture.'
tags: ['Linux', 'SUID', 'Capabilities', 'Cron', 'PATH']
difficulty: 'advanced'
category: 'Infrastructure'
owasp: 'N/A'
cwe: 'CWE-250'
readTime: '15 min'
summary: 'Authorized local privilege-escalation triage.'
pubDate: 2027-01-01
---

## Scope and safety

Use only in explicitly authorized labs or engagements. Capture the starting identity, kernel, service,
and configuration state. Avoid destructive changes.

## Discovery

- Enumerate `sudo -l`, SUID/SGID files, capabilities, writable binaries and directories.
- Inspect cron definitions, systemd units, timers, environment files, and shell initialization.
- Review service accounts and group membership.
- Check PATH use in privileged scripts and SUID binaries.

## SUID and capabilities

Compare binaries to known secure purpose, but validate actual behavior. Investigate writable
dependencies, dangerous shells, and unsafe library loading. `getcap -r /` exposes capability grants.

## Cron and PATH

Confirm schedule source, effective user, working directory, absolute paths, and writable dependencies.
PATH hijacking is strongest when a privileged script executes an unqualified command.
