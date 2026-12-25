# A.S. Athletics flagship site

Read these before building: `docs/BUILD-PLAN.md`, then `docs/MASTER-PROMPT.md`. Accounts, credits and bookings are done: `docs/ACCOUNTS-PLAN.md`. **Next phase: `docs/ALERTS-PLAN.md`** (waiting for the owner's answers). The reference sheets (`docs/references/`) are kept on the owner's Mac, not in this repo.

## Overrides to the master prompt (these win)
- Accent is the logo gold `#F4CF4B`, everywhere the prompt says lime (`#A3E635`). Crimson `#EF4444` stays secondary.
- Tagline: Always Striving. Quote, word for word: "We'll never know our full potential unless we push ourselves to find it"
- Logo: `public/as-logo.svg` is the approved logo file (owner's decision, 2026-12-23). Use it for everything.
- GrokBot is Dre's own existing account. Build a swappable adapter; what his account supports is unknown.
- Dre's answers, 2026-12-24: 30 min is 1 credit and 60 min is 2. Cancelling needs 24 hours. His hours are not known yet; he will set them himself at `/coach`. Central time is confirmed (owner, 2026-12-24). **Canvas Training must not be named, linked or integrated anywhere on this site**, so Part III and Phase 4 of the master prompt are off. His other clients book through a neutral private link that shows hours only they can see. The public calendar must never reveal that private hours exist.
- Dre's current site, real services, prices and tools (Square, PT Distinction): `docs/DRE-CURRENT-SITE.md`. Not to be used on the site until he confirms them.
- The site will live on a domain Dre pays for (owner, 2026-12-25). Sign-ins and phone alerts belong to one exact address, so connect it before real clients join: `docs/ALERTS-PLAN.md`. Never write a web address into the code.
- Haptics on taps and booking (visual pulse on iPhone). Gym sounds off until unmuted, small corner button.
- Gritty, vintage, cinematic. The owner rejected the first version (`previous-version/`) as too basic. The hero equipment must be the baked Blender models in `public/models`.

## Working rules
- Quality comes first. Recommend what is best for the product, never a cheaper shortcut (owner's rule, 2026-12-24).
- Build in phases. Stop at each review checkpoint.
- Compare screenshots at phone and desktop size with the reference sheets before showing anything.
- Never invent Dre's credentials, services, prices, clients or results. Label placeholders and demo data.
- Client photos need written consent plus Dre's approval. AI-made bodies are labelled illustrations, never client results.
- Ask before spending Meshy or video credits, or publishing anywhere new.
- Live site: https://as-athletics.vercel.app (every push to `main` deploys). Owner's standing OK (2026-12-23): push to `main` after every few finished checkpoints, and whenever he asks for a version to show Dre. Only push work that builds and has been checked at phone and desktop size.
- `three` is pinned to 0.187: 0.188 is outside the range `postprocessing` supports.

## Which skill leads
One lead per job, so they do not fight each other.
- Overall art direction: `design-taste-frontend`. The brief above beats its defaults.
- Critique and polish pass: `impeccable`.
- Scroll work: `gsap-scrolltrigger`, `gsap-timeline`, `gsap-react`, `gsap-performance`.
- Interface motion and touch: `emil-design-eng`, `animate`, `gestures`, `mobile-native`, `review-animations`.

## Where things are (Phase 1A approved, statue, practice calendar and coach page live 2026-12-24)
- `components/site/World.tsx`: the 3D journey, one camera move driven by one number, T (0 hero, 1 through the logo, 2 to 5 equipment, 6 the statue, 7 sign, 8 end).
- `components/site/athlete.ts`: the Evolution statue, one mesh blended soft to trained to built. Data is `public/models/athlete.bin`, made by `blender/body.py` then `blender/export.py` from the CC0 MakeHuman body. It is artwork and must keep its "not a client result" label.
- `components/site/Site.tsx`: page sections. `content.ts`: all wording, programs and demo numbers. `sound.ts`: gym sounds made in code.
- `blender/`: Python scripts that make the equipment and the stills (`pip install bpy`, Python 3.13). Edit these to change a model.
- `preview/`: `node preview/assets.mjs <blender out> public/models <names>` compresses models, `node preview/build.mjs` makes the one-page review build.
- Placeholders waiting on Dre: portrait and story, services, client photos. Higgsfield is connected on the free plan (10 credits; a 5 second clip is 35). Ask before buying.
- `/book`: `components/booking/Booking.tsx` and `app/book/book.css`. Month is a wall of iron blocks (taller means more open times), times are a weight stack with a gold pin, credits are plates on a bar. CSS 3D on real buttons. Metal comes from `blender/booking.py`.
- `/coach`: `components/coach/Coach.tsx`. Dre changes his hours, private links, time off, spot, notice and cancellation here. Anything he has not decided stays empty and the site says so ("Hours coming soon"). New undecided values go in `settings.ts` with a control on this page, never hard-coded.
- `lib/booking/`: `settings.ts` is the shape of Dre's settings. `engine.ts` is every rule, with no database or browser in it. `store.ts` keeps settings in Postgres. `client.ts` falls back to this-device practice mode when no database is connected. `ledger.ts` is the credit history. `config.ts` has only the confirmed credit prices.
- `npm test` checks the rules, including that private hours never leak. Run it before pushing.
- Shared hours are ON since 2026-12-24: a free Neon Postgres database is connected in Vercel (`DATABASE_URL`) and `COACH_PASSCODE` is set. The owner signed in and saved with hours empty, so the public calendar says "Hours coming soon". Never ask for or print the passcode. Never test against the live database. 
- The "Practice calendar" label must stay wherever a booking is not real: sample hours, device mode and preview builds.
- Client accounts (step 1, live since 2026-12-24): `/coach/clients` is Dre's locker wall, `/join` is where an invite lands, `/locker` is client sign-in and home, `/request` is "ask for a spot". `lib/clients/clients.ts` holds every action and records who did it; the GrokBot adapter must call those, not the database. Lockers are `components/client/Locker.tsx`, art from `blender/booking.py`. Client home (step 4, live since 2026-12-24): `/locker` once signed in is `components/client/Home.tsx`. The next session is the gold block on the shelf, credits are plates on the rod, and the card inside the door gets a stamp per session done; below are the stack of upcoming sessions, credits and 12 weeks of work. `myHome` in `lib/booking/sessions.ts` is the one read behind it, and a session counts as done only once it is over and not marked missed. If Dre cancels or declines one, the client is told there.
- Credits (step 2, live since 2026-12-24): `lib/clients/credits.ts`, table `credit_entries`. The list only grows and the balance is always its sum; the database itself refuses anything below zero. Every change needs a fresh `key`, so a double tap or a retry counts once. A booking takes its credits once and can give them back once. Plates on a bar are `components/client/Plates.tsx`.
- Real bookings (step 3, live since 2026-12-24): `lib/booking/sessions.ts` has every way a session can change, each taking who did it; the rules still come from `engine.ts`. The table `bookings` has an exclusion constraint, so the database itself refuses overlaps, moves and deletes. Real booking is on only when a database is connected AND Dre has saved his hours; otherwise the calendar is practice and says so. `/coach/sessions` is Dre's day and week. Only signed-in clients can book, private links included. `bookFor` is Dre booking someone in himself (live since 2026-12-24): his own hours, notice and pause do not stop him, overlaps and a balance below zero always do, and credits can be switched off for that one. The box is `components/coach/BookFor.tsx`. Weekly repeats (live since 2026-12-24): `bookFor` takes `also`, the rest of the dates; a run books together or not at all, takes all its credits up front (owner agreed), and shares `run_id`. `planRun` shows what is in the way first, `cancelRest` ends a run from one session on. The site sends no messages: Dre gets ready-written texts to send himself.
- Deleting a client (live since 2026-12-24): `removeClient` in `lib/clients/remove.ts`, at the bottom of an open locker on `/coach/clients`. It really erases everything about them in one step, frees their times, and needs their name typed (checked on the server too). Histories and bookings still refuse every other delete: migration 7 opens them only for the client named in `site.removing`, only inside that step. `client_removals` keeps one nameless line each. Pausing keeps everything. Never delete live clients yourself; the owner or Dre does it.
- Database changes: add a numbered migration to `lib/db/migrate.ts`, never edit an old one. Preview builds have no database on purpose. To test by hand, run a local Postgres and set `DATABASE_URL` to it.
