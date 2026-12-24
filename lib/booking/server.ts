import { SAMPLE } from "./settings";
import { db, hasDatabase, readSettings } from "./store";
export const LINK = "x-private-link";
export async function current() { if (!hasDatabase()) return { shared: false, settings: SAMPLE }; return { shared: true, settings: (await readSettings(db)).settings }; }
