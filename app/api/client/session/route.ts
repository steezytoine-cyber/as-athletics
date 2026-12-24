import { db, hasDatabase } from "@/lib/booking/store";
import { give, visitor } from "@/lib/clients/http";
import { CLIENT_COOKIE, cookie, endSession, me, readCookie } from "@/lib/clients/session";
export async function GET(req: Request) { const m = hasDatabase() ? await me(db, readCookie(req, CLIENT_COOKIE)) : null; return give({ ready: hasDatabase(), me: m && { name: m.name } }); }
export async function DELETE(req: Request) { const no = visitor(req); if (no) return no; await endSession(db, readCookie(req, CLIENT_COOKIE)); return give({ ok: true }, [cookie(CLIENT_COOKIE, "", 0)]); }
