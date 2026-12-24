// Credits are never a number you can edit. They are a list of entries that only grows, and the balance is worked out from it.
// Practice version: lives on this device. The real one belongs in the database, written in the same transaction as the booking.
export type Entry = { id: string; at: string; type: "issue" | "reserve" | "use" | "release"; credits: number; booking?: string; why: string };
export function balance(l: Entry[]) {
  const held = new Map<string, number>(); let issued = 0, used = 0;
  for (const e of l) { if (e.type === "issue") issued += e.credits; else if (!e.booking) continue; else if (e.type === "reserve") held.set(e.booking, e.credits); else if (e.type === "use") { used += e.credits; held.delete(e.booking); } else { if (!held.delete(e.booking)) used -= e.credits; } }
  const reserved = [...held.values()].reduce((a, b) => a + b, 0); return { issued, used, reserved, available: issued - used - reserved };
}
/** Adds an entry, or refuses if it would break the books. */
export function post(l: Entry[], e: Omit<Entry, "id" | "at">, now = new Date()): Entry[] {
  if (!(e.credits > 0)) throw new Error("credits must be more than zero");
  const mine = l.filter((x) => x.booking && x.booking === e.booking), last = mine.at(-1)?.type;
  if (e.type === "reserve") { if (mine.length) throw new Error("already reserved"); if (balance(l).available < e.credits) throw new Error("not enough credits"); }
  if (e.type === "use" && last !== "reserve") throw new Error("nothing reserved to use");
  if (e.type === "release" && last !== "reserve" && last !== "use") throw new Error("nothing to release");
  if ((e.type === "use" || e.type === "release") && mine[0].credits !== e.credits) throw new Error("amount does not match");
  return [...l, { ...e, id: `${now.getTime().toString(36)}-${l.length}`, at: now.toISOString() }];
}
