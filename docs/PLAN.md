# Professional Network Tracker — Implementation Plan

## Context

You're a PhD candidate heading into the academic/adjacent job market and want a private, personal tool to remember the professional contacts you meet. The repo (`benjsp/benjsp`, branch `claude/professional-network-tracker-SfBYP`) is empty — this is a greenfield build.

The tool needs to do three things well:

1. **Phone-book view** — a filterable spreadsheet of people (name, job, institution, location, job tags, date met, location met, notes, email, phone, Instagram, website, relationship strength: friend / acquaintance / met once-ish). Filters on job, location, institution, job tags, and relationship.
2. **Graph view** — the same data rendered as nodes (people) connected by shared attributes (institution, location, job, job tags), with the same filters available at the top of the page, toggleable from the phone-book view with a single button.
3. **AI insights** — a button that sends your contacts to Claude and returns observations: where you know the most people, what positions/fields cluster, suggested places to apply, research directions to pursue, and who to reach out to next.

Privacy is non-negotiable: contacts must not leak. Data must be reachable from both your computer and your phone.

Based on your choices: **single PWA deployed to Netlify**, backed by **Supabase (auth + Row-Level Security)**, with a **Netlify Function proxying Claude** for insights. No Notion.

## Architecture Overview

```
┌────────────────────────────────────────────────────┐
│  PWA (React + Vite + TS)  — installable on phone   │
│  ┌──────────────┐  ┌──────────┐  ┌──────────────┐  │
│  │ Phone-book   │  │  Graph   │  │   Insights   │  │
│  │ (TanStack    │  │ (react-  │  │   (Claude)   │  │
│  │  Table)      │  │  force-  │  │              │  │
│  │              │  │  graph)  │  │              │  │
│  └──────┬───────┘  └────┬─────┘  └──────┬───────┘  │
│         └──────── shared filter bar ────┘          │
└────────────┬──────────────────────┬────────────────┘
             │                      │
    ┌────────▼───────┐     ┌────────▼──────────┐
    │   Supabase     │     │ Netlify Function  │
    │  (auth + RLS   │     │ /api/insights     │
    │   Postgres)    │     │  → Claude API     │
    └────────────────┘     └───────────────────┘
```

- **Supabase** stores contacts; RLS policies ensure a row is readable only by the user whose `auth.uid()` matches its `user_id`. The browser talks to Supabase directly using the anon key — no custom backend needed for CRUD.
- **Netlify Function** is the only place the Anthropic API key lives. It accepts a short-lived Supabase JWT, verifies it, pulls that user's contacts from Supabase with the service role, sends them to Claude, returns insights. Contacts are never logged.
- **PWA**: installable on iOS/Android home screen, works on desktop as a regular website. Offline read via service worker cache of the last sync.

## Tech Stack

| Concern | Choice | Why |
|---|---|---|
| Build | Vite + React 18 + TypeScript | Fast, standard, great PWA support |
| Styling | Tailwind CSS | Quick to iterate, mobile-first |
| Routing | React Router | `/contacts`, `/graph`, `/insights`, `/auth` |
| State/data | TanStack Query + Supabase JS client | Caching, optimistic updates |
| Table | TanStack Table | Filtering, sorting, column visibility |
| Graph | `react-force-graph-2d` | Force-directed layout, handles clustering by shared attributes well on phones |
| Auth & DB | Supabase (`@supabase/supabase-js`) | Email magic link; Postgres with RLS |
| PWA | `vite-plugin-pwa` | Service worker + manifest |
| Serverless | Netlify Functions (TypeScript) | Proxy for Claude |
| LLM | `@anthropic-ai/sdk`, model `claude-sonnet-4-6` | Good quality/cost for ~200 contact summaries |
| Deploy | Netlify | PWA hosting + functions in one place |

## Data Model (Supabase / Postgres)

```sql
-- contacts table
create table public.contacts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  job           text,
  institution   text,
  location      text,
  job_tags      text[] default '{}',
  date_met      date,
  date_met_location text,
  notes         text,
  email         text,
  phone         text,
  instagram     text,
  website       text,
  relationship  text check (relationship in ('friend','acquaintance','met_once')) default 'met_once',
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

create index contacts_user_id_idx on public.contacts(user_id);

-- Row-Level Security: user can only see/modify their own rows
alter table public.contacts enable row level security;

create policy "read own"   on public.contacts for select using (auth.uid() = user_id);
create policy "insert own" on public.contacts for insert with check (auth.uid() = user_id);
create policy "update own" on public.contacts for update using (auth.uid() = user_id);
create policy "delete own" on public.contacts for delete using (auth.uid() = user_id);
```

The SQL lives in `supabase/migrations/0001_init.sql` and is applied via the Supabase SQL editor on first setup.

## Directory Layout

```
/
├── index.html
├── package.json
├── vite.config.ts                (vite-plugin-pwa configured here)
├── tailwind.config.ts
├── netlify.toml                  (build + functions config)
├── public/
│   ├── icon-192.png              (PWA icons)
│   └── icon-512.png
├── src/
│   ├── main.tsx
│   ├── App.tsx                   (router + auth gate)
│   ├── lib/
│   │   ├── supabase.ts           (singleton client)
│   │   ├── types.ts              (Contact type, filters)
│   │   └── filters.ts            (shared filter logic — used by both views)
│   ├── hooks/
│   │   ├── useContacts.ts        (TanStack Query: list/create/update/delete)
│   │   ├── useAuth.ts
│   │   └── useFilters.ts         (URL-synced filter state, shared across views)
│   ├── components/
│   │   ├── FilterBar.tsx         (single component both views render)
│   │   ├── ViewToggle.tsx        (Phone-book / Graph / Insights button group)
│   │   ├── ContactForm.tsx       (add/edit modal)
│   │   └── AuthGate.tsx
│   ├── views/
│   │   ├── PhoneBookView.tsx     (TanStack Table)
│   │   ├── GraphView.tsx         (react-force-graph-2d)
│   │   └── InsightsView.tsx      (calls /api/insights, renders markdown)
│   └── pwa/
│       └── register.ts
├── netlify/
│   └── functions/
│       └── insights.ts           (Claude proxy)
└── supabase/
    └── migrations/
        └── 0001_init.sql
```

## Key Implementation Details

### Shared filter state (`src/hooks/useFilters.ts`)
Filters live in the URL query string (`?job=professor&location=NYC&rel=friend`). Both `PhoneBookView` and `GraphView` read the same hook, so toggling between views preserves the current filter. Filters supported: `job`, `location`, `institution`, `jobTags` (multi), `relationship` (multi), plus a free-text `search` box over name/notes.

### Phone-book view (`src/views/PhoneBookView.tsx`)
TanStack Table with columns for all fields. Row click opens `ContactForm` for edit. An "Add contact" FAB in the bottom-right (thumb-friendly on mobile). Column visibility menu so you can hide fields on small screens. Relationship shown as a colored pill.

### Graph view (`src/views/GraphView.tsx`)
- Nodes: one per filtered contact; size by relationship strength; color by institution (hash-to-color).
- Links: create an edge between two contacts when they share institution, location, job, or any job tag. Edge color encodes which attribute matches (institution=blue, location=green, job=purple, tag=orange). Multiple shared attributes → thicker line.
- Clicking a node opens the same `ContactForm` modal.
- Uses the exact same `FilterBar` component at the top — filtering re-runs graph layout.
- `react-force-graph-2d` works well on mobile via canvas.

### Insights view (`src/views/InsightsView.tsx`)
- "Generate insights" button → `POST /api/insights` with the user's Supabase JWT in the `Authorization` header.
- The Netlify function:
  1. Verifies the JWT against Supabase (`supabase.auth.getUser(jwt)`).
  2. Fetches that user's contacts via the service-role client (server-side only).
  3. Builds a prompt: "Here is a PhD candidate's professional network. Identify (1) where they know the most people, (2) what fields/positions cluster, (3) suggested application targets given their network, (4) research directions implied by the interests of these contacts, (5) who in the network they should re-contact. Return structured markdown."
  4. Calls Claude `claude-sonnet-4-6` via the Anthropic SDK.
  5. Returns the markdown response. No logging of contact data.
- Frontend renders with `react-markdown`. Results cached in TanStack Query with a manual "regenerate" button so repeat views don't re-bill the API.

### Auth
- Email magic-link via Supabase (`signInWithOtp`). No passwords to manage.
- `AuthGate` wraps the router; unauthenticated users see a single login screen.

### PWA / installability
- `vite-plugin-pwa` with `registerType: 'autoUpdate'`, manifest name "Network", theme color, 192/512 icons.
- Service worker precaches the app shell and runtime-caches Supabase GETs for offline read. Writes fail gracefully offline (toast: "back online to save").

### Privacy guarantees (end-to-end)
- **Transport**: HTTPS everywhere (Netlify + Supabase default).
- **Database**: RLS policies mean the anon key cannot read other users' rows even if leaked.
- **LLM proxy**: Anthropic key only in Netlify env vars; function re-authenticates every call via Supabase JWT; function never persists or logs request bodies (explicit `console` suppression on contact fields).
- **Client**: no analytics, no third-party scripts.
- Document all of this in a short `PRIVACY.md` so you can re-audit later.

## Build Phases

1. **Scaffold + deploy-first**
   - `npm create vite@latest` (React + TS), Tailwind, React Router.
   - Empty routes for `/contacts`, `/graph`, `/insights`, `/auth`.
   - Netlify deploy from the branch — confirm HTTPS domain, PWA manifest serves.
2. **Supabase wiring**
   - Create project, run `0001_init.sql`, add anon key to `.env`.
   - `useAuth`, `AuthGate`, magic-link login screen.
   - `useContacts` with TanStack Query: list/create/update/delete.
3. **Phone-book view**
   - `ContactForm` modal (all fields).
   - `PhoneBookView` with TanStack Table.
   - `FilterBar` + `useFilters` (URL-synced).
   - `ViewToggle` header component.
4. **Graph view**
   - `GraphView` using `react-force-graph-2d`, sharing `FilterBar` and `useFilters`.
   - Edge derivation from shared attributes.
5. **Insights + Netlify Function**
   - `netlify/functions/insights.ts`: JWT verify → Supabase service fetch → Claude call → markdown out.
   - `InsightsView` with "Generate" button and cached result.
6. **PWA polish**
   - `vite-plugin-pwa` config, icons, offline read, install prompt.
   - Mobile-specific touches: larger tap targets, bottom FAB, sticky filter bar.
7. **Seed + privacy audit**
   - Add yourself + 3 test contacts, walk through all three views on phone and laptop.
   - Re-read `PRIVACY.md` against the code.

## Files to Create (Critical Path)

| File | Purpose |
|---|---|
| `supabase/migrations/0001_init.sql` | Schema + RLS |
| `src/lib/supabase.ts` | Supabase client singleton |
| `src/lib/types.ts` | `Contact`, `Filters` types |
| `src/lib/filters.ts` | Pure function applying `Filters` to `Contact[]` — **reused by both PhoneBook and Graph views** |
| `src/hooks/useFilters.ts` | URL-synced filter state (source of truth) |
| `src/hooks/useContacts.ts` | CRUD via TanStack Query + Supabase |
| `src/hooks/useAuth.ts` | Session + magic-link helpers |
| `src/components/FilterBar.tsx` | Single filter UI used by both views |
| `src/components/ViewToggle.tsx` | Phone-book ↔ Graph ↔ Insights buttons |
| `src/components/ContactForm.tsx` | Add/edit modal |
| `src/components/AuthGate.tsx` | Redirects unauthenticated users to `/auth` |
| `src/views/PhoneBookView.tsx` | TanStack Table view |
| `src/views/GraphView.tsx` | `react-force-graph-2d` view |
| `src/views/InsightsView.tsx` | Claude-powered insights |
| `netlify/functions/insights.ts` | Claude proxy with JWT verification |
| `netlify.toml` | Build + functions config |
| `vite.config.ts` | PWA plugin config |
| `PRIVACY.md` | Privacy contract for future audits |

No existing code to reuse (empty repo). All above are new.

## Environment Variables

**Frontend (`.env`, committed as `.env.example`):**
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

**Netlify Function (Netlify dashboard secrets — never committed):**
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ANTHROPIC_API_KEY`

## Verification Plan

1. **Local dev**: `npm run dev` + `netlify dev` → open `http://localhost:8888` on laptop.
2. **Auth**: log in via magic link; confirm `auth.users` row created in Supabase dashboard.
3. **CRUD**: add 5 test contacts from laptop; verify each field round-trips; verify an unauthenticated `curl` to `/rest/v1/contacts` returns empty (RLS works).
4. **Filters**: apply each filter individually (job, location, institution, tag, relationship, search) in phone-book view; confirm URL updates and refresh preserves state.
5. **View toggle**: switch to graph; confirm same filters apply and the filter bar stays visible; click a node → edit modal opens.
6. **Graph edges**: add two contacts sharing an institution and a job tag → confirm two-attribute edge renders thicker / multi-colored.
7. **Insights**: click Generate; confirm a markdown response returns; inspect Netlify function logs for **absence** of contact data.
8. **Phone**: deploy to Netlify, open the site in iOS Safari / Android Chrome, "Add to Home Screen", relaunch the installed PWA, repeat the auth + filter + toggle + insights flow.
9. **Privacy check**: sign up a second account in a private window; confirm it sees zero contacts from the first account.
10. **Offline**: kill network; confirm the phone-book view still renders cached contacts; write attempts show a reconnect toast.
