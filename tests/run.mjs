// npm test: bundles the TypeScript and runs it, with a real Postgres in memory. Files run side by side.
import { build } from "esbuild"; import { spawnSync } from "node:child_process"; import { mkdirSync, readdirSync } from "node:fs";
mkdirSync(".test", { recursive: true }); const names = readdirSync("tests").filter((f) => f.endsWith(".test.ts"));
await build({ entryPoints: names.map((f) => `tests/${f}`), outdir: ".test", outExtension: { ".js": ".mjs" }, bundle: true, platform: "node", format: "esm", packages: "external", tsconfig: "tsconfig.json", logLevel: "error" });
process.exit(spawnSync(process.execPath, ["--test", ...names.map((f) => `.test/${f.replace(/\.ts$/, ".mjs")}`)], { stdio: "inherit" }).status ?? 1);
