import { PROGRAMS } from "@/components/site/content";
import { calendarFile } from "@/lib/booking/ics";
import { mySession } from "@/lib/booking/sessions";
import { db, hasDatabase, readSettings } from "@/lib/booking/store";
import { isId, say } from "@/lib/clients/http";
import { CLIENT_COOKIE, me, readCookie } from "@/lib/clients/session";
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, m = hasDatabase() ? await me(db, readCookie(req, CLIENT_COOKIE)) : null, s = m && isId(id) ? await mySession(db, m.id, id) : null; if (!s || (s.state !== "booked" && s.state !== "asked")) return say("That session isn’t here any more.", 404);
  const { settings } = await readSettings(db); return calendarFile(s.ref, [{ ...s, title: `${PROGRAMS.find((p) => p.pic === s.program)?.name ?? "Training"} with Dre`, where: settings.place, maybe: s.state === "asked", note: `A.S. Athletics, ${s.ref}` }]);
}
