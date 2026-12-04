# Security Policy

## Reporting a problem

Please report security problems privately at [https://github.com/CodeNKoffee/khor/security/advisories/new](https://github.com/CodeNKoffee/khor/security/advisories/new).
Don't open a public issue. We aim to reply within a week.

## Scope

- The local event listener (`127.0.0.1:47823`) and how it parses requests.
- The `desk://` scheme handler that serves files to the web view.
- The hook installer and uninstaller (`hooks/install-hooks.sh`, `hooks/uninstall.sh`), `khor-event`, and the files they edit.
- The browser demo's headers and content security policy.
- The release workflow (`.github/workflows/release.yml`) and the `Khor.zip` it publishes.

Out of scope: problems that need someone who already controls your Mac account.

## Supported versions

| Version | Supported |
|---|---|
| 2.9.x | Yes |
| 2.8.x | No |
| 2.7.x | No |
| 2.3.x | No |
| 2.2.x | No |
| 2.1.x | No |
| 2.0.x | No |
| 1.0.x | No |
