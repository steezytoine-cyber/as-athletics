// Numbered changes to the database. Each runs once, in order, all or nothing. Only ever add to the end of this list: never edit or remove one that has shipped.
import type { Query, Tx } from "@/lib/booking/store";
export const MIGRATIONS: { id: number; name: string; sql: string[] }[] = [
  { id: 1, name: "coach settings", sql: [ // already on the live site before migrations existed, so these do nothing there
    "create table if not exists coach_settings (id int primary key check (id = 1), version int not null, data jsonb not null, updated_at timestamptz not null default now())",
    "create table if not exists coach_settings_history (version int primary key, data jsonb not null, saved_at timestamptz not null default now())",
    "create table if not exists coach_attempts (who text not null, at timestamptz not null default now())",
  ] },
  { id: 2, name: "client accounts", sql: [
    "create table clients (id uuid primary key, name text not null check (length(name) between 1 and 60), contact text not null check (length(contact) between 1 and 120), status text not null default 'active' check (status in ('active', 'paused')), created_at timestamptz not null default now())",
    // Only the fingerprint (hash) of a link or sign-in is kept, so a copy of this table opens nothing.
    "create table invites (id bigint generated always as identity primary key, client_id uuid not null references clients, token_hash text not null unique, created_at timestamptz not null default now(), expires_at timestamptz not null, used_at timestamptz, cancelled_at timestamptz)",
    "create unique index one_live_invite on invites (client_id) where used_at is null and cancelled_at is null",
    "create table passkeys (id text primary key, client_id uuid not null references clients, public_key text not null, counter bigint not null default 0, transports text[] not null default '{}', created_at timestamptz not null default now(), last_used_at timestamptz)",
    "create index passkeys_client on passkeys (client_id)",
    "create table client_sessions (token_hash text primary key, client_id uuid not null references clients, created_at timestamptz not null default now(), expires_at timestamptz not null)",
    "create index client_sessions_client on client_sessions (client_id)",
    "create table challenges (id_hash text primary key, challenge text not null, purpose text not null check (purpose in ('join', 'signin')), client_id uuid references clients, expires_at timestamptz not null)",
    "create table training_requests (id uuid primary key, name text not null, contact text not null, note text not null default '', created_at timestamptz not null default now(), client_id uuid references clients, closed_at timestamptz)",
    "create table attempts (kind text not null, who text not null, at timestamptz not null default now())",
    "create index attempts_kind on attempts (kind, at)",
    // Who did what, and when. Only ever added to: the database itself refuses edits and deletes.
    "create table client_history (id bigint generated always as identity primary key, client_id uuid not null references clients, actor text not null check (actor in ('coach', 'client', 'assistant')), what text not null, detail jsonb not null default '{}', at timestamptz not null default now())",
    "create index client_history_client on client_history (client_id, at)",
    "create function only_grows() returns trigger language plpgsql as $$ begin raise exception 'this history only grows'; end $$",
    "create trigger client_history_only_grows before update or delete on client_history for each row execute function only_grows()",
  ] },
  { id: 3, name: "credits", sql: [
    // One line per change. The balance is always the sum, so there is no number anyone could edit.
    "create table credit_entries (id bigint generated always as identity primary key, client_id uuid not null references clients, kind text not null check (kind in ('added', 'corrected')), amount int not null check (amount between -100 and 100 and amount <> 0), balance_after int not null check (balance_after >= 0), reason text not null check (length(reason) between 1 and 120), actor text not null check (actor in ('coach', 'client', 'assistant')), key uuid not null unique, at timestamptz not null default now(), check (kind <> 'added' or amount > 0))",
    "create index credit_entries_client on credit_entries (client_id, id)",
    // The database works out the new balance itself, one change per client at a time. Below zero is refused right here.
    "create function credit_balance() returns trigger language plpgsql as $$ begin perform 1 from clients where id = new.client_id for update; select coalesce(sum(amount), 0) + new.amount into new.balance_after from credit_entries where client_id = new.client_id; return new; end $$",
    "create trigger credit_entries_balance before insert on credit_entries for each row execute function credit_balance()",
    "create trigger credit_entries_only_grows before update or delete on credit_entries for each row execute function only_grows()",
  ] },
];
export async function migrate(q: Query, tx: Tx) {
  const top = MIGRATIONS.at(-1)!.id;
  const seen = (await q("select to_regclass('schema_migrations') is not null as yes")).rows[0].yes;
  if (seen && Number((await q("select coalesce(max(id), 0) as n from schema_migrations")).rows[0].n) >= top) return; // the usual case: nothing to do, no lock taken
  await tx(async (t) => {
    await t("select pg_advisory_xact_lock(72175001)"); // two visitors at once: the second waits, then finds it done
    await t("create table if not exists schema_migrations (id int primary key, name text not null, ran_at timestamptz not null default now())");
    const done = new Set((await t("select id from schema_migrations")).rows.map((r) => Number(r.id)));
    for (const m of MIGRATIONS) { if (done.has(m.id)) continue; for (const s of m.sql) await t(s); await t("insert into schema_migrations (id, name) values ($1, $2)", [m.id, m.name]); }
  });
}
