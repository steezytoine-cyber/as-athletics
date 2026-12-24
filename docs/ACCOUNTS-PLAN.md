# Next phase: client accounts, real credits, real bookings

Status 2026-12-24: planned, not started. A proposal for the owner (P) to review, except where marked confirmed. The full brief is sections 15, 16, 22, 23 and 24 of `MASTER-PROMPT.md`; `CLAUDE.md` wins where they differ.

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

## Decide before building (ask P, one short set of questions)
1. **How clients sign in.** Suggested: Dre adds a client and gets a personal invite link to text them, then the client sets up a passkey (Face ID or fingerprint). That needs no email service. Emailed codes are the usual backup, but need an email service and a domain. Lost-phone recovery must be covered either way: Dre sends a fresh link.
2. **Who can join.** Suggested: only people Dre invites, so strangers cannot fill his calendar. New people get a "request to train" form.
3. **How credits are added.** Suggested: Dre adds them by hand after he is paid however he is paid now. No online payments in this phase.
4. **Does a booking confirm right away, or does Dre approve it?** Not decided.
5. **What happens to credits on a late cancel or a no-show.** Not decided. Do not assume they are lost.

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
- **Preview and local use the same database as the live site** (Vercel set `DATABASE_URL` for all environments). Never test against it. Use PGlite, as `tests/run.mjs` does, or a separate Neon branch.
- Tables are created on first use by `prepare()`. Move to numbered migrations before adding tables. Never run a destructive change without the owner's OK.
- Neon added settings for its own auth, data API, storage and AI gateway. The site uses only `DATABASE_URL`. If the data API is used or switched on, tables need row-level security first.
- Neon has a free-plan limit on storage and compute time. Do not poll the database.
- Old bookings and credits on people's devices are practice data. Do not import them.

## Tests to add
Two people booking the same time at once, partial overlaps, double tap, not enough credits, cancelling to the minute at 24 hours, one client asking for another's records, used and expired invites, a paused client, and the existing private-hours leak tests against real bookings.
