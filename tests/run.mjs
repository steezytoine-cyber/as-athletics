// npm test: bundles the TypeScript and runs it, with a real Postgres in memory
import { build } from "esbuild"; import { spawnSync } from "node:child_process"; import { mkdirSync } from "node:fs";
mkdirSync(".test", { recursive: true });
await build({ entryPoints: ["tests/booking.test.ts"], outfile: ".test/booking.mjs", bundle: true, platform: "node", format: "esm", packages: "external", tsconfig: "tsconfig.json", logLevel: "error" });
process.exit(spawnSync(process.execPath, ["--test", ".test/booking.mjs"], { stdio: "inherit" }).status ?? 1);
