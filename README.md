# Launch Rescue

Launch Rescue is a service platform for non-technical founders whose
websites — built with AI tools like Lovable, Bolt, v0, Cursor and Emergent —
have broken. Founders submit a URL and a description of what stopped working,
optionally share code access (GitHub or a ZIP export), and get either a written
diagnosis or a completed repair.

This repository is a complete, fully functional implementation with a mock
service layer, so every route, button and form works end-to-end without any
external API keys.

---

## Tech stack

- **Next.js 16** (App Router, Turbopack, `proxy.ts` for route protection)
- **React 19** (Server Components + `useActionState` server actions)
- **TypeScript** in strict mode — no `any` types
- **Tailwind CSS 4** with a custom editorial design system in `src/app/globals.css`
- **shadcn/ui** primitives in `src/components/ui`
- **Lucide React** icons
- **Sonner** toasts, **Zod-free** hand-written form validation

## Local setup

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>. (The sandbox preview for this project runs
on port `4000` with `bun run dev --port 4000`.)

Other scripts:

```bash
npm run typecheck   # tsc --noEmit
npm run build       # production build
npm run start       # serve the production build
```

## Demo login

| Field    | Value                     |
| -------- | ------------------------- |
| Email    | `demo@launchrescue.com`   |
| Password | `demo1234`                |

The `/login` page also has a **One-click Demo Login** button that signs in
instantly. The landing page hero ("See Demo") links to `/login?demo=1`, which
highlights that path.

The demo account is preloaded with four projects, invoices, support tickets
and a full activity feed.

## Route map

### Public

| Route              | Purpose                                                            |
| ------------------ | ------------------------------------------------------------------ |
| `/`                | Landing page — hero, builders, process, access, pricing, FAQ        |
| `/login`           | Sign in, one-click demo login, reset link                           |
| `/signup`          | Create an account (mock) and start a session                       |
| `/forgot-password` | Password reset request (mock, no email is sent)                     |

### Dashboard (session required)

| Route                       | Purpose                                                  |
| --------------------------- | -------------------------------------------------------- |
| `/dashboard`                | Overview — stats, recent activity, attention banner        |
| `/dashboard/projects`       | All projects with status filtering                        |
| `/dashboard/projects/[id]`  | Project detail — timeline, access method, approval panel   |
| `/dashboard/new-repair`     | Four-step repair request wizard                           |
| `/dashboard/billing`        | Current plan, invoices, upgrade actions                   |
| `/dashboard/support`        | Open a ticket and view existing tickets                   |
| `/dashboard/settings`       | Profile, password change, notification preferences        |

Unauthenticated visitors to `/dashboard/*` are redirected to `/login` by
`proxy.ts` (Next 16's replacement for `middleware.ts`).

## Project structure

```
src/
├── app/
│   ├── actions/auth-actions.ts     # server actions: login, demo login, signup, logout
│   ├── dashboard/…                  # protected routes
│   ├── login · signup · forgot-password
│   └── page.tsx                    # landing page
├── components/
│   ├── brand/                       # wordmark
│   ├── dashboard/                   # page header, status badges
│   ├── landing/                     # hero, builders, process, access, pricing, FAQ
│   ├── layout/                      # marketing header/footer, dashboard shell/sidebar/topbar, auth shell
│   ├── providers/                   # auth session context, projects context
│   ├── ui/                          # shadcn/ui primitives
│   └── wizard/                      # four wizard steps + reducer/validation
├── lib/
│   ├── mock-data/                   # seeded user, projects, billing, support
│   ├── services/                    # auth, projects, billing, support, session
│   └── types.ts
└── proxy.ts                         # session guard for /dashboard/*
```

## Design system

The palette is fixed and used consistently:

| Token         | Hex       | Role                        |
| ------------- | --------- | --------------------------- |
| Parchment     | `#F3F0E8` | Page background             |
| Stone         | `#DCD8CE` | Surfaces, dividers, muted    |
| Charcoal      | `#20211E` | Text, sidebar, panels       |
| Muted olive   | `#73785B` | Secondary text, accents     |
| Burnt orange  | `#D66A45` | Primary actions, active state |

Layouts use asymmetric grids, ruled lines and monospace technical labels
rather than card grids. There are no gradients, no glassmorphism and no
rounded pill buttons.

## Authentication

Sessions are mock but structured for a real swap:

- `src/lib/services/auth.ts` — credential check, session creation, cookie
  read/write, logout.
- `src/lib/services/session.ts` — token encoding/decoding, shared by the
  server and `proxy.ts` so the guard can validate the cookie without pulling
  in request-scoped APIs.
- The session is stored in an `httpOnly` cookie (`launchrescue_session`) that
  holds a base64url encoded, expiring payload.
- `AuthProvider` (React context) exposes the session to client components.

## Swapping the mocks for Supabase / Stripe

The service layer is the only place that touches data, so real backends can be
dropped in without touching pages or components.

**Supabase (auth + database)**

1. Replace `verifyCredentials` in `src/lib/services/auth.ts` with
   `supabase.auth.signInWithPassword`, and replace `createSession` with a call
   to Supabase Auth (`signUp` / `signIn`) that returns a session cookie.
2. Replace `src/lib/services/projects.ts` and `src/lib/services/support.ts`
   with Supabase queries. The exported function signatures
   (`getProjects`, `getProjectById`, `createProject`, `updateProjectStatus`,
   `getTickets`, `createTicket`) already match a table-backed API, and
   `src/lib/types.ts` maps one-to-one onto table columns.
3. Move the current mock arrays in `src/lib/mock-data/` into seed scripts.

**Stripe (billing)**

1. Replace `src/lib/services/billing.ts` with calls to a Stripe Billing
   portal / invoice endpoint.
2. Keep `getInvoices()` returning `Invoice[]` and `getCurrentPlan()` returning
   `Plan`; the billing page needs no changes.

**Storage (attachments)**

`createProject` currently stores attachment file names only. Point
`src/components/wizard/step-issues.tsx` at Supabase Storage and save the
returned path in `Project.attachments`.
