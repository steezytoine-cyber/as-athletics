import { z } from "zod";
import { db } from "@/lib/booking/store";
import { editClient } from "@/lib/clients/clients";
import { coachOnly, CONTACT, give, isId, NAME, read, say } from "@/lib/clients/http";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = coachOnly(req); if (no) return no; const { id } = await params;
  const p = await read(req, z.object({ name: NAME.optional(), contact: CONTACT.optional(), status: z.enum(["active", "paused"]).optional() })); if (p.no) return p.no;
  return isId(id) && await editClient(db, "coach", id, p.data) ? give({ ok: true }) : say("That client isn’t here any more. Reload the page.", 404);
}
