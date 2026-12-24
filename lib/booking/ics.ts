// Calendar files, for the client's phone and Dre's. Times are exact moments, so any calendar shows them right.
export type Event = { id: string; startsAt: string; endsAt: string; title: string; where?: string; note?: string; maybe?: boolean };
const z = (s: string) => new Date(s).toISOString().replace(/[-:]|\.\d{3}/g, ""), esc = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
/** Calendar apps want lines of 75 bytes at most, never cutting a letter in half. */
const fold = (l: string) => { const out: string[] = []; let line = "", n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out.push(line); line = " "; n = 1; } line += c; n += b; } return [...out, line].join("\r\n"); };
export const calendar = (events: Event[], now = new Date()) => [ "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//A.S. Athletics//Booking//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
  ...events.flatMap((e) => ["BEGIN:VEVENT", `UID:${e.id}@as-athletics`, `DTSTAMP:${z(now.toISOString())}`, `DTSTART:${z(e.startsAt)}`, `DTEND:${z(e.endsAt)}`, `SUMMARY:${esc(e.title)}`, ...(e.where ? [`LOCATION:${esc(e.where)}`] : []), ...(e.note ? [`DESCRIPTION:${esc(e.note)}`] : []), `STATUS:${e.maybe ? "TENTATIVE" : "CONFIRMED"}`, "END:VEVENT"]), "END:VCALENDAR", ""].map(fold).join("\r\n");
export const calendarFile = (name: string, events: Event[]) => new Response(calendar(events), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `inline; filename="${name}.ics"`, "Cache-Control": "no-store" } });
