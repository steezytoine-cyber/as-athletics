import { db } from "@/lib/booking/store";
import { closeRequest } from "@/lib/clients/clients";
import { coachOnly, give, isId } from "@/lib/clients/http";
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) { const no = coachOnly(req); if (no) return no; const { id } = await params; if (isId(id)) await closeRequest(db, id); return give({ ok: true }); }
