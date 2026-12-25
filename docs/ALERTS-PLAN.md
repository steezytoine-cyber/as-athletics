# Alerts and reminders

Status 2026-12-25: step 1 is live and rang on the owner's phone. Step 2 is built. The owner said to use the suggested settings and not wait for Dre. The morning list has its own time, so it can come before quiet time ends. Brief: section 21 of `MASTER-PROMPT.md`. `CLAUDE.md` wins where they differ.

## Goal
Dre knows about a booking or a cancellation within moments, without opening the site. Clients don't forget sessions, and hear about it when Dre changes something. Nobody gets the same alert twice, or one that is no longer true.

## Recommended
**Three ways to reach people, one engine.**
1. **Phone notifications** (web push), first for Dre, then for any client who switches them on. Free, no other company's account. On iPhone the site has to be on the Home Screen first, and permission needs a tap. Fine for Dre, who sets it up once. Too much to ask of every client.
2. **Texts for clients** (Twilio), because they reach everyone with nothing to set up. They cost money, and US carriers want the sender registered first.

3. **Email as the backup** (Resend, free up to 3,000 a month and 100 a day), possible because Dre is buying a domain. For clients whose contact is an email address, or who say no to texts. Not the main way: too easy to miss for a same-day change.

Weighed and left out: **WhatsApp** (another app and another approval), **texts from Dre's own number** (no supported way; the ready-written texts he has today stay as the backup).

## Who hears what
| Dre | Client |
|---|---|
| Someone booked | Reminder before free cancelling ends |
| Someone is waiting for a yes | Reminder shortly before the session |
| Someone cancelled, and whether it was late | Dre said yes, or can't make it |
| Someone asked for a spot | Dre booked them in, or cancelled |
| The day's sessions, each morning (can be off) | Credits added; running low |

- Nobody is alerted about what they just did themselves. A weekly run is one alert, not 26.
- Every line can be switched off by Dre at `/coach`; clients can switch off their own.
- Words stay plain and short. Texts avoid curly quotes and emoji, which more than halve how much fits in one text.
- An alert never names another client to a client, and never hints that private hours exist. Dre's lock screen shows a name and a time, no contact details.

## Timing
- First reminder: 3 hours before free cancelling ends, so it can still change what they do. Follows Dre's own cancel rule, and is skipped when that rule is 0.
- Second reminder: 2 hours before the session.
- Quiet from 9 PM to 8 AM in Dre's time zone. A reminder that lands in there goes out earlier, the evening before. Other alerts wait until 8, except a change to a session within the next 12 hours.
- Booked too late for a reminder: skip it, never send it late.
- All of these are settings on `/coach`, not hard-coded.

## How it works
- Migration 8: `alerts` (who, which session, kind, words, due, state, tries, unique `key`) and `alert_devices` (one row per phone). An alert is written in the same step as the change that caused it, so there is never one without the other, and the unique key makes a double impossible.
- Sending happens after that step is saved, so a slow sender can never hold up or undo a booking. Failures retry a few times, then stop.
- States: waiting, sent, delivered, failed, dropped. "Sent" only once the service has accepted it. A failed one shows Dre the ready-written text to send himself.
- Right before sending, look again: is the session still on, at that time, and is the person still active? If not, drop it.
- Reminders: one Vercel Schedule, a private function every 15 minutes from 7 AM to 10 PM Central. That is as often as Vercel's free plan allows, and it can run up to 15 minutes late. It also wakes the free Neon database, so it stays off at night; estimate 40 of the 100 free compute hours a month. Measure after a week.
- `lib/alerts/` has the rules with no web code. `push.ts`, `text.ts` and `email.ts` are swappable senders behind one shape. GrokBot later uses the same functions.
- `removeClient` must also erase that client's alerts and devices. Pausing a client stops theirs.
- Preview, practice and test copies can never send. Tests use a fake sender. One switch at `/coach` stops everything.

## Dre's domain (owner, 2026-12-25: the site will live on a domain Dre pays for)
Sign-ins, phone notifications and the Home Screen icon all belong to one exact web address. None of them move when the address changes. So:
0. His current address, `as-athletics.square.site`, is Square's and can't be moved here (`DRE-CURRENT-SITE.md`). Recommended: `as-athletics.com`.
1. Dre buys the domain in his own account, so he owns it. Auto-renew on: if it lapses, the site, sign-ins and email all stop.
2. Pick one main address, with or without `www`, and send the other one to it. To a sign-in they are two different places.
3. Connect it before any real client joins, and before Dre turns on alerts on his own phone for good. Until then alerts are only for trying out.
4. Once it works, send `as-athletics.vercel.app` to it, so nobody sets up on the old address. Links already sent keep working: the part after `#` survives.
5. Then remake test accounts, set up email sending (a few DNS records), and use the domain's address on the Twilio forms and in texts.
6. At launch, on the owner's word: let search engines in. Every page is hidden from them today (`robots`).
The code has no web address written into it (checked 2026-12-25), so connecting the domain needs settings, not a rebuild.

## Texts: what has to be true first
- The Twilio account is in Dre's name, because he is the sender. He enters his own details and card. Keys go into Vercel's settings, never into chat or the repo.
- Registration depends on whether he has a tax ID (EIN). Without one: "Sole Proprietor". With one: he must not use that route.
- The site needs public Privacy Policy and Terms pages, and a text consent box on `/join` that is separate and starts empty. Dre must read and approve those pages. STOP and HELP must work.
- Clients who already joined are asked in their locker; no answer means no texts. `contact` is free text today, so a real phone number has to be recognised, and an email address gets email instead.
- Twilio says review takes up to 5 business days, and can be refused and resubmitted.

## Cost (checked 2026-12-25, confirm before buying)
- Phone notifications: free.
- Twilio, no EIN: $4.50 + $15 once, then $2 a month + $1.15 for the number + about 1.3 cents per text (160 characters). With 20 clients training twice a week that is about 400 texts, roughly $10 a month, more if words run long.
- Email: free at this size. The domain itself: Dre pays, price depends on the name.
- **Vercel:** the site is on the free Hobby plan, whose terms allow only personal or non-commercial use. A paid training business most likely needs Pro, $20 a month, before launch, alerts or not. Pro also lets reminders run to the minute.

## Build order, with a review stop after each
1. **The engine and Dre's phone.** Both tables, the rules, push, "Turn on alerts" at `/coach` with a test button, all of Dre's alerts. The site gets a Home Screen icon and name from the approved logo.
2. **Reminders and client alerts by phone notification,** switched on from the locker.
3. **Texts and email.** Privacy, terms and consent first, then Twilio once Dre is approved. Needs the domain connected.
Step 1 can be built before the domain is bought. Step 2 can be built too, but not switched on for real clients until it is connected.
Start Dre's Twilio registration once the pages from 3 are up, so building 1 and 2 is not held back.

## After this phase
- **Pay for credits with Dre's own Square.** Square tells our site when a payment is complete, and only then are credits added, once per payment. Needs his package prices, session length and his OK. Its own plan first.
- **GrokBot.** Reports say Grok Bot can connect to a custom tool server (MCP); check it on Dre's own account, since plan limits are unclear. Ours would be one private address on the domain, with its own key and limits, calling the same functions as `/coach` with the actor `assistant`. So it needs the final domain first. It can read the same alerts; it never sends its own copies. Deleting a client and taking credits off should need Dre's yes.

## Tests to add
Each alert written once under double taps and races; none when the change fails; a cancelled or changed session sends no reminder; every quiet-hours edge, both clock changes and a client in another time zone; a dead phone is forgotten; a sender that is down never blocks a booking; no private hours or other clients in any words; deleting a client erases theirs; preview copies send nothing.

## Open questions
1. Clients: texts plus free phone notifications, with email as the backup (recommended), or free only?
2. Reminder times: as above?
3. Dre's list: all five, with the morning rundown on?
4. Quiet hours 9 PM to 8 AM, with same-day changes let through?
5. For Dre: does he have an EIN, and is he happy to hold the texting account?
6. For the owner: whose Vercel account should the site live on at launch, and who pays for it?
7. For Dre: `as-athletics.com`? He has no domain of his own yet as far as we know.
