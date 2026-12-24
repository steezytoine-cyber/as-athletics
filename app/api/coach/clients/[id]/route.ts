import { z } from "zod";
import { db } from "@/lib/booking/store";
import { editClient } from "@/lib/clients/clients";
import { removeClient } from "@/lib/clients/remove";
import { coachOnly, CONTACT, give, isId, NAME, read, say } from "@/lib/clients/http";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = coachOnly(req); if (no) return no; const { id } = await params;
  const p = await read(req, z.object({ name: NAME.optional(), contact: CONTACT.optional(), status: z.enum(["active", "paused"]).optional() })); if (p.no) return p.no;
  return isId(id) && await editClient(db, "coach", id, p.data) ? give({ ok: true }) : say("That client isn’t here any more. Reload the page.", 404);
}
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = coachOnly(req); if (no) return no; const { id } = await params;
  const p = await read(req, z.object({ name: z.string().max(60) })); if (p.no) return p.no; if (!isId(id)) return say("That client is already gone.", 404, "gone");
  const r = await removeClient(db, "coach", id, p.data.name); return r.ok ? give(r) : say(r.message, r.code === "gone" ? 404 : 409, r.code);
}
