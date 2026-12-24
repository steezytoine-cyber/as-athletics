// One-page private preview for review: same components as the Next.js site
import { build } from "esbuild"; import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
rmSync("preview/dist", { recursive: true, force: true }); mkdirSync("preview/dist", { recursive: true });
await build({ entryPoints: ["preview/main.tsx"], bundle: true, minify: true, format: "iife", target: "es2022", outfile: "preview/dist/app.js", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, alias: { "next/dynamic": "./preview/dynamic.tsx" }, loader: { ".css": "css" }, legalComments: "none" });
const names = ["dumbbell", "plate", "kettlebell", "barbell"];
writeFileSync("preview/dist/geo.js", `window.__AS_BASE="";window.__AS_GEO=${JSON.stringify(Object.fromEntries(names.map((n) => [n, readFileSync(`public/models/${n}.glb`).toString("base64")])))};window.__AS_BIN="${readFileSync("public/models/athlete.bin").toString("base64")}";window.__AS_TEX=${JSON.stringify(Object.fromEntries(readdirSync("public/models").filter((f) => f.endsWith(".webp")).map((f) => [f.slice(0, -5), readFileSync(`public/models/${f}`).toString("base64")])))};`);
cpSync("public/stills", "preview/dist/stills", { recursive: true });
writeFileSync("preview/dist/index.html", `<title>A.S. Athletics</title>
<meta name="claude:search" content="Private preview of the A.S. Athletics personal training site. An immersive black and gold 3D scroll through a dark gym: a dumbbell, a bumper plate, a kettlebell and a loading barbell, then programs, method, results, progress chart and booking preview. Gym sounds are optional.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@1,800&family=Barlow:wght@400;500&display=swap">
<link rel="stylesheet" href="app.css">
<div id="root"></div>
<script src="geo.js"></script>
<script src="app.js"></script>
`);
