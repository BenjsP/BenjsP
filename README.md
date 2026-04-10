# Network — private professional-contact tracker

A Progressive Web App for keeping track of the people you meet in your
professional field. Built for a PhD candidate heading into the academic /
adjacent job market, but useful for anyone who wants a private, portable
"phone book" of professional connections.

## Features

- **Phone-book view** — a sortable, filterable spreadsheet of people with
  name, job, institution, location, job tags, date met, where you met them,
  notes, email, phone, Instagram, website, and a relationship strength
  (friend / acquaintance / met once-ish).
- **Graph view** — the same data rendered as a force-directed network. Nodes
  are people; edges connect people who share an institution, location, job,
  or job tag. Color-coded by institution, sized by relationship. Toggle
  between views at any time — your current filters are preserved.
- **AI insights** — a button that sends your network to Claude and returns a
  markdown report: where you know the most people, what fields cluster, where
  to consider applying, what research directions your network implies, and
  who to re-contact next.
- **Installable** — works as a website on your computer and installs to your
  phone home screen via the PWA manifest. Offline read of the last sync.
- **Private by design** — all contacts live in your own Supabase row,
  gated by Row-Level Security. See [`PRIVACY.md`](./PRIVACY.md).

## Tech stack

Vite · React · TypeScript · Tailwind · TanStack Query · TanStack Table ·
`react-force-graph-2d` · Supabase (auth + Postgres + RLS) · Netlify Functions
· Anthropic Claude (`claude-sonnet-4-6`) · `vite-plugin-pwa`.

## One-time setup

### 1. Supabase

1. Create a free project at https://supabase.com.
2. Open **SQL Editor** → paste the contents of
   `supabase/migrations/0001_init.sql` → run.
3. Grab **Project URL** and **anon key** from Settings → API.
4. Grab **service_role key** from the same page (keep it server-only).

### 2. Environment variables

Create a `.env` at the project root (copy from `.env.example`):

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
```

Do **not** put the service role key or Anthropic key in `.env` — those go in
the Netlify dashboard under Site Settings → Environment variables:

```
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
ANTHROPIC_API_KEY=<sk-ant-...>
```

### 3. Install + run locally

```bash
npm install
npm run dev                 # just the frontend
# or, to also run the Netlify Function for AI insights:
npx netlify dev
```

Open http://localhost:5173 (or the Netlify dev port) and sign in with a
magic-link email.

### 3a. (Optional) Seed sample contacts

Want a network to play with before you've added real contacts? After
signing in once with your email:

```bash
export SUPABASE_URL=https://<your-ref>.supabase.co
export SUPABASE_SERVICE_ROLE_KEY=<service-role-key>   # NOT the anon key
export SEED_USER_EMAIL=<the email you signed in with>
npm run seed
```

This inserts 12 plausible academic/industry contacts so the graph and
insights views have something to render. The script uses the service-role
key, so it bypasses RLS — run it only on your own machine. Delete the
sample rows from the Supabase dashboard (`contacts` table) when you're
done playing.

### 4. Deploy

Connect the repo to [Netlify](https://app.netlify.com), set the three env
vars above, and deploy. The build command (`npm run build`) and publish dir
(`dist`) are already configured in `netlify.toml`. The AI-insights function
is automatically deployed from `netlify/functions/insights.ts`.

Once deployed, open the site on your phone and use "Add to Home Screen" to
install the PWA.

## Project layout

```
src/
  lib/         supabase client, shared types, pure filter logic
  hooks/       useAuth, useContacts (TanStack Query), useFilters (URL-synced)
  components/  FilterBar, ViewToggle, ContactForm, AuthGate, Layout
  views/       PhoneBookView, GraphView, InsightsView
netlify/
  functions/   insights.ts  (Claude proxy, JWT-verified)
supabase/
  migrations/  0001_init.sql
```

## Verifying end-to-end

See the **Verification Plan** at the bottom of the original planning doc
(`/root/.claude/plans/refactored-jingling-shell.md`). In short: sign in, add
five test contacts, try each filter, toggle between phone-book and graph,
click Generate on the insights view, then repeat on a phone.
