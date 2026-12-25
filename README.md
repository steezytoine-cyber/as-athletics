# A.S. Athletics

The website for A.S. Athletics personal training. **Always Striving.**

Work in progress, for testing and feedback. Text marked as sample or coming soon is a placeholder, and the statue is artwork, not a client result.

## Run it

You need Node 22 or newer.

```
npm install
npm run dev
```

Then open http://localhost:3000.

## Dre's hours

Go to `/coach` on the site. Hours, private links, time off, training spot, cancellation and notice all change there, any time, with no code.

Two things in Vercel make those changes show for everyone. Both are set up. Without them, changes stay on the device that made them:

1. A Postgres database connected to the project. It adds `DATABASE_URL` by itself.
2. An environment variable called `COACH_PASSCODE`, 12 characters or longer. That is what Dre signs in with. Changing it signs everyone out.

## Change things

- Wording, programs and sample numbers: `components/site/content.ts`
- Page sections: `components/site/Site.tsx`
- The 3D gym: `components/site/World.tsx`
- Logo: `public/as-logo.svg`

Every push to `main` updates the live site.

Building on this, or using an AI helper? Start with `docs/STATUS.md`. The rules are in `AGENTS.md`.

## Credits

The statue starts from the MakeHuman base body (CC0). The gym equipment was made for this site in Blender.
