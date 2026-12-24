import { Pool } from "pg";
import { SAMPLE, Settings } from "./settings";
// Where Dre's settings are kept. With no database connected the site stays in practice mode and says so.
export type Query = (sql: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
const url = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
export const hasDatabase = () => !!url();
let pool: Pool | null = null;
export const db: Query = (sql, values) => { pool ??= new Pool({ connectionString: url(), max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000 }); return pool.query(sql, values as never[]); };
const ready = new WeakMap<Query, Promise<unknown>>();
export function prepare(q: Query) {
  let p = ready.get(q); if (p) return p;
  p = (async () => {
    await q("create table if not exists coach_settings (id int primary key check (id = 1), version int not null, data jsonb not null, updated_at timestamptz not null default now())");
    await q("create table if not exists coach_settings_history (version int primary key, data jsonb not null, saved_at timestamptz not null default now())");
    await q("create table if not exists coach_attempts (who text not null, at timestamptz not null default now())");
  })(); ready.set(q, p); p.catch(() => ready.delete(q)); return p;
}
export async function readSettings(q: Query): Promise<{ version: number; settings: Settings }> {
  await prepare(q); const [r] = (await q("select version, data from coach_settings where id = 1")).rows;
  return r ? { version: Number(r.version), settings: Settings.parse(r.data) } : { version: 0, settings: SAMPLE };
}
/** Saves only if nobody saved in between. Every version is kept, so a mistake can be brought back. */
export async function writeSettings(q: Query, version: number, s: Settings): Promise<number | null> {
  await prepare(q); const data = JSON.stringify({ ...s, sample: false });
  const { rows } = await q(`with saved as (insert into coach_settings (id, version, data) select 1, 1, $2::jsonb where $1::int = 0 on conflict (id) do nothing returning version, data),
    changed as (update coach_settings set version = version + 1, data = $2::jsonb, updated_at = now() where id = 1 and version = $1::int and $1::int > 0 returning version, data),
    done as (select * from saved union all select * from changed), kept as (insert into coach_settings_history (version, data) select version, data from done)
    select version from done`, [version, data]);
  return rows[0] ? Number(rows[0].version) : null;
}
/** Counts wrong passcodes: 8 per connection and 60 overall every 15 minutes. */
export async function tooManyTries(q: Query, who: string) { await prepare(q); await q("delete from coach_attempts where at < now() - interval '15 minutes'"); const [r] = (await q("select count(*) filter (where who = $1) as mine, count(*) as everyone from coach_attempts", [who])).rows; return Number(r.mine) >= 8 || Number(r.everyone) >= 60; }
export const wrongTry = (q: Query, who: string) => q("insert into coach_attempts (who) values ($1)", [who]);
