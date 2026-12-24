import { db, hasDatabase } from "@/lib/booking/store";
import { readCredits } from "@/lib/clients/credits";
import { give, say } from "@/lib/clients/http";
import { CLIENT_COOKIE, me, readCookie } from "@/lib/clients/session";
// Whose credits is decided by the sign-in cookie alone. There is no id to pass, so there is no one else to ask about.
export async function GET(req: Request) {
  const m = hasDatabase() ? await me(db, readCookie(req, CLIENT_COOKIE)) : null; if (!m) return say("Sign in first.", 401);
  const c = await readCredits(db, m.id); return give({ balance: c.balance, lines: c.lines.map(({ id, at, amount, after, reason }) => ({ id, at, amount, after, reason })) });
}
