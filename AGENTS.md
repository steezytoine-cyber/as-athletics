# A.S. Athletics flagship site

**Start with `docs/STATUS.md`**: what is live, what is next, what is waiting on someone. Then open only what the job needs:
- `docs/MAP.md`: where every part lives and the rules built into it. Read the lines for the part you are changing.
- `docs/ALERTS-PLAN.md`: the next phase. `docs/ACCOUNTS-PLAN.md`: accounts, credits and bookings, done.
- `docs/DRE-CURRENT-SITE.md`: his old site, his prices, the domain.
- `docs/MASTER-PROMPT.md` (long) and `docs/BUILD-PLAN.md`: the original brief. Search them, don't read them whole.
The reference sheets are on the owner's computer, not in this repo.

## Overrides to the master prompt (these win)
- Accent is the logo gold `#F4CF4B`, everywhere the prompt says lime (`#A3E635`). Crimson `#EF4444` stays secondary.
- Tagline: Always Striving. Quote, word for word: "We'll never know our full potential unless we push ourselves to find it"
- Logo: `public/as-logo.svg` is the approved logo file (owner's decision, 2026-12-23). Use it for everything.
- GrokBot is Dre's own existing account. Build a swappable adapter; what his account supports is unknown.
- Dre's answers, 2026-12-24: 30 min is 1 credit and 60 min is 2. Cancelling needs 24 hours. His hours are not known yet; he will set them himself at `/coach`. Central time is confirmed (owner, 2026-12-24). **Canvas Training must not be named, linked or integrated anywhere on this site**, so Part III and Phase 4 of the master prompt are off. His other clients book through a neutral private link that shows hours only they can see. The public calendar must never reveal that private hours exist.
- Real prices, confirmed 2026-12-25: 4 sessions $240, 8 for $400, 12 for $540, each session 60 minutes (2 credits). Online: workout program $55, personalized $150, monthly $50.
- **PT Distinction is not used any more** (owner, 2026-12-25). We build our own client training system later. Look at theirs only to learn what such a system needs to do; never copy their design, wording or code, and don't link to it.
- The site will live on a domain Dre pays for (owner, 2026-12-25). Sign-ins and phone alerts belong to one exact address, so connect it before real clients join: `docs/ALERTS-PLAN.md`. Never write a web address into the code.
- Haptics on taps and booking (visual pulse on iPhone). Gym sounds off until unmuted, small corner button.
- Gritty, vintage, cinematic. The owner rejected the first version (`previous-version/`) as too basic. The hero equipment must be the baked Blender models in `public/models`.

## Working rules
- Quality comes first. Recommend what is best for the product, never a cheaper shortcut (owner's rule, 2026-12-24).
- Build in phases. Stop at each review checkpoint.
- **Keep the chat light, and stay in it** (owner, 2026-12-25). Don't suggest a new chat after every step. Suggest one only between finished steps, when the chat has been compressed several times or details are slipping; say why, and give the opening line from `STATUS.md`.
- What keeps it light: search first and read only the lines needed; print short results, never whole files, long logs or raw page data; look at one joined picture, not many; don't reopen what is already known.
- **Nothing lives only in the chat.** Write a decision down the moment it is made. After each finished step update `docs/STATUS.md` (and `docs/MAP.md` if a part changed), commit and push. After a compression, read `STATUS.md` before going on.
- Keep this file short: rules only. Details go in `MAP.md`, progress in `STATUS.md`.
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
