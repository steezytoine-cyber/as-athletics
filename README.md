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

## Change things

- Wording, programs and sample numbers: `components/site/content.ts`
- Page sections: `components/site/Site.tsx`
- The 3D gym: `components/site/World.tsx`
- Logo: `public/as-logo.svg`

Every push to `main` updates the live site.

`CLAUDE.md` and `docs/` hold the full brief for anyone (or any AI helper) building on this.

## Credits

The statue starts from the MakeHuman base body (CC0). The gym equipment was made for this site in Blender.
