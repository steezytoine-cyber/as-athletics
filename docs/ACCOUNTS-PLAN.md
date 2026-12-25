# Next phase: client accounts, real credits, real bookings

Status 2026-12-24: decisions made, step 1 (accounts) live and tested on the owner's phone. Step 2 (credits) live. Step 3 (real bookings) live since 2026-12-24. Step 4 (client home) live. The full brief is sections 15, 16, 22, 23 and 24 of `MASTER-PROMPT.md`; `CLAUDE.md` wins where they differ.

## Goal
A client signs in, sees their credits, and books a real session that Dre sees. Two people can never get the same time, and credits can never go wrong.

## What already exists
- Dre's settings are live and shared (`lib/booking/store.ts`, tables `coach_settings`, `coach_settings_history`, `coach_attempts`).
- All booking rules are in `lib/booking/engine.ts`. Reuse them on the server; do not write them twice.
- `POST /api/booking/sessions` checks every rule but stores nothing. Credits and sessions in `lib/booking/client.ts` and `ledger.ts` live on one device.
- Coach sign-in is one shared passcode (`lib/coach/auth.ts`).

## Confirmed by Dre
- 30 min is 1 credit, 60 min is 2. Cancelling needs 24 hours.
- His private clients book through a private link, with hours only they can see. The public side must never hint that those hours exist.
- Canvas Training is not named, linked or integrated anywhere.

## Decided by the owner, 2026-12-24
1. **Sign in:** Dre texts a personal invite link, the client sets up a passkey (Face ID or fingerprint). No passwords, no email service. Lost phone: Dre sends a fresh link, which can lock out the old phone.
2. **Who can join:** only people Dre invites. Everyone else gets a "request to train" form.
3. **Credits:** Dre adds them by hand after he is paid, with a reason. No online payments in this phase.
4. **Bookings confirm right away.** Dre gets an "approve each one first" switch.
5. **Late cancel or no-show uses the credit,** and Dre can give it back with one tap. The owner agreed on Dre's behalf "for now", so it must be a setting, not hard-coded.

**GrokBot will run Dre's daily tasks** (owner, 2026-12-24). So every coach action is one server function that takes who did it (`coach`, `client`, later `assistant`) and writes it to a history that only grows. The assistant will call those same functions with its own key and limits. Never give it the coach passcode or the database.

**Passkeys belong to one web address.** If Dre wants his own domain, connect it before real clients join, or every client needs a new invite.

Still open with Dre: whether private-link clients use credits (off by default, per link), whether Central time and 12 hours' booking notice are right (both guesses), and whether he is free to book those clients through his own site.

## Must be true when done
- The database itself blocks overlapping bookings (constraint, not only a check in code). Overlap covers partial clashes, such as a 60 at 5:00 against a 30 at 5:30, and public against private.
- Booking and credit entry are written in one transaction. Repeating the same request (double tap, bad signal) makes one booking.
- Credits are a list of entries that only grows, each with amount, reason, who, and when. The balance is worked out from it and can never go below zero.
- The server decides who the client is. Never trust a client id sent by the browser. Each person can read only their own records.
- A taken private time shows to the public only as not available, the same as any closed time.
- Changing Dre's hours never deletes or moves a session that is already booked. Show him the clash.
- Invite and sign-in tokens are stored hashed, expire, and work once.
- Collect only name, contact and what booking needs. No health details.

## Build order, with a review stop after each
1. **Accounts:** clients table, invites, sign-in, sign-out, recovery. Dre's Clients page: add, invite, pause.
2. **Credits:** ledger in the database, Dre adds or corrects credits with a reason, client sees balance and history.
3. **Bookings:** real booking and cancelling, Dre's day and week view, calendar file. Remove the "Practice calendar" labels only here, once it is proven.
4. **Client home:** next session, credits, history, in the same gritty 3D style as the calendar.
Later: reminders, progress tracking, photos with consent, GrokBot.

## Traps
- Vercel set the live `DATABASE_URL` for all environments. Preview builds now ignore it (`store.ts`), but a local copy with that address would still reach it. Never test against it. Use PGlite, as `tests/run.mjs` does, or a separate Neon branch.
- Tables are made by numbered migrations (`lib/db/migrate.ts`) on first use. Never run a destructive change without the owner's OK.
- Neon added settings for its own auth, data API, storage and AI gateway. The site uses only `DATABASE_URL`. If the data API is used or switched on, tables need row-level security first.
- Neon has a free-plan limit on storage and compute time. Do not poll the database.
- Old bookings and credits on people's devices are practice data. Do not import them.

## Tests to add
Two people booking the same time at once, partial overlaps, double tap, not enough credits, cancelling to the minute at 24 hours, one client asking for another's records, used and expired invites, a paused client, and the existing private-hours leak tests against real bookings.


## Step 1 design (accounts)
**Approaches weighed:** a hosted sign-in service (Clerk, Auth0) is quicker, but puts client names with another company, costs money later and has its own look. Emailed codes need an email service and a domain. Chosen: passkeys on our own database with the SimpleWebAuthn library.
- `lib/db/migrate.ts`: numbered migrations, run once each under a lock. Only ever add to the list.
- `lib/clients/`: `clients.ts` (every action, no web code in it), `passkeys.ts`, `session.ts`.
- Pages: `/coach/clients` (locker wall), `/join` (your locker), `/locker` (sign in, then a simple "you're in"), `/request`.
- Invite: 256 random bits, after the `#` so it stays out of server logs and message previews cannot use it up. Stored hashed, 7 days, one live link per client, used up only when the passkey is saved.
- Sessions: random token, stored hashed, 90 days, checked against the client on every request, so pausing works at once.
- Preview builds never use the live database: `store.ts` ignores `DATABASE_URL` when `VERCEL_ENV` is `preview`, unless `PREVIEW_DATABASE_URL` is set.

## Step 3 design (bookings)
- A booking's id is the key the browser made for that try, so a retry finds the same booking. All changes to bookings take turns behind one lock, and an exclusion constraint backs that up.
- States: asked, booked, declined, cancelled, late, noshow. Exact moments are stored; Dre's time zone is only for showing them. The cancel rule is copied onto each booking, so changing the setting never changes a deal already made.
- A late cancel frees the time and keeps the credits used, if `lateUses` is on. The page says which will happen, and the server refuses if the deadline passed in between.
- A request nobody answers before its start time is let go and the credits return (actor `site`).
- Dre books a client in himself with `bookFor` (live since 2026-12-24). A time he picks outside his hours is marked `outside_ok`, so it is never listed as a clash.
- Weekly repeats (live since 2026-12-24): up to 26 weeks, inside the 180 days Dre can book ahead. Taken weeks and his time off are skipped, and he can switch any free week on or off. Each week is its own booking with its own credits, so cancelling one never touches the others.
- Client home (live since 2026-12-24): one page, one request, nothing in it that isn't the client's own. Weights, measurements, goals and photos are left for progress tracking, because Dre has not said what he wants to record.
- Deleting a client (live since 2026-12-24): the owner asked for it so test clients can be cleared before launch and Dre can remove people. Before launch: delete every test client on `/coach/clients`.
- Not built yet: moving a session, alerts to anyone (planned in `ALERTS-PLAN.md`).
