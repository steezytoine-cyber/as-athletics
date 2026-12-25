import { after } from "next/server";
import { z } from "zod";
import { sendSoon } from "@/lib/alerts/alerts";
import { PROGRAMS } from "@/components/site/content";
import { check, groupFor, practiceRef } from "@/lib/booking/engine";
import { current, LINK } from "@/lib/booking/server";
import { book } from "@/lib/booking/sessions";
import { db } from "@/lib/booking/store";
import { fromUs, seal } from "@/lib/coach/auth";
import { tooFast } from "@/lib/clients/clients";
import { NO } from "@/lib/clients/http";
import { CLIENT_COOKIE, me, readCookie } from "@/lib/clients/session";
const B = z.object({ program: z.enum(PROGRAMS.map((p) => p.pic) as [string, ...string[]]), date: z.iso.date(), start: z.int().min(0).max(1439), minutes: z.int(), key: z.string().min(8).max(80) });
const out = (r: { ok: boolean }, status: number) => Response.json(r, { status, headers: NO }), no = (code: string, message: string, status = 409) => out({ ok: false, code, message } as { ok: boolean }, status);
// Real once Dre has saved his hours. Until then, or with no database, every rule is checked and nothing is stored.
export async function POST(req: Request) {
  const p = B.safeParse(await req.json().catch(() => null)); if (!p.success) return no("bad-request", "Something was missing. Pick your time again.", 400);
  const { shared, settings } = await current(), link = req.headers.get(LINK);
  if (!shared || settings.sample) { const g = groupFor(settings, link); if (link && !g) return no("bad-link", "This private link isn’t active any more. Ask Dre for a new one."); const r = check(settings, g, [], p.data); return out(r.ok ? { ...r, ref: practiceRef(p.data) } as { ok: boolean } : r, r.ok ? 200 : 409); }
  if (!fromUs(req) || !z.uuid().safeParse(p.data.key).success) return no("bad-request", "Open this from the A.S. Athletics site.", 403);
  const m = await me(db, readCookie(req, CLIENT_COOKIE)); if (!m) return no("signin", "Sign in to book.", 401); // who is booking comes from the sign-in, never from the page
  if (await tooFast(db, "book", m.id, 40, 600, 10)) return no("slow", "That’s a lot of tries. Give it ten minutes.", 429);
  const r = await book(db, "client", m.id, { ...p.data, link }); if (r.ok) after(() => sendSoon(db, seal())); return out(r, r.ok ? 200 : 409);
}
