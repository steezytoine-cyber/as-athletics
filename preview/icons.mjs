// Home Screen icons from the approved logo: node preview/icons.mjs
import sharp from "sharp"; import { readFileSync } from "node:fs";
const d = readFileSync("public/as-logo.svg", "utf8").match(/ d="([^"]+)"/)[1], box = (w, gold, bg) => { const s = 740 / w; return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="${590 - s / 2} ${252 - s / 2} ${s} ${s}">${bg ? `<defs><radialGradient id="g" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#2a261d"/><stop offset="1" stop-color="#09090b"/></radialGradient></defs><rect x="0" y="-400" width="1400" height="1400" fill="url(#g)"/>` : ""}<path fill="none" stroke="${gold}" stroke-width="${bg ? 20 : 34}" d="${d}"/></svg>`); };
for (const n of [180, 192, 512]) await sharp(box(.72, "#F4CF4B", true)).resize(n, n).png({ compressionLevel: 9 }).toFile(`public/icons/${n}.png`);
await sharp(box(.92, "#fff", false)).resize(96, 96).png().toFile("public/icons/badge.png");
