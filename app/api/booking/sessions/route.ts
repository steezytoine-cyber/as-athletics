import { z } from "zod";
import { PROGRAMS } from "@/components/site/content";
import { check, groupFor, practiceRef } from "@/lib/booking/engine";
import { current, LINK } from "@/lib/booking/server";
const B = z.object({ program: z.enum(PROGRAMS.map((p) => p.pic) as [string, ...string[]]), date: z.iso.date(), start: z.int().min(0).max(1439), minutes: z.int(), key: z.string().min(8).max(80) });
// Practice only: every rule is checked for real, nothing is stored. Real bookings arrive with client accounts.
export async function POST(req: Request) {
  const p = B.safeParse(await req.json().catch(() => null)); if (!p.success) return Response.json({ ok: false, code: "bad-request", message: "Something was missing. Pick your time again." }, { status: 400 });
  const { settings } = await current(), link = req.headers.get(LINK), g = groupFor(settings, link);
  if (link && !g) return Response.json({ ok: false, code: "bad-link", message: "This private link isn’t active any more. Ask Dre for a new one." }, { status: 409 });
  const r = check(settings, g, [], p.data); return Response.json(r.ok ? { ...r, ref: practiceRef(p.data) } : r, { status: r.ok ? 200 : 409 });
}
