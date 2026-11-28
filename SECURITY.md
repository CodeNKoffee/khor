# Security Policy

## Reporting a problem

Please report security problems privately at [https://github.com/CodeNKoffee/khor/security/advisories/new](https://github.com/CodeNKoffee/khor/security/advisories/new).
Don't open a public issue. We aim to reply within a week.

## Scope

- The local event listener (`127.0.0.1:47017`) and how it parses requests.
- The `khor://` scheme handler that serves files to the web view.
- The hook installer (`hooks/install-hooks.sh`) and the files it edits.
- The browser demo's headers and content security policy.

Out of scope: problems that need someone who already controls your Mac account.

## Supported versions

| Version | Supported |
|---|---|
| 1.0.x | Yes |
