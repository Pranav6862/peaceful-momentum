# Security

Peaceful Momentum is a small, local-first app with no accounts, no server, and no database.
That removes most of the usual attack surface — but not all of it. This page
records what protects the project and how to report a problem.

## Reporting a vulnerability

Please **do not** open a public issue for a security problem.

Use GitHub's private reporting: go to the **Security** tab of this repository and
choose **Report a vulnerability**. If that is unavailable, open an issue that
says only that you have a security report and would like a private channel — do
not include details.

You can expect an acknowledgement within a few days. There is no bug bounty.

## What the app stores, and where

- **Tasks and settings** live in the browser's `localStorage` on the user's own
  device. Nothing is uploaded.
- **No accounts, no passwords, no sessions, no database.**
- **Backups** are plain JSON files downloaded to the user's device. They are not
  encrypted, and the app says so.
- **Payments** are handled entirely by Razorpay on their own domain. the app never
  receives card, UPI, or bank details. The only payment link in the code is a
  public URL.

## Protections in place

| Area | Measure |
| --- | --- |
| Transport | HTTPS only, HSTS enabled, `upgrade-insecure-requests` in the CSP |
| Script injection | Strict CSP with no third-party scripts; no `innerHTML`, `eval`, or `dangerouslySetInnerHTML` anywhere in the source |
| Clickjacking | `frame-ancestors 'none'` and `X-Frame-Options: DENY` |
| Data leakage | `Referrer-Policy: strict-origin-when-cross-origin`; no analytics or trackers |
| Browser features | `Permissions-Policy` disables camera, microphone, geolocation, payment, USB and sensors |
| External links | Every `target="_blank"` link carries `rel="noopener noreferrer"` |
| Dependencies | `npm audit` runs in CI and fails the build on high-severity findings; Dependabot opens patch PRs weekly |
| Secrets | `.env` files and keys are gitignored; CI scans for credential patterns; no keys exist in the repository or its history |
| Workflow scope | CI runs with read-only repository permissions (`contents: read`) |
| Code scanning | CodeQL runs on every push and PR with the `security-extended` query set; results appear in the Security tab |
| Input bounds | Task text, task count, and backup size are capped so storage cannot be exhausted |

## Input limits

The app has no server, so the realistic failure is not a remote exploit — it is
storage filling up and tasks failing to save without anyone noticing. These
limits make that impossible to hit by accident:

| Limit | Value | Enforced in |
| --- | --- | --- |
| Task text length | 500 characters | input fields, backup validation |
| Tasks kept | 2,000 | add handler (refuses with a visible message) |
| Backup file size | 5 MB | file picker |
| Tasks per backup | 5,000 | backup validation |

Task text is stored and rendered as plain text. React escapes it, and the code
contains no `innerHTML`, `dangerouslySetInnerHTML`, `eval`, or `new Function`, so
a task containing markup or script cannot execute.

## Known limits — stated honestly

- **Anyone with access to a device can read that device's tasks.** They are not
  encrypted at rest. This is a deliberate trade-off for an app with no accounts.
- **Backup files are unencrypted JSON.** Sharing one shares every task in it.
- **Clearing browser data deletes tasks.** The app warns about this and offers
  backups, but there is no recovery once data is gone.
- **No multi-user access model**, because there are no users.
- **The site is a static bundle.** The JavaScript is public by nature; nothing
  sensitive should ever be placed in a `VITE_` variable.

## If you fork or reuse this project

- Run `npm ci && npm audit` before deploying.
- Never commit `.env` files; set values in the hosting provider's dashboard.
- Keep the CSP strict. Adding a third-party script means widening it — think
  twice before doing that to a privacy-first app.
