import { Pool } from "pg";
import { migrate } from "@/lib/db/migrate";
import { SAMPLE, Settings } from "./settings";
// Where Dre's settings are kept. With no database connected the site stays in practice mode and says so.
export type Query = (sql: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
/** Runs several steps as one: all of them happen, or none. */
export type Tx = <T>(work: (q: Query) => Promise<T>) => Promise<T>;
export type Db = Query & { tx: Tx };
// Test builds must never reach the live database, even though Vercel hands them its address.
const url = () => process.env.VERCEL_ENV === "preview" ? process.env.PREVIEW_DATABASE_URL || "" : process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
export const hasDatabase = () => !!url();
let pool: Pool | null = null;
const live = () => pool ??= new Pool({ connectionString: url(), max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000 });
const tx: Tx = async (work) => {
  const c = await live().connect(); let bad: Error | undefined;
  try { await c.query("begin"); const r = await work((sql, values) => c.query(sql, values as never[])); await c.query("commit"); return r; }
  catch (e) { await c.query("rollback").catch((x: Error) => { bad = x; }); throw e; } finally { c.release(bad); }
};
export const db: Db = Object.assign(((sql, values) => live().query(sql, values as never[])) as Query, { tx });
const ready = new WeakMap<Query, Promise<unknown>>();
export function prepare(q: Db) { let p = ready.get(q); if (!p) { p = migrate(q, q.tx); ready.set(q, p); p.catch(() => ready.delete(q)); } return p; }
export async function readSettings(q: Db): Promise<{ version: number; settings: Settings }> {
  await prepare(q); return settingsIn(q);
}
/** The same, from inside a step that is already running. `hold` keeps Dre's rules still until that step is finished. */
export async function settingsIn(t: Query, hold = false): Promise<{ version: number; settings: Settings }> {
  const [r] = (await t(`select version, data from coach_settings where id = 1${hold ? " for share" : ""}`)).rows;
  return r ? { version: Number(r.version), settings: Settings.parse(r.data) } : { version: 0, settings: SAMPLE };
}
/** Saves only if nobody saved in between. Every version is kept, so a mistake can be brought back. */
export async function writeSettings(q: Db, version: number, s: Settings): Promise<number | null> {
  await prepare(q); const data = JSON.stringify({ ...s, sample: false });
  const { rows } = await q(`with saved as (insert into coach_settings (id, version, data) select 1, 1, $2::jsonb where $1::int = 0 on conflict (id) do nothing returning version, data),
    changed as (update coach_settings set version = version + 1, data = $2::jsonb, updated_at = now() where id = 1 and version = $1::int and $1::int > 0 returning version, data),
    done as (select * from saved union all select * from changed), kept as (insert into coach_settings_history (version, data) select version, data from done)
    select version from done`, [version, data]);
  return rows[0] ? Number(rows[0].version) : null;
}
/** Counts wrong passcodes: 8 per connection and 60 overall every 15 minutes. */
export async function tooManyTries(q: Db, who: string) { await prepare(q); await q("delete from coach_attempts where at < now() - interval '15 minutes'"); const [r] = (await q("select count(*) filter (where who = $1) as mine, count(*) as everyone from coach_attempts", [who])).rows; return Number(r.mine) >= 8 || Number(r.everyone) >= 60; }
export const wrongTry = (q: Query, who: string) => q("insert into coach_attempts (who) values ($1)", [who]);
