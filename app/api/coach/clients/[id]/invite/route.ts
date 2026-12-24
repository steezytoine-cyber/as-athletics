import { z } from "zod";
import { db } from "@/lib/booking/store";
import { inviteAgain } from "@/lib/clients/clients";
import { coachOnly, give, isId, read, say } from "@/lib/clients/http";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = coachOnly(req); if (no) return no; const { id } = await params;
  const p = await read(req, z.object({ lock: z.boolean() })); if (p.no) return p.no;
  const token = isId(id) ? await inviteAgain(db, "coach", id, p.data.lock) : null; return token ? give({ token }) : say("Unpause this client first, then send a link.", 409);
}
