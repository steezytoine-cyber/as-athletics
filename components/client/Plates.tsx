import type { CSSProperties } from "react";
/** Credits as plates on a bar, ten at most: past that the number does the talking. `go` slides the last few off, `add` drops new ones on. */
export default function Plates({ have, go = 0, add = 0 }: { have: number; go?: number; add?: number }) {
  const n = Math.min(have + add, 10), fresh = Math.min(add, n);
  return <div className="bar" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} className={go && i >= n - go ? "go" : i >= n - fresh ? "new" : ""} style={{ "--i": i } as CSSProperties} />)}</div>;
}
export const credits = (n: number) => `${n} credit${n === 1 ? "" : "s"}`;
