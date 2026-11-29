<div align="center">

# 🌸 Petals

**A calm, local-first task manager.**

No account. No server. No tracking.<br>
Your tasks stay in your browser, on your device.

<br>

[**Open Petals →**](https://peaceful-momentum.vercel.app)

<br>

`React` · `TypeScript` · `Vite` · `Tailwind` · `Framer Motion`

</div>

---

<br>

> *One thing at a time, gently.*

Petals is a small task manager built around **gentle momentum** rather than deadlines.
It gives you one quiet place to hold the day's intentions.

A cherry blossom tree blooms as you finish tasks and starts bare again each morning,
so progress feels like a garden instead of a backlog.

<br>

## ✨ What it does

| | Feature | |
|:--|:--|:--|
| 🌸 | **Living tree** | Blooms as you complete tasks, resets each morning |
| 🌱 | **Priority flow** | High tasks sit first; low ones rest at the bottom, softer |
| 🍃 | **Daily check-in** | At a time you choose, Petals asks what to do with unfinished tasks |
| ⏳ | **Task lifespan** | Let a task expire after a day, three days, a week, or a span you set |
| 🗂️ | **Forgotten drawer** | Expired and archived tasks wait here — restorable, never silently lost |
| ⚡ | **Energy tags** | Label a task by the energy it needs, not only by priority |
| 🔥 | **Momentum streak** | A gentle count of the days you showed up, not tasks you finished |
| 💾 | **Backups** | Export and restore a JSON file you own |
| 🔉 | **Optional sound** | Quiet click and completion sounds, off by default |
| 🌙 | **Dark mode & larger text** | Both remember your choice |
| 📱 | **Installable** | Add to your home screen; works offline |

<br>

## 🚀 Getting started

Requires **Node 22** or newer.

```bash
npm install
npm run dev      # local dev server
npm run build    # production bundle in dist/
npm run preview  # serve the built bundle
```

### Checks

```bash
node --test tests/*.test.mjs   # 78 tests
npx tsc --noEmit               # type check
```

The suite runs against the TypeScript sources directly — no build step. It covers
task lifespan and expiry, backup validation and restore, the daily check-in time,
the service worker and offline shell, task input behaviour, icon and manifest
correctness, search metadata, input limits, and performance guards.

<br>

## 🧭 How it works

**Adding a task.** Type it, then optionally set a priority, an energy tag, and a
lifespan. Text is capped at 500 characters and the list at 2,000 tasks, so storage
cannot quietly fill up and fail.

**The tree.** Bare each morning. Every completed task grows it a little. The streak
counts the days you showed up.

**The daily check-in.** At the time you choose, Petals asks what to do with anything
unfinished — carry it, delay it, archive it, or let it go. Nothing is discarded
without your say.

**The forgotten drawer.** Expired and archived tasks wait here. Restore them, or
delete them for good.

<br>

## 🔒 Privacy

Petals has no accounts and no server — so there is no user database to breach.

Every task, setting, and preference lives in `localStorage` on your device. Nothing
is uploaded, and two devices never see each other's tasks.

Because of that, **your data is only as safe as your browser.** Clearing site data
removes your tasks. Keep a backup if the list matters to you.

- [`SECURITY.md`](./SECURITY.md) — what is protected, the honest limits, and private reporting
- [`/privacy.html`](https://peaceful-momentum.vercel.app/privacy.html) — the user-facing privacy page

Report security issues through the repository's **Security** tab, not a public issue.

<br>

## 🛠️ Tech

| | |
|:--|:--|
| **React 19** + TypeScript | UI |
| **Vite 8** + `vite-plugin-singlefile` | Build — inlines everything into one HTML file |
| **Tailwind CSS 4** | Styling |
| **Framer Motion** | Animation |
| **Vercel** | Hosting |

The whole app ships as a **single HTML file** — one request, cached by a service
worker, so it opens instantly and keeps working offline.

### On motion

Continuous animation is the expensive part of an interface like this, especially on
phones. Petals treats two conditions as **calm mode**:

- your operating system's *reduce motion* setting is on, or
- the viewport is **640 px** wide or narrower

In calm mode the tree is drawn once and left still — ambient petals, endless sway,
and path-drawing tweens are skipped. Desktop keeps the full animation.

<br>

## 🚢 Deployment

Push to `main` and Vercel builds and deploys automatically. Security headers,
including a strict Content-Security-Policy, live in [`vercel.json`](./vercel.json).

`main` is protected: changes land through a pull request, and four checks must pass
before merging — CodeQL, static analysis, the test suite, and the Vercel build.

<br>

## 📄 License

See [LICENSE](./LICENSE).

<br>

<div align="center">

*Show up gently. That's enough.*

</div>
