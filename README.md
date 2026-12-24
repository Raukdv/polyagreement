# PolyAgreement

Web app to record agreements by **space** (a relationship, later a professional project):
principles (shared values), negotiables, non-negotiables and boundaries.

Stack: Next.js 16 (App Router, TypeScript) · Tailwind + shadcn/ui · Supabase (Auth + Postgres + RLS).
Runs on free tiers: Vercel Hobby + Supabase Free.

Roadmap: [ROADMAP.md](ROADMAP.md).

## Setup

### 1. Supabase (free project)

1. Create a new project at supabase.com.
2. **SQL Editor** → paste and run each file in [`supabase/migrations/`](supabase/migrations/), oldest first:
   - `20261221000000_init.sql` (profiles, spaces, members, agreements)
   - `20261222000000_agreement_participants_and_notes.sql` (people involved in each agreement, notes)
   - `20261223000000_notifications.sql` (in-app notifications, created by database triggers)
   - `20261224000000_negotiations.sql` (negotiation requests on negotiables + "Negotiated" log)
   - `20261225000000_reminders.sql` (personal reminders per space; enables `pg_cron` and schedules one daily job)
   - `20261226000000_reminder_emails.sql` (reminder emails through Resend, sent by the same daily job via `pg_net`)
   - `20261227000000_ai_reviews.sql` (AI reviews: saved results, 5 per person per 24 h, daily cleanup job)
   - `20261228000000_agreement_fixes.sql` ("Fix this agreement": whole-agreement AI corrections, same quota)
   - `20261229000000_participants_add_by_involved.sql` (people involved in an agreement can add other members to it)
   - `20261230000000_fix_reminder_trigger.sql` (reminder trigger: lets the daily job reschedule after sending)
   - `20261231000000_negotiation_notifications_read.sql` ("new proposal" notifications marked read on vote and when the proposal closes)
   - `20270101000000_principle_values.sql` (value tags on principles, each person's stance, AI comparison of values)
   - `20270102000000_space_relationship_types.sql` (relationship types of a space as tags: catalog + custom)
   - `20270103000000_member_bonds.sql` (bonds between two members of a space: neutral types, own names, bell notice)
   - `20270104000000_external_people.sql` (people without an account: name/alias and note, each member's bond with them, which agreements affect them)
   - `20270105000000_agreement_links.sql` (links between agreements of a space: comes from / conditions / related; bell notice to the authors)
   - `20270106000000_agreement_visibility.sql` (agreements visible to the whole space or only to the people involved; notices for people added, leaving or removed, edits, deletions by the space owner, «affects»/values changes and withdrawn proposals)
   - `20270107000000_space_invitations.sql` (invitations: any member invites by email or with a single-use link that expires in 7 days; the person accepts or declines; the direct add `add_space_member` is dropped)
   - `20270108000000_invitations_existing_accounts.sql` (an email invitation goes to the account that had the address when inviting; people without an account get a link)
   - `20270109000000_user_tours.sql` (step-by-step tutorial per section: seen sections and "don't show again" kept per account, readable only by that person)
3. **Authentication → URL Configuration**
   - Site URL: your Vercel URL (or `http://localhost:3000` while developing).
   - Redirect URLs: `http://localhost:3000/auth/callback` and `https://<your-vercel-domain>/auth/callback`.
4. Optional for a private demo: **Authentication → Sign In / Providers → Email** → turn off *Confirm email*.
   With it off, anyone can sign up with an address they do not own. Invitations stay safe (an email invitation goes to the account that already had the address), but keep it on for real use.
   Supabase's built-in email sender only allows a few emails per hour.
5. **Project Settings → API**: copy the project URL and the publishable key.
6. Optional, reminder emails ([Resend](https://resend.com), free plan): verify your domain in Resend, create an API key
   with *sending access*, then store three secrets in **Supabase Vault** from the SQL Editor (never in code):

   ```sql
   select vault.create_secret('<resend-api-key>', 'resend_api_key');
   select vault.create_secret('PolyAgreement <reminders@your-domain.com>', 'email_from');
   select vault.create_secret('https://<your-vercel-domain>', 'site_url');
   ```

   Without them, reminders still arrive in the app's notification bell.
7. Optional, AI review ([Groq](https://console.groq.com), free tier): create an API key and set `GROQ_API_KEY` as a
   server env var (local `.env.local` and Vercel; never `NEXT_PUBLIC_`). Only agreement titles, details and categories
   are sent, never names, emails or notes. Groq does not train on API data; for extra privacy, turn on
   *Zero Data Retention* in the Groq console (Settings → Data Controls) if your plan offers it.

### 2. Local

```bash
cp .env.example .env.local   # fill in the two Supabase values
npm install
npm run dev                  # http://localhost:3000 → redirects to /es
```

### 3. Vercel

Import the repo, add the same env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
optionally `NEXT_PUBLIC_SITE_URL`, `GROQ_API_KEY`, `GROQ_MODEL`), deploy.

## Structure

```
src/
  proxy.ts                 locale prefix, session refresh, optimistic auth redirects
  app/[lang]/              all pages (es default, en)
    (auth)/login, signup
    (app)/spaces, spaces/[spaceId]
  app/auth/callback/       auth email links
  i18n/                    dictionaries es/en
  lib/dal.ts               reads (through RLS)
  lib/actions/             Server Actions (auth, spaces, agreements)
supabase/migrations/       schema + RLS
guides/                    project conventions
.claude/                   project memory: context, progress, todo, notes
```
