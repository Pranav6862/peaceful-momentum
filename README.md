# 🌸 Petals

A calm, minimal todo app built around gentle momentum.

**Live → [peaceful-momentum.vercel.app](https://peaceful-momentum.vercel.app)**

---

## What it is

Petals is a mindful task manager that grows with you.

Instead of rigid deadlines and stress, it offers a quiet space to hold
your intentions for the day. A cherry blossom tree blooms as you make
progress — and resets each morning, encouraging you to show up again.

---

## Features

- **Priority flow** — Tasks arrange from urgent to light, naturally
- **Living tree** — Blooms as you complete tasks each day
- **Daily reset** — Fresh start every morning. Your streak stays. The pressure doesn't.
- **Task lifespan** — Give tasks a life of 1 day, 3 days, a week, or none
- **Forgotten drawer** — Let go tasks rest here quietly, never hard deleted
- **Energy tags** — Label tasks by energy type, not just the priority
- **Momentum streak** — A gentle count of days you showed up
- **Dark mode** — Soft on the eyes at any hour

---

## How to use it

**Adding a task**
Type what's on your mind. Choose a priority, an energy tag if you like,
and how long the task should live.

**Priority levels**
- 🔴 High — things that matter most today, shown first
- 🟡 Medium — steady, balanced work
- 🔵 Low — lighter things, shown softly at the bottom

**Completing a task**
Tap the circle. A petal falls. The tree grows a little.

**The tree**
Starts bare each morning. Complete tasks and watch it bloom.
Come back tomorrow and it starts again — your streak remembers you showed up.

**The forgotten drawer**
Tasks that expire or get archived live here quietly.
Restore them or let them go permanently.

**Daily reset ritual**
Each morning the app gently asks what to do with unfinished tasks —
carry forward, delay a day, or release.

---

## Built with

- [React](https://react.dev)
- [Framer Motion](https://www.framer.com/motion)
- [Tailwind CSS](https://tailwindcss.com)
- [Vite](https://vitejs.dev)

---

*Show up gently. That's enough.*
## Optional support link

Two optional variables, set in Vercel's project environment variables and
redeployed. Each one is independent — set one, both, or neither.

| Variable | Shows as | Use for |
| --- | --- | --- |
| `VITE_SUPPORT_URL` | "UPI or card (India)" | an Indian payment page (UPI, cards) |
| `VITE_SUPPORT_PAYPAL_URL` | "PayPal (international)" | a PayPal page for supporters abroad |

With neither set, Settings says the link is coming soon. Links open the
provider's page in a new tab. Petals does not collect or process payment details
itself.

Vite exposes `VITE_` variables to everyone using the app: use only the public
link, **never** API keys, passwords, webhook secrets, or other credentials. Verify
the URL and provider yourself, and test the completed payment flow before launch.
