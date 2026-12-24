import { z } from "zod";
import { PROGRAMS } from "@/components/site/content";
import { calendarFile } from "@/lib/booking/ics";
import { schedule } from "@/lib/booking/sessions";
import { db } from "@/lib/booking/store";
import { coachOnly, say } from "@/lib/clients/http";
/** Seven days of sessions, or just one, for Dre's phone calendar. */
export async function GET(req: Request) {
  const no = coachOnly(req, false); if (no) return no; const u = new URL(req.url).searchParams, p = z.iso.date().safeParse(u.get("from")), id = u.get("id"); if (!p.success) return say("That date isn’t right.", 400);
  const w = await schedule(db, p.data, 7), on = w.sessions.filter((s) => (s.state === "booked" || s.state === "asked") && (!id || s.id === id));
  return calendarFile(id ? on[0]?.ref ?? "session" : `sessions-${p.data}`, on.map((s) => ({ ...s, title: `${s.name}, ${PROGRAMS.find((x) => x.pic === s.program)?.name ?? "Training"}`, where: w.place, maybe: s.state === "asked", note: s.ref })));
}
