import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { z } from "zod";
import { db } from "@/lib/booking/store";
import { give, read, say, visitor } from "@/lib/clients/http";
import { finishJoin, siteOf, startJoin } from "@/lib/clients/passkeys";
import { CLIENT_COOKIE, cookie, readCookie, SESSION_DAYS } from "@/lib/clients/session";
const TICKET = "as_ticket";
// First call asks the phone a question. Second call, with the phone's answer, finishes the job.
export async function POST(req: Request) {
  const no = visitor(req); if (no) return no; const site = siteOf(req);
  const p = await read(req, z.object({ token: z.string().max(100), answer: z.looseObject({ id: z.string().max(1500), response: z.looseObject({}) }).optional() })); if (p.no) return p.no;
  if (!p.data.answer) { const s = await startJoin(db, site, p.data.token); return s.ok ? give({ options: s.options }, [cookie(TICKET, s.ticket, 300)]) : say(s.message, 409, s.code); }
  const r = await finishJoin(db, site, p.data.token, readCookie(req, TICKET), p.data.answer as unknown as RegistrationResponseJSON);
  return r.ok ? give({ ok: true }, [cookie(CLIENT_COOKIE, r.session, SESSION_DAYS * 86400), cookie(TICKET, "", 0)]) : say(r.message, 409, r.code);
}
