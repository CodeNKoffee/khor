# Security Policy

## Reporting a problem

Please report security problems privately at [https://github.com/CodeNKoffee/khor/security/advisories/new](https://github.com/CodeNKoffee/khor/security/advisories/new).
Don't open a public issue. We aim to reply within a week.

## Scope

- The local event listener (`127.0.0.1:47823`) and how it parses requests.
- The `desk://` scheme handler that serves files to the web view.
- The hook installer (`hooks/install-hooks.sh`), `khor-event`, and the files they edit.
- The browser demo's headers and content security policy.

Out of scope: problems that need someone who already controls your Mac account.

## Supported versions

| Version | Supported |
|---|---|
| 2.1.x | Yes |
| 2.0.x | No |
| 1.0.x | No |
