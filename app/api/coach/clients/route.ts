import { z } from "zod";
import { db } from "@/lib/booking/store";
import { addClient, listClients, listRequests } from "@/lib/clients/clients";
import { coachOnly, CONTACT, give, NAME, read } from "@/lib/clients/http";
export async function GET(req: Request) { const no = coachOnly(req, false); if (no) return no; const [clients, requests] = await Promise.all([listClients(db), listRequests(db)]); return give({ clients, requests }); }
export async function POST(req: Request) {
  const no = coachOnly(req); if (no) return no;
  const p = await read(req, z.object({ id: z.uuid(), name: NAME, contact: CONTACT, request: z.uuid().optional() })); if (p.no) return p.no;
  return give({ token: await addClient(db, "coach", p.data) });
}
