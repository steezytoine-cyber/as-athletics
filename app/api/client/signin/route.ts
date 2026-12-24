import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { z } from "zod";
import { db } from "@/lib/booking/store";
import { tooFast } from "@/lib/clients/clients";
import { give, read, say, visitor } from "@/lib/clients/http";
import { finishSignIn, siteOf, startSignIn } from "@/lib/clients/passkeys";
import { CLIENT_COOKIE, cookie, readCookie, SESSION_DAYS } from "@/lib/clients/session";
import { whoIs } from "@/lib/coach/auth";
const TICKET = "as_ticket";
export async function POST(req: Request) {
  const no = visitor(req); if (no) return no; const site = siteOf(req);
  const p = await read(req, z.object({ answer: z.looseObject({ id: z.string().max(1500), response: z.looseObject({}) }).optional() })); if (p.no) return p.no;
  if (!p.data.answer) { if (await tooFast(db, "signin", whoIs(req), 40, 2000, 15)) return say("Too many tries. Wait 15 minutes, then try again.", 429); const s = await startSignIn(db, site); return give({ options: s.options }, [cookie(TICKET, s.ticket, 300)]); }
  const r = await finishSignIn(db, site, readCookie(req, TICKET), p.data.answer as unknown as AuthenticationResponseJSON);
  return r.ok ? give({ ok: true }, [cookie(CLIENT_COOKIE, r.session, SESSION_DAYS * 86400), cookie(TICKET, "", 0)]) : say(r.message, r.code === "unknown" ? 404 : 409, r.code);
}
