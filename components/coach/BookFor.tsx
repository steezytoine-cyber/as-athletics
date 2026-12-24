"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Plates, { credits } from "@/components/client/Plates";
import { PROGRAMS } from "@/components/site/content";
import { clack, clink, tap, thud } from "@/components/site/sound";
import { BOOKING, creditsFor } from "@/lib/booking/config";
import { DRE_AHEAD } from "@/lib/booking/engine";
import type { CoachSession, PlanWeek, Week } from "@/lib/booking/sessions";
import { addDays, clock, longDate, nowIn } from "@/lib/booking/time";
import { ask, first } from "@/lib/clients/browser";
import type { Client } from "@/lib/clients/clients";
import Flip from "./Flip";
export type Start = { date: string; start?: number; minutes?: number; client?: string };
const short = (d: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(`${d}T00:00:00Z`)), dayName = (d: string) => longDate(d).split(",")[0];
/** Dre puts a client in himself: who, how long, when. His open times are plates to tap, any other time is one list away. */
export default function BookFor({ from, today, timeZone, onDone, onClose, onOut }: { from: Start; today: string; timeZone: string; onDone: (s: CoachSession, balance: number, dates: string[]) => void; onClose: () => void; onOut: () => void }) {
  const [list, setList] = useState<Client[] | null>(null), [who, setWho] = useState(from.client ?? ""), [program, setProgram] = useState<string>(PROGRAMS[0].pic), [minutes, setMinutes] = useState(from.minutes ?? 60), [date, setDate] = useState(from.date), [start, setStart] = useState<number | null>(from.start ?? null), [uses, setUses] = useState(true);
  const [w, setW] = useState<Week | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(""), key = useRef(crypto.randomUUID()), box = useRef<HTMLDialogElement>(null), latest = useRef("");
  const [repeat, setRepeat] = useState(false), [weeks, setWeeks] = useState(8), [plan, setPlan] = useState<{ of: string; weeks: PlanWeek[] } | null>(null), [flipped, setFlipped] = useState<string[]>([]), asked = useRef("");
  const people = useCallback(async () => { const r = await ask<{ clients: Client[] }>("/api/coach/clients"); if (r.ok) setList(r.clients.filter((c) => c.status === "active")); else if (r.status === 401) onOut(); else setErr(r.message); }, [onOut]);
  const look = useCallback(async (d: string) => { latest.current = d; const r = await ask<Week>(`/api/coach/sessions?from=${d}`); if (latest.current !== d) return; if (r.ok) setW(r); else if (r.status === 401) onOut(); else setErr(r.message); }, [onOut]);
  useEffect(() => { box.current?.showModal(); void people(); }, [people]);
  useEffect(() => { if (/^\d{4}-\d\d-\d\d$/.test(date) && date >= today) void look(date); }, [date, today, look]);
  // a change is a new try; the same try sent again keeps its key and can't book twice
  const change = (f: () => void) => { f(); key.current = crypto.randomUUID(); setErr(""); };
  const { open, other } = useMemo(() => {
    const day = w?.days[0].date === date ? w : null; if (!day) return { open: [] as number[], other: [] as number[] };
    const hours = new Set(day.days[0].hours), busyAt = day.sessions.filter((s) => s.date === date && (s.state === "booked" || s.state === "asked" || s.state === "noshow")), now = nowIn(timeZone), ok: number[] = [], rest: number[] = [];
    for (let t = 0; t + minutes <= 1440; t += BOOKING.step) { if ((date === now.date && t <= now.min) || busyAt.some((s) => t < s.start + s.minutes && t + minutes > s.start)) continue; let inside = true; for (let m = t; m < t + minutes; m += BOOKING.step) if (!hours.has(m)) inside = false; (inside ? ok : rest).push(t); }
    return { open: ok, other: rest };
  }, [w, date, minutes, timeZone]);
  const ready = w?.days[0].date === date, at = start !== null && ready && (open.includes(start) || other.includes(start)) ? start : null, outside = at !== null && other.includes(at), c = list?.find((x) => x.id === who);
  // the weekly plan is fetched once for a day, time and length; changing the number of weeks just shows more or less of it
  const of = repeat && at !== null ? `date=${date}&start=${at}&minutes=${minutes}` : "", map = useCallback(async (x: string) => { asked.current = x; const r = await ask<{ weeks: PlanWeek[] }>(`/api/coach/sessions/repeat?${x}`); if (asked.current !== x) return; if (r.ok) setPlan({ of: x, weeks: r.weeks }); else if (r.status === 401) onOut(); else setErr(r.message); }, [onOut]);
  useEffect(() => { if (of) { setFlipped([]); void map(of); } }, [of, map]);
  const run = of && plan?.of === of ? plan.weeks : null, seen = run?.slice(0, weeks) ?? [], can = (x: PlanWeek) => x.why === "" || x.why === "off", chosen = (x: PlanWeek) => can(x) && (x.why === "") !== flipped.includes(x.date), dates = repeat ? seen.filter(chosen).map((x) => x.date) : at !== null ? [date] : [], left = seen.filter((x) => x.why), many = dates.length > 1;
  const each = creditsFor(minutes) ?? 0, need = each * Math.max(1, dates.length), lacks = !!c && uses && c.credits < need, covers = c ? Math.floor(c.credits / each) : 0;
  const count = (n: number) => { change(() => setWeeks(Math.max(2, Math.min(run?.length ?? 26, n)))); clink(.6); tap(); };
  const trim = () => { change(() => { const last = dates[covers - 1]; setWeeks(Math.max(2, seen.findIndex((x) => x.date === last) + 1)); if (covers === 1) setFlipped((f) => [...f.filter((d) => d <= last), ...seen.filter((x) => x.date > last && x.why === "").map((x) => x.date)]); }); clack(); tap(); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!c || at === null || !dates.length || lacks || busy) return; setBusy(true); setErr(""); tap(16);
    const r = await ask<{ session: CoachSession; dates: string[]; balance: number }>("/api/coach/sessions", "POST", { client: c.id, program, date: dates[0], also: dates.slice(1), start: at, minutes, key: key.current, credits: uses }); setBusy(false);
    if (r.ok) { thud(); clack(); tap([30, 40, 60]); return onDone(r.session, r.balance, r.dates); }
    if (r.status === 401) return onOut(); if (!r.status || r.status >= 500) return setErr("No answer, so it may or may not have gone through. Tap it again: it can’t book twice.");
    key.current = crypto.randomUUID(); setErr(r.message); void look(date); void people(); if (of) void map(of);
  };
  return <dialog ref={box} className="bookfor" aria-labelledby="bf" onClose={onClose}><form className="card slate" onSubmit={(e) => void save(e)}><h2 id="bf">Book someone in</h2>
    {list && !list.length ? <><p>You have no clients to book yet. Add one first and send them their link.</p><div className="acts2"><a className="cta" href="/coach/clients">Go to Clients</a><button type="button" className="ghost" onClick={() => box.current?.close()}>Close</button></div></> : <>
      <label htmlFor="bf-who">Who<select id="bf-who" required value={who} disabled={!list} onChange={(e) => { change(() => { setWho(e.target.value); setUses(true); }); clink(.6); tap(); }}><option value="" disabled>{list ? "Pick a client" : "Loading your clients"}</option>{list?.map((x) => <option key={x.id} value={x.id}>{x.name} ({credits(x.credits)})</option>)}</select></label>
      <label htmlFor="bf-what">Training<select id="bf-what" value={program} onChange={(e) => change(() => setProgram(e.target.value))}>{PROGRAMS.map((p) => <option key={p.pic} value={p.pic}>{p.name}</option>)}</select></label>
      <div className="lens" role="group" aria-label="How long">{BOOKING.sessions.map((s) => <button key={s.minutes} type="button" id={`bf-${s.minutes}`} aria-pressed={minutes === s.minutes} onClick={() => { change(() => setMinutes(s.minutes)); clack(); tap(); }}><b>{s.minutes} min</b><span>{credits(s.credits)}</span></button>)}</div>
      <div className="whenbox"><label htmlFor="bf-day">Day<input id="bf-day" type="date" required value={date} min={today} max={addDays(today, DRE_AHEAD)} onChange={(e) => change(() => { setDate(e.target.value); setStart(null); })} /></label>
      <div className="times"><p className="when" id="bf-when">{!date ? "Pick a day first." : !ready ? "Checking that day." : open.length ? `Your open times, ${longDate(date)}` : `No open times left in your hours on ${longDate(date)}.`}</p>
        {ready && open.length > 0 && <div className="picks" role="group" aria-labelledby="bf-when">{open.map((t) => <button key={t} type="button" id={`bf-t-${t}`} aria-pressed={at === t} onClick={() => { change(() => setStart(t)); clink(.7); tap(); }}>{clock(t)}</button>)}</div>}
        {ready && other.length > 0 && <label htmlFor="bf-other" className="else">{open.length ? "Or any other time" : "Pick any time"}<select id="bf-other" value={outside ? at! : ""} onChange={(e) => { change(() => setStart(+e.target.value)); clink(.7); tap(); }}><option value="" disabled>Outside your posted hours</option>{other.map((t) => <option key={t} value={t}>{clock(t)}</option>)}</select></label>}
        {outside && <p className="note">That’s outside your posted hours. You can still book it, and nobody else will see that time.</p>}</div>
      <div className="again"><Flip id="bf-repeat" on={repeat} set={(v) => change(() => setRepeat(v))}>Repeat every week</Flip>
        {repeat && (at === null ? <p className="note">Pick a time first.</p> : !run ? <p className="note">Checking the weeks ahead.</p> : <>
          <div className="count"><button type="button" id="bf-less" aria-label="One week less" disabled={weeks <= 2} onClick={() => count(weeks - 1)}>−</button><output aria-live="polite"><b>{Math.min(weeks, run.length)}</b> weeks</output><button type="button" id="bf-more" aria-label="One week more" disabled={weeks >= run.length} onClick={() => count(weeks + 1)}>+</button></div>
          <p className="when" id="bf-run">Every {dayName(date)}, {clock(at)}</p>
          <div className="picks" role="group" aria-labelledby="bf-run">{seen.map((x) => <button key={x.date} type="button" id={`bf-w-${x.date}`} disabled={!can(x)} aria-pressed={chosen(x)} onClick={() => { change(() => setFlipped((f) => f.includes(x.date) ? f.filter((d) => d !== x.date) : [...f, x.date])); clink(.7); tap(); }}>{short(x.date)}{x.why && <small>{x.why === "off" ? "Time off" : x.why === "taken" ? "Taken" : "Can’t"}</small>}</button>)}</div>
          {left.length > 0 && <ul className="skips">{left.map((x) => <li key={x.date}><b>{short(x.date)}</b> {x.why === "off" ? chosen(x) ? "is on, even though it’s your time off." : "is skipped: it’s your time off. Tap it to book it anyway." : x.why === "taken" ? `is skipped: ${x.note}.` : `is skipped. ${x.note}`}</li>)}</ul>}
          <p className="note">Tap a week to skip it.</p></>)}</div></div>
      {c && <div className="pay"><Plates have={c.credits} go={uses && !lacks ? need : 0} /><Flip id="bf-uses" on={uses} set={(v) => change(() => setUses(v))}>{uses ? "Uses" : "Doesn’t use"} {first(c.name)}’s credits</Flip><p className={lacks ? "err" : "note"}>{lacks ? <>{first(c.name)} has {credits(c.credits)} and {many ? `these ${dates.length} use` : "this uses"} {need}. <a href="/coach/clients">Add credits</a>, or switch this off to book {many ? "them without credits" : "it without them"}.</> : uses ? `Uses ${need} of ${c.credits}, leaves ${c.credits - need}.${many ? " They all come off now. Any week cancelled in time gives its credits back." : ""}` : `${first(c.name)} keeps all ${credits(c.credits)}.`}</p>{lacks && many && covers > 0 && <button type="button" id="bf-trim" className="ghost" onClick={trim}>Book the first {covers === 1 ? "one" : covers} instead</button>}</div>}
      {err && <p className="err" role="alert">{err}</p>}
      <div className="acts2 stick"><button id="bf-go" className="cta" disabled={busy || !c || at === null || !dates.length || lacks}>{busy ? "Booking" : c && at !== null && dates.length ? many ? `Book ${dates.length} sessions` : `Book ${first(c.name)}, ${repeat ? short(dates[0]) : clock(at)}` : "Book it"}</button><button type="button" id="bf-close" className="ghost" onClick={() => box.current?.close()}>Never mind</button></div></>}
  </form></dialog>;
}
