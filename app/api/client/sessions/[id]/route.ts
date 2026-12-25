import { after } from "next/server";
import { z } from "zod";
import { sendSoon } from "@/lib/alerts/alerts";
import { cancelOwn } from "@/lib/booking/sessions";
import { db } from "@/lib/booking/store";
import { give, isId, read, say, visitor } from "@/lib/clients/http";
import { seal } from "@/lib/coach/auth";
import { CLIENT_COOKIE, me, readCookie } from "@/lib/clients/session";
/** Cancels one of your own. Someone else's id gets the same answer as one that never existed. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = visitor(req); if (no) return no; const m = await me(db, readCookie(req, CLIENT_COOKIE)); if (!m) return say("Sign in first.", 401);
  const { id } = await params; if (!isId(id)) return say("That session isn’t here any more. Reload the page.", 404, "gone");
  const p = await read(req, z.object({ expect: z.enum(["back", "used"]) })); if (p.no) return p.no; const r = await cancelOwn(db, m.id, id, p.data.expect); if (r.ok) after(() => sendSoon(db, seal()));
  return r.ok ? give({ session: r.session, balance: r.balance }) : say(r.message, r.code === "gone" ? 404 : 409, r.code);
}
