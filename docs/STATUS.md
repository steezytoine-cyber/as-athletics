# Where we are

Updated 2026-12-25. Read this first. Keep it to one page: replace old lines, don't pile up new ones.

## If a new chat is ever needed, open it with
> Continue the A.S. Athletics site. Read docs/STATUS.md, tell me in plain words where we are, then do the next step.

## Live at https://as-athletics.vercel.app
3D homepage and statue. Client accounts, credits, real bookings, Dre booking people in, weekly repeats, client home, deleting a client. All tested by the owner. Dre's real packages and online prices on the homepage, and one-tap packages when he adds credits (2026-12-25).

## In progress on the working branch, not live
- Alerts step 1: engine, timer, Dre's controls on `/coach`, Home Screen icon. Unit tests pass. Still to do: check in a browser at phone and desktop size, `MAP.md`, owner's review, then a real test on a phone.

## Next
1. **Alerts, step 1: Dre's phone.** Plan in `ALERTS-PLAN.md`. Use the suggested settings; nothing here waits on Dre.
2. Alerts step 2 (reminders), step 3 (texts and email).
3. Launch list, below.
4. After launch: GrokBot, paying for credits through Dre's own Square, then our own client training system (workouts and progress).

## How we decide without Dre (owner, 2026-12-25)
Dre is busy, so his open questions don't hold up building. Use the suggested default, make it something he can change himself at `/coach`, and list it below. The aim is to finish and hand over. After that he updates it himself from the repo.

## To tie up with Dre, before or after launch
4. Any other calendar in use? 5. OK with `as-athletics.com`? 6. What should his phone tell him? 7. Quiet hours 9 PM to 8 AM? 8. Texts to clients? 9. EIN, yes or no? 10. Days, hours, place, notice.
Also: what comes with a package, how online programs are delivered, whether the $50 monthly one repeats, his portrait, story and photos.

## Launch list
- Dre buys the domain in his own account. Connect it before any real client joins.
- Owner or Dre deletes the test clients at `/coach/clients`.
- Dre sets hours, place and notice, and switches bookings on.
- Move Vercel to a paid plan (the free one is for non-commercial use). Decide whose account it is.
- Replace example programs, demo numbers and the "Preview build" line. Let search engines in.
- Point his Square homepage and Instagram at the new site.

## Where files live
- GitHub `steezytoine-cyber/as-athletics` is the master copy. Everything finished is pushed there.
- The owner's computer: Desktop folder `steezocodez - A.S. Athletics`. `Site` in it is a copy of this repo (update with `git pull`), next to `Pictures`, `For Dre`, `References` and `Old chats`. A cloud chat reaches it only after the owner shares it in the Claude desktop app (Settings, Claude Code, Remote Control). Look before moving or renaming anything of theirs.
