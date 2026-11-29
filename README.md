# Petals — Peaceful Momentum

A calm, local-first to-do list built around gentle momentum. Tasks live in your
browser — no account, no server, no tracking.

**[Open Petals →](https://peaceful-momentum.vercel.app)**

The app is called Petals and the repository is called peaceful-momentum. Both
names refer to this one project: Petals is what you see on the screen, Peaceful
Momentum is the name it was built under.

---

## What it is

Petals is a small task manager built around gentle momentum rather than
deadlines. A cherry blossom tree blooms as you complete tasks and starts bare
again each morning, so progress reads like a garden instead of a backlog.

The app is a static bundle. Every task, setting and preference is stored in
`localStorage` on your own device. Nothing is uploaded, and two devices never
see each other's tasks.

## Features

- **Living tree** — grows as you complete tasks, resets each morning
- **Priority flow** — high tasks sit first, low ones rest at the bottom in a softer tone
- **Optional task details** — set a priority, an energy tag and a lifespan per task
- **Daily check-in** — at a time you choose, Petals asks what to do with unfinished tasks
- **Forgotten drawer** — expired and archived tasks wait here, restorable or removable
- **Momentum streak** — counts the days you showed up, not the tasks you finished
- **Backups** — export and restore a JSON file you own
- **Installable** — add to your home screen; works offline through a service worker
- **Dark mode and larger text** — both remember your choice

## Getting started

Requires Node 22 or newer.

```bash
npm install
npm run dev        # local dev server
npm run build      # production bundle in dist/
npm run preview    # serve the built bundle
```

### Checks

```bash
npm test           # 91 tests, run against the sources
npm run typecheck  # TypeScript, no emit
```

The tests run against the TypeScript sources directly, with no build step. They
cover task lifespan and expiry, backup validation and restore, the daily
check-in time, the service worker and offline shell, task input behaviour, icon
and manifest correctness, search metadata, input limits and performance guards.

## How it works

**Adding a task.** Type it, then expand the options if you want to set a
priority, an energy tag and a lifespan. Text is capped at 500 characters and the
list at 2,000 tasks, so storage cannot quietly fill up and fail.

**The tree.** Bare each morning. Each completed task grows it a little. The
streak counts days, not tasks.

**The daily check-in.** At the time you choose, Petals asks what to do with
anything unfinished: carry it, delay it, archive it, or let it go.

**The forgotten drawer.** Expired and archived tasks wait here. Restore them, or
delete them permanently.

## Tech stack

- React 19 with TypeScript
- Vite 8, with `vite-plugin-singlefile` to inline the bundle
- Tailwind CSS 4
- Framer Motion
- Vercel for hosting

The build produces a single HTML file, which keeps first load to one request and
lets the service worker cache the whole app.

### On motion

Continuous animation is the expensive part of an interface like this, especially
on phones. Petals treats two conditions as calm mode: the operating system's
*reduce motion* setting, and a viewport 640 px wide or narrower.

In calm mode the tree is drawn once and left still — ambient petals, endless
sway and path-drawing tweens are skipped. Desktop keeps the full animation.

## Privacy

Petals has no accounts and no server, so there is no user database to breach.

Every task and setting lives in `localStorage` on your device. Because of that,
your data is only as safe as your browser: clearing site data removes your
tasks. Keep a backup if the list matters to you.

- [SECURITY.md](SECURITY.md) — what is protected, the honest limits, and how to report a problem
- [privacy.html](https://peaceful-momentum.vercel.app/privacy.html) — the user-facing privacy page

Report security issues through the repository's **Security** tab, not a public
issue.

## Deployment

Push to `main` and Vercel builds and deploys automatically. Security headers,
including a strict Content-Security-Policy, are defined in
[vercel.json](vercel.json).

`main` is protected: changes land through a pull request, and four checks must
pass before merging — CodeQL, static analysis, the test suite, and the Vercel
build.

## Credits

Third-party audio and its licensing are listed in [CREDITS.md](CREDITS.md).

## License

[MIT](LICENSE)
