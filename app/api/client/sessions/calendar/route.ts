import { PROGRAMS } from "@/components/site/content";
import { calendarFile } from "@/lib/booking/ics";
import { mySessions } from "@/lib/booking/sessions";
import { db, hasDatabase, readSettings } from "@/lib/booking/store";
import { say } from "@/lib/clients/http";
import { CLIENT_COOKIE, me, readCookie } from "@/lib/clients/session";
/** Everything this client has coming up, in one file. */
export async function GET(req: Request) {
  const m = hasDatabase() ? await me(db, readCookie(req, CLIENT_COOKIE)) : null; if (!m) return say("Sign in first.", 401);
  const { settings } = await readSettings(db), on = (await mySessions(db, m.id)).sessions.filter((s) => (s.state === "booked" || s.state === "asked") && Date.parse(s.endsAt) > Date.now());
  return calendarFile("as-athletics", on.map((s) => ({ ...s, title: `${PROGRAMS.find((p) => p.pic === s.program)?.name ?? "Training"} with Dre`, where: settings.place, maybe: s.state === "asked", note: `A.S. Athletics, ${s.ref}` })));
}
