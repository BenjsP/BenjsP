# Privacy contract

This app exists so one person (you) can keep a private record of the
professionals they've met. The contact data is sensitive — names, emails,
phone numbers, personal notes — and this document is the explicit
privacy contract the code is held to. If you ever find the code drifting
from these guarantees, fix the code or update this doc.

## What's stored, and where

| Data | Where it lives | Who can read it |
|---|---|---|
| Your email | Supabase `auth.users` | You (and Supabase staff, under their [privacy policy](https://supabase.com/privacy)) |
| Contact rows | Supabase `public.contacts` | Only the authenticated user whose `auth.uid()` matches the row's `user_id`, enforced by RLS policies in `supabase/migrations/0001_init.sql` |
| Nothing | Netlify Function memory | Cleared between requests; no database, no logs of contact content |
| Nothing | Anthropic | Subject to [Anthropic's privacy policy](https://www.anthropic.com/legal/privacy); the data leaves your Supabase row only when you press "Generate insights" |

## Guarantees

1. **No other user can read your contacts.** Even if the anon key is
   leaked, RLS policies only allow `SELECT` where `auth.uid() = user_id`.
   The same holds for `INSERT`, `UPDATE`, `DELETE`.
2. **No server-side logging of contact content.** The Netlify insights
   function does not `console.log` the request body, the Supabase result,
   or Claude's response. It only logs the error *name* on failure, never
   the message (which could echo prompt content).
3. **Anthropic API key never reaches the browser.** It lives only in the
   Netlify Function environment. The browser talks to `/api/insights` with
   a short-lived Supabase JWT, and the function re-verifies that JWT on
   every call before loading data.
4. **No third-party analytics, ads, or trackers.** The HTML ships no
   Google Analytics, Plausible, Sentry, Segment, etc.
5. **Transport encryption.** All traffic runs over HTTPS (Netlify and
   Supabase defaults).
6. **Offline cache is local.** The service worker caches Supabase GET
   responses on-device so the phone-book view works offline. These caches
   live only in the browser's Cache Storage and are scoped to the origin.

## Things this app does NOT currently do (and you should know about)

- **End-to-end encryption.** Contact rows are stored in plaintext in
  Supabase's Postgres. Supabase staff with DB access could, in principle,
  read them. If you want stronger guarantees, the plan file lists
  "Local-first + end-to-end encrypted sync" as an alternative path.
- **Two-factor auth.** Sign-in is a single-factor magic link. Enable 2FA
  on your email account.
- **Anthropic data retention.** Prompts sent to Claude may be retained by
  Anthropic per their privacy policy and current data-handling terms.
  Check the latest terms before pressing "Generate insights".

## Auditing checklist

When you re-audit the code (periodically or after changes), confirm:

- [ ] `supabase/migrations/0001_init.sql` still has RLS enabled and all
      four own-only policies on `public.contacts`.
- [ ] `netlify/functions/insights.ts` still calls `supabase.auth.getUser(jwt)`
      before touching the database and uses the `user_id` from that call
      (never from the request body).
- [ ] That function does not log contact content on any code path.
- [ ] `ANTHROPIC_API_KEY` is referenced only in `netlify/functions/insights.ts`
      — never in anything under `src/`.
- [ ] `index.html` has no `<script src=…>` pointing at an analytics domain.
- [ ] `src/lib/supabase.ts` only uses `VITE_SUPABASE_ANON_KEY`, never the
      service role key.
