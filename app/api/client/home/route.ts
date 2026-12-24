import { myHome } from "@/lib/booking/sessions";
import { db, hasDatabase } from "@/lib/booking/store";
import { give, say } from "@/lib/clients/http";
import { CLIENT_COOKIE, me, readCookie } from "@/lib/clients/session";
/** The client's home page. Whose it is comes from the sign-in cookie alone, so there is no id to swap for somebody else's. */
export async function GET(req: Request) {
  const m = hasDatabase() ? await me(db, readCookie(req, CLIENT_COOKIE)) : null; if (!m) return say("Sign in first.", 401);
  const h = await myHome(db, m.id); return give({ ...h, lines: h.lines.map(({ id, at, amount, after, reason }) => ({ id, at, amount, after, reason })) });
}
