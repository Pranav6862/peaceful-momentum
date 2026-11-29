# Petals

A calm, local-first task manager. Tasks stay in your browser; there is no account,
no server, and no tracking.

**Live: [peaceful-momentum.vercel.app](https://peaceful-momentum.vercel.app)**

---

## Overview

Petals is a small task manager built around gentle momentum rather than deadlines.
It gives you one quiet place to hold the day's intentions. A cherry blossom tree
blooms as you finish tasks and resets each morning, so progress feels like a
garden instead of a backlog.

The app is a fully static React bundle. Every task, setting, and preference is
stored in `localStorage` on the device you use. Nothing is uploaded, and two
devices never see each other's tasks.

---

## Features

| Feature | What it does |
| --- | --- |
| **Priority flow** | Tasks order themselves from urgent to light |
| **Living tree** | Blooms as you complete tasks, resets daily |
| **Daily check-in** | At a time you choose, Petals asks what to do with unfinished tasks: carry, delay, or release |
| **Task lifespan** | Expire a task after 1 day, 3 days, a week, or a custom span |
| **Forgotten drawer** | Expired and archived tasks rest here; nothing is hard-deleted |
| **Energy tags** | Label a task by the energy it needs, not only by priority |
| **Momentum streak** | A gentle count of the days you showed up |
| **Backups** | Export and restore a JSON file you own |
| **Optional sound** | Quiet click and completion sounds, off by default |
| **Dark mode and larger text** | Both respect your choice and persist locally |
| **Installable** | Add to home screen; works offline through a service worker |

---

## Getting started

Requires Node 22 or newer.

```bash
npm install
npm run dev      # local dev server
npm run build    # production bundle in dist/
npm run preview  # serve the built bundle
```

### Tests

```bash
node --test tests/*.test.mjs
```

The suite covers backup validation and restore, task lifespan and expiry, the
daily check-in time, click sounds, service worker behaviour, search metadata,
input limits, and performance guards. It runs against the TypeScript sources
directly, with no build step.

### Type checking

```bash
npx tsc --noEmit
```

---

## How it works

**Adding a task.** Type the task, then optionally set a priority, an energy tag,
and a lifespan. Text is capped at 500 characters and the list at 2,000 tasks so
storage cannot fill up and fail silently.

**Priority.** High tasks sit first, low tasks rest at the bottom in a softer tone.

**The tree.** Starts bare each morning. Each completed task grows it a little.
The streak counts days you showed up, not tasks you finished.

**Daily reset.** At the check-in time you choose, Petals asks what to do with
anything unfinished. Nothing is discarded without your say.

**The forgotten drawer.** Archived and expired tasks wait here. You can restore
them or remove them for good.

---

## Tech stack

- **React 19** with TypeScript
- **Vite 8** for the build, `vite-plugin-singlefile` to inline the bundle
- **Tailwind CSS 4**
- **Framer Motion** for animation
- **Vercel** for hosting

The build produces a single HTML file, which keeps first load to one request.

---

## Performance notes

Continuous motion is the expensive part of this kind of interface, especially on
phones. Petals therefore treats two conditions as **calm mode**:

- the operating system's "reduce motion" setting is on, or
- the viewport is 640 px wide or narrower

In calm mode the tree is drawn once and left still: ambient petals, endless sway,
and path-drawing tweens are skipped. Desktop keeps the full animation. The 1.8 MB
ambience track is also excluded from service worker install, so it is only
downloaded if someone actually opens Quiet soundscape.

---

## Privacy and security

Petals has no accounts and no server, so there is no user database to breach.

- [`SECURITY.md`](./SECURITY.md) — what is protected, the honest limits, and how to report a vulnerability privately
- [`/privacy.html`](https://peaceful-momentum.vercel.app/privacy.html) — the user-facing privacy page
- **Dependabot** — weekly dependency and action updates
- **CodeQL** — static analysis on every push and pull request
- **CI** — dependency audit, type check, full test suite, build, and a credential scan

Report security issues through the repository's **Security** tab, not a public issue.

---

## Configuration

Both variables are optional. Set them in the hosting provider's dashboard and
redeploy. Anything prefixed `VITE_` is embedded in the public bundle, so **never**
put a key, secret, or password in one.

| Variable | Effect when set |
| --- | --- |
| `VITE_SUPPORT_URL` | Overrides the support link. The app already defaults to the project's Razorpay page, so this is only needed to point somewhere else. |
| `VITE_SUPPORT_PAYPAL_URL` | Unused while a support link already exists; reserved for a separate international page. |

Both are validated as public HTTPS URLs. An invalid value is ignored rather than
rendered, so a bad setting cannot produce a broken link.

---

## Deployment

Push to `main` and Vercel builds and deploys automatically. Security headers,
including a strict Content-Security-Policy, are defined in [`vercel.json`](./vercel.json).

---

## License

See [LICENSE](./LICENSE).

---

*Show up gently. That's enough.*
