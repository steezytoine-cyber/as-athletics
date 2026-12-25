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
  { id: 4, name: "bookings", sql: [
    // asked: waiting on Dre. booked: on. late: cancelled inside the notice window. noshow: they never came.
    "create table bookings (id uuid primary key, ref text not null unique, client_id uuid not null references clients, program text not null check (length(program) between 1 and 40), starts_at timestamptz not null, ends_at timestamptz not null check (ends_at > starts_at), credits int not null check (credits between 0 and 100), cancel_hours int not null check (cancel_hours >= 0), late_uses boolean not null, link text, status text not null check (status in ('asked', 'booked', 'declined', 'cancelled', 'late', 'noshow')), booked_by text not null check (booked_by in ('coach', 'client', 'assistant')), created_at timestamptz not null default now(), changed_at timestamptz not null default now())",
    // The promise that two people never get the same time, kept by the database itself. Partial overlaps count.
    "alter table bookings add constraint one_at_a_time exclude using gist (tstzrange(starts_at, ends_at) with &&) where (status in ('asked', 'booked', 'noshow'))",
    "create index bookings_client on bookings (client_id, starts_at)",
    "create index bookings_when on bookings (starts_at)",
    // Once made, a booking can change state, never move, change hands or vanish.
    "create function bookings_stay_put() returns trigger language plpgsql as $$ begin if tg_op = 'DELETE' or (new.id, new.ref, new.client_id, new.program, new.starts_at, new.ends_at, new.credits, new.cancel_hours, new.late_uses) is distinct from (old.id, old.ref, old.client_id, old.program, old.starts_at, old.ends_at, old.credits, old.cancel_hours, old.late_uses) then raise exception 'a booking never moves'; end if; new.changed_at := now(); return new; end $$",
    "create trigger bookings_stay_put before update or delete on bookings for each row execute function bookings_stay_put()",
    // Credits now move with bookings. Each booking can take its credits once and give them back once.
    "alter table credit_entries add column booking_id uuid references bookings",
    "alter table credit_entries drop constraint credit_entries_kind_check, add constraint credit_entries_kind_check check (kind in ('added', 'corrected', 'booked', 'returned'))",
    "alter table credit_entries add constraint credit_entries_booking_check check ((kind in ('booked', 'returned')) = (booking_id is not null) and (kind <> 'booked' or amount < 0) and (kind <> 'returned' or amount > 0))",
    "create unique index credit_entries_once on credit_entries (booking_id, kind) where booking_id is not null",
    // 'site' is the site keeping time by itself, such as a request nobody answered before it was due to start.
    "alter table credit_entries drop constraint credit_entries_actor_check, add constraint credit_entries_actor_check check (actor in ('coach', 'client', 'assistant', 'site'))",
    "alter table client_history drop constraint client_history_actor_check, add constraint client_history_actor_check check (actor in ('coach', 'client', 'assistant', 'site'))",
  ] },
  { id: 5, name: "dre books", sql: [
    // Dre picked a time outside his posted hours on purpose, so nobody needs to warn him about it later.
    "alter table bookings add column outside_ok boolean not null default false",
  ] },
  { id: 6, name: "weekly repeats", sql: [
    // Sessions booked together as one weekly run share this. Each is still its own booking, with its own credits.
    "alter table bookings add column run_id uuid",
    "create index bookings_run on bookings (run_id, starts_at) where run_id is not null",
  ] },
  { id: 7, name: "delete a client", sql: [
    // Histories still only grow. The one way out is deleting a whole client: that step names them first, and the opening closes when it ends.
    "create or replace function only_grows() returns trigger language plpgsql as $$ begin if tg_op = 'DELETE' and current_setting('site.removing', true) = old.client_id::text then return old; end if; raise exception 'this history only grows'; end $$",
    "create or replace function bookings_stay_put() returns trigger language plpgsql as $$ begin if tg_op = 'DELETE' then if current_setting('site.removing', true) = old.client_id::text then return old; end if; raise exception 'a booking never moves'; end if; if (new.id, new.ref, new.client_id, new.program, new.starts_at, new.ends_at, new.credits, new.cancel_hours, new.late_uses) is distinct from (old.id, old.ref, old.client_id, old.program, old.starts_at, old.ends_at, old.credits, old.cancel_hours, old.late_uses) then raise exception 'a booking never moves'; end if; new.changed_at := now(); return new; end $$",
    // What stays behind: that somebody was deleted, by whom and how much went. Never who they were.
    "create table client_removals (id bigint generated always as identity primary key, actor text not null check (actor in ('coach', 'assistant')), sessions int not null, ahead int not null, credits int not null, at timestamptz not null default now())",
  ] },
  { id: 8, name: "alerts", sql: [
    // What happened and who should hear, never the words or a name: those are written at the moment of sending, from what is true then. The unique key makes a second copy impossible.
    "create table alerts (id bigint generated always as identity primary key, key text not null unique, who text not null check (who in ('coach', 'client')), kind text not null, client_id uuid references clients, booking_id uuid references bookings, request_id uuid references training_requests, day date, due timestamptz not null, state text not null default 'waiting' check (state in ('waiting', 'sending', 'sent', 'failed', 'dropped')), tries int not null default 0, made_at timestamptz not null default now(), changed_at timestamptz not null default now(), check (who = 'coach' or client_id is not null))",
    "create index alerts_due on alerts (due) where state in ('waiting', 'sending')",
    "create index alerts_booking on alerts (booking_id) where booking_id is not null",
    // One row per phone or computer that said yes. `seal` ties Dre's devices to his passcode: change it and they all go quiet.
    "create table alert_devices (id uuid primary key default gen_random_uuid(), who text not null check (who in ('coach', 'client')), client_id uuid references clients, endpoint text not null unique, p256dh text not null, auth text not null, name text not null, origin text not null, seal text, made_at timestamptz not null default now(), last_ok timestamptz, check ((who = 'client') = (client_id is not null)))",
    // The site's own signing keys for phone notifications, made once by the site itself. Phones stay signed up only as long as these stay the same.
    "create table alert_keys (id int primary key check (id = 1), public text not null, private text not null, made_at timestamptz not null default now())",
  ] },
  { id: 9, name: "client alerts", sql: [
    "alter table alerts add column amount int", // how many credits, or how many sessions, an alert is about
    // One phone can be both Dre's and a client's, each with its own row. `zone` is where that phone is.
    "alter table alert_devices drop constraint alert_devices_endpoint_key",
    "alter table alert_devices add constraint alert_devices_endpoint_who unique (endpoint, who)",
    "alter table alert_devices add column zone text",
    "create index alert_devices_client on alert_devices (client_id) where client_id is not null",
    // What a client wants to hear about. No row means everything.
    "create table alert_choices (client_id uuid primary key references clients, changes boolean not null, reminders boolean not null, credits boolean not null)",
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
