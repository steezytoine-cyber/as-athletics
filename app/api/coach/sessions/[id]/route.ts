import { z } from "zod";
import { act, cancelRest } from "@/lib/booking/sessions";
import { db } from "@/lib/booking/store";
import { coachOnly, give, isId, read, say } from "@/lib/clients/http";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = coachOnly(req); if (no) return no; const { id } = await params; if (!isId(id)) return say("That session isn’t here any more. Reload the page.", 404, "gone");
  const p = await read(req, z.object({ do: z.enum(["approve", "decline", "cancel", "noshow", "came", "giveback", "cancelrest"]) })); if (p.no) return p.no;
  if (p.data.do === "cancelrest") { const r = await cancelRest(db, "coach", id); return r.ok ? give({ session: r.session, ended: r.ended, credits: r.credits }) : say(r.message, r.code === "gone" ? 404 : 409, r.code); }
  const r = await act(db, "coach", id, p.data.do); return r.ok ? give({ session: r.session }) : say(r.message, r.code === "gone" ? 404 : 409, r.code);
}
