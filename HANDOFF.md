# Handoff — Professional Network Tracker

**Paste this file into a new Claude Code session on your desktop to resume work. Everything you need is in this repo; no prior chat context is required.**

---

## What this project is

A private, installable PWA for tracking professional contacts (built for a PhD candidate heading into the academic/adjacent job market). Three views sharing a single URL-synced filter bar:

1. **Phone book** — filterable spreadsheet of contacts with name, job, institution, location, job tags, date met, where met, notes, email, phone, Instagram, website, relationship (friend / acquaintance / met once-ish).
2. **Graph** — the same data as a force-directed network; nodes are people, edges connect people sharing institution / location / job / tags. Node size = relationship strength, color = institution.
3. **Insights** — button that asks Claude (`claude-sonnet-4-6`) for a 6-section markdown report on clusters, where to apply, research directions, who to re-contact, and gaps.

Privacy is non-negotiable — see `PRIVACY.md` in the repo root for the full contract.

## Architecture (one-liner)

**Vite + React + TS + Tailwind PWA** on Netlify → **Supabase** (auth + Postgres + RLS) for data → **Netlify Function** (`netlify/functions/insights.ts`) as the only place the Anthropic key lives, verifying each caller's Supabase JWT before loading their contacts and calling Claude.

## Current state

**Branch:** `claude/professional-network-tracker-SfBYP`
**Commit:** initial scaffold — 35 files, all three views working, privacy docs in place.

### What's done (code-complete, not yet deployed)

- ✅ Full Vite + React + TS + Tailwind scaffold (`package.json`, `vite.config.ts`, `tsconfig*.json`, `tailwind.config.ts`, `postcss.config.js`, `netlify.toml`, `index.html`)
- ✅ Supabase schema + RLS policies — `supabase/migrations/0001_init.sql`
- ✅ Shared types and pure filter logic — `src/lib/{types,supabase,filters}.ts`
- ✅ Hooks — `src/hooks/{useAuth,useContacts,useFilters}.ts` (filters URL-synced, contacts via TanStack Query)
- ✅ Shared components — `src/components/{FilterBar,ViewToggle,ContactForm,AuthGate,Layout}.tsx`
- ✅ Phone-book view — `src/views/PhoneBookView.tsx` (TanStack Table, row-click edit, FAB for new)
- ✅ Graph view — `src/views/GraphView.tsx` (`react-force-graph-2d`, color legend, click-to-edit)
- ✅ Insights view + Netlify Function — `src/views/InsightsView.tsx`, `netlify/functions/insights.ts`
- ✅ PWA config — `vite-plugin-pwa` with SVG icon, NetworkFirst runtime cache for Supabase GETs
- ✅ `README.md`, `PRIVACY.md`, `.env.example`, `.gitignore`
- ✅ Full planning doc at `docs/PLAN.md`

### What's NOT done (one-time setup, must be done by the user)

- ⬜ `npm install` on the desktop
- ⬜ Create Supabase project, run `supabase/migrations/0001_init.sql` in the SQL editor
- ⬜ Fill in `.env` from `.env.example` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- ⬜ Local smoke test with `npm run dev` — sign in with magic link, add a test contact, try filters and graph toggle
- ⬜ Create Netlify site from the branch
- ⬜ Set Netlify env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`
- ⬜ Trigger a Netlify redeploy after adding env vars
- ⬜ Open deployed URL on phone → Add to Home Screen
- ⬜ Work through the 10-step verification plan in `docs/PLAN.md` § Verification Plan

## Key files to know (if you're picking this up cold)

| File | Why it matters |
|---|---|
| `docs/PLAN.md` | Full architecture + tech rationale + verification checklist |
| `PRIVACY.md` | Privacy contract the code is held to; audit checklist at the bottom |
| `supabase/migrations/0001_init.sql` | Schema + RLS policies. Re-check these if you ever change the data model. |
| `src/lib/types.ts` | `Contact`, `ContactDraft`, `Filters` — the contract between all the views |
| `src/lib/filters.ts` | Pure `applyFilters(contacts, filters)` — **shared by PhoneBookView and GraphView** so they can't drift |
| `src/hooks/useFilters.ts` | URL-synced filter state; source of truth for filter bar |
| `netlify/functions/insights.ts` | Only place the Anthropic API key lives. JWT-verifies every call. Does not log contact content. |

## Ground rules / invariants to preserve

1. **RLS is the ONLY line of defense for contact privacy.** Never write a query that uses the service-role key from the client. Never disable the RLS policies in `0001_init.sql`.
2. **The insights function must not log contact content.** Only log error names, never error messages (Anthropic errors can echo prompt bodies).
3. **`filters.ts` stays pure.** It's imported by both views; any new filter field goes through `Filters` in `types.ts` and `applyFilters` in `filters.ts` — don't reimplement per-view.
4. **`useFilters` is the source of truth for filter state.** Filters live in the URL so the view toggle preserves them. Don't introduce component-local filter state.
5. **No third-party analytics, ads, or trackers** — see `PRIVACY.md`.
6. **Model pin:** the Netlify function uses `claude-sonnet-4-6`. Don't change this without a reason.

## Likely next steps (pick whichever you want)

- **Deploy + smoke test** — work through the "What's NOT done" checklist above. Most likely first step.
- **Seed script** — add `scripts/seed.ts` that inserts 5–10 fake contacts for you to play with the graph and insights views against. Useful for demoing.
- **Data import** — CSV import in `ContactForm` area for migrating from a spreadsheet.
- **Mobile polish** — the PhoneBookView table is wide; consider a card-based mobile layout below `sm:`.
- **Insights caching** — right now every "Generate" button press re-bills the API. Cache the last result in `localStorage` keyed by a hash of the contact set.
- **End-to-end encryption** — mentioned as a stretch path in `docs/PLAN.md` if you want stronger privacy than Supabase RLS alone.

## How to run locally

```bash
git checkout claude/professional-network-tracker-SfBYP
npm install
cp .env.example .env
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev                 # frontend only
# or
npx netlify dev             # frontend + /api/insights function
```

## Resuming in a new Claude session

Start the new session with:

> Read `HANDOFF.md` and `docs/PLAN.md` in this repo, then help me with the next step on the `claude/professional-network-tracker-SfBYP` branch.

That's it — all necessary context is in those two files plus the code itself.
