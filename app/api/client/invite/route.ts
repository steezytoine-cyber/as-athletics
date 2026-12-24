import { z } from "zod";
import { db } from "@/lib/booking/store";
import { read, give, visitor, say } from "@/lib/clients/http";
import { openInvite } from "@/lib/clients/passkeys";
// Reads who a link is for. It does not use the link up, so opening it twice is fine.
export async function POST(req: Request) {
  const no = visitor(req); if (no) return no; const p = await read(req, z.object({ token: z.string().max(100) })); if (p.no) return p.no;
  const i = await openInvite(db, p.data.token); return i.ok ? give({ name: i.name, again: i.again }) : say(i.message, 409, i.code);
}
