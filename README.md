<p align="center">
  <img src="public/og-image.png" alt="Petals — a calm, simple to-do list" width="760">
</p>

<h3 align="center">A calm, simple to-do list.</h3>

<p align="center">
  <sub>Being consistent beats being perfect.</sub>
</p>

<p align="center">
  <a href="https://peaceful-momentum.vercel.app"><b>Open Petals →</b></a>
  &nbsp;·&nbsp;
  <sub>no account · no server · no tracking</sub>
</p>

<br>

Petals is a local-first task manager built around gentle momentum rather than
deadlines. A cherry blossom tree blooms as you complete tasks and starts bare
again each morning, so progress reads like a garden instead of a backlog.

The repository is **Peaceful Momentum**. The app is **Petals**. One project,
two names.

---

```
21 source files      4,128 lines     5 runtime deps
1 HTML file          151 KB gzipped   0 API calls
93 tests             17 files         0 build step to run them
```

| | |
|---|---|
| **Rendering** | Client-rendered SPA, pre-rendered description in the initial HTML |
| **Persistence** | `localStorage` only — two keys, no network |
| **Transport** | One document, CSS and JS inlined at build |
| **Offline** | Service worker, cache-first for the shell |
| **Release** | `main` → Vercel, four required checks |

## What it is

Add a task. Give it a priority, an energy tag or a lifespan if you want to.
Check it off, and the tree grows a little.

Nothing else. No projects, no boards, no labels to keep tidy. It is built for
the days when a full task manager feels like one more thing to manage.

## The architecture, briefly

There is no backend, and that is the whole design rather than a shortcut.

```
          ┌─────────────────────────────┐
          │  index.html  (504 KB)       │
          │  ├─ inline CSS   38 KB      │
          │  ├─ inline JS   456 KB      │
          │  └─ crawlable description   │
          └──────────────┬──────────────┘
                         │
        ┌────────────────┴────────────────┐
        │                                 │
   ┌────▼─────┐                    ┌──────▼───────┐
   │ React 19 │                    │ localStorage │
   │  state   │◄──────────────────►│ petals-tasks │
   └────┬─────┘                    │ petals-...   │
        │                          └──────────────┘
   ┌────▼──────────┐
   │ service worker│  cache-first shell, offline
   └───────────────┘
```

**No server means no user table.** Nothing to leak, nothing to back up, no auth
to get wrong. The trade is explicit: your data is only as durable as your
browser, so there is a backup export and the README says so plainly.

**The bundle is one file by choice.** `vite-plugin-singlefile` inlines CSS and
JS into `index.html`, so first paint is one request and the service worker can
cache the entire app in a single entry. 151 KB gzipped, versus a document plus
a hashed JS chunk plus a hashed CSS chunk.

**Storage is two keys.** `petals-tasks` and `petals-settings`, behind a small
`useLocalStorage` hook that parses defensively and falls back rather than
throwing. Backups restore through a storage interface, which is why the restore
path is testable without a browser.

## Features

**Living tree** — grows as you complete tasks, bare again each morning

**Priority flow** — high tasks sit first; low ones rest at the bottom, softer

**Energy tags** — mark a task by the kind of effort it asks for, not just rank

**Task lifespan** — let a task live an hour, a day, a week, or as long as you like

**Daily check-in** — at a time you choose, Petals asks what to do with anything unfinished

**Forgotten drawer** — expired and archived tasks wait here, restorable or removable

**Momentum streak** — counts the days you showed up, not the tasks you finished

**Backups** — export and restore a JSON file you own

**Installable** — add it to your home screen; it works offline

**Dark mode and larger text** — both remember your choice

## Limits, on purpose

Storage is small and shared. Every boundary is enforced in
[`src/utils/limits.ts`](src/utils/limits.ts) and covered by a test, because a
silent write failure is worse than a refusal.

| Bound | Value | Why |
|---|---|---|
| Task text | 500 chars | keeps one entry readable in the list |
| Active tasks | 2,000 | `localStorage` quota is ~5 MB per origin |
| Backup tasks | 5,000 | a restore may legitimately be larger than an active list |
| Backup file | size-checked | rejects a malformed file before it overwrites anything |

## Tests

`npm test` runs 93 tests across 17 files with `node --test`, directly against
the TypeScript sources — no build, no bundler, no DOM library.

```
backup                    4    input limits              5
search metadata          15    repository hygiene        8
static pages              9    icons and manifest        8
dialogs                   6    service worker            5
readme                   6    task input options        5
task actions              4    support                   4
lifespan                  3    performance               3
task input                3    check-in time             2
click sound               2
```

They are not coverage theatre. They assert things that have actually broken or
would break silently:

- **No `window.confirm` anywhere.** Dialogs are in-app, focus-trapped, and
  Escape returns focus to where it was.
- **The service worker only clears its own caches.** A test runs `sw.js` in a
  `vm` context with a fake `caches` and asserts unrelated caches survive
  activation.
- **The README cannot lie.** It fails if the test count drifts from the suite,
  if a documented feature is missing from the source, or if the banner image
  does not exist.
- **No dependency is declared but unused.** `clsx` and `tailwind-merge` were
  removed this way.
- **No local-only file gets committed.** `docs/` is asserted to be ignored.

## Getting started

Requires Node 22 or newer.

```bash
npm install
npm run dev        # local dev server
npm run build      # production bundle in dist/
npm run preview    # serve the built bundle
```

```bash
npm test           # 93 tests, run against the sources
npm run typecheck  # TypeScript, no emit
```

## How it works

**Adding a task.** Type it, then open the options if you want a priority, an
energy tag and a lifespan. Text is capped at 500 characters and the list at
2,000 tasks, so storage cannot quietly fill up and fail.

**The tree.** Bare each morning. Each completed task grows it a little. The
streak counts days, not tasks.

**The daily check-in.** At the time you choose, Petals asks what to do with
anything unfinished: carry it, delay it, archive it, or let it go.

**The forgotten drawer.** Expired and archived tasks wait here. Restore them, or
delete them permanently.

## Tech stack

React 19 · TypeScript 5.9 · Vite 8 · Tailwind 4 · Framer Motion · Vercel.
Five runtime dependencies: `react`, `react-dom`, `framer-motion`, `date-fns`,
`uuid`.

### On motion

Continuous animation is the expensive part of an interface like this, especially
on phones. Petals treats two conditions as calm mode: the operating system's
*reduce motion* setting, and a viewport 640 px wide or narrower.

In calm mode the tree is drawn once and left still — ambient petals, endless
sway and path-drawing tweens are skipped. Desktop keeps the full animation.
This is not a preference toggle; it is decided from the media query on mount.

### On being found

The app renders a greeting and an empty list, so a crawler that does not run
JavaScript would see nothing. The homepage therefore carries a plain
description inside `#root`, and structured data names the project both as
**Petals** and **Peaceful Momentum**. React clears the fallback on mount, which
keeps the app unchanged.

## Privacy

Petals is local-first, with no accounts and no server, so there is no user
database to breach.

Every task and setting lives in `localStorage` on your device — no account, no
server, no tracking. Nothing is uploaded, and two devices never see each
other's tasks. Because of that, your data is only as safe as your browser:
clearing site data removes your tasks. Keep a backup if the list matters.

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
