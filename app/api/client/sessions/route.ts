import { mySessions } from "@/lib/booking/sessions";
import { db, hasDatabase } from "@/lib/booking/store";
import { give, say } from "@/lib/clients/http";
import { CLIENT_COOKIE, me, readCookie } from "@/lib/clients/session";
export async function GET(req: Request) { const m = hasDatabase() ? await me(db, readCookie(req, CLIENT_COOKIE)) : null; return m ? give(await mySessions(db, m.id)) : say("Sign in first.", 401); }
