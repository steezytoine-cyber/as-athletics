export type Line = { id: string; at: string; amount: number; after: number; reason: string; by?: string };
const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
/** Every change to someone's credits, newest first. */
export default function History({ lines }: { lines: Line[] }) {
  return <ol className="hist">{lines.map((l) => <li key={l.id}><b className={l.amount > 0 ? "up" : ""}><span className="sr">{l.amount > 0 ? "Added" : "Taken off"} </span>{l.amount > 0 ? "+" : "−"}{Math.abs(l.amount)}</b><span>{l.reason}<small>{day.format(new Date(l.at))}{l.by === "assistant" && ", by your assistant"}</small></span><em>{l.after} left</em></li>)}</ol>;
}
