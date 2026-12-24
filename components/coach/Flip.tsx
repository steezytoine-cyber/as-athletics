import { clack, tap } from "@/components/site/sound";
export default function Flip({ id, on, set, children }: { id: string; on: boolean; set: (v: boolean) => void; children: React.ReactNode }) { return <button id={id} type="button" role="switch" aria-checked={on} className="flip" onClick={() => { set(!on); clack(); tap(16); }}><i aria-hidden="true" /><span>{children}</span></button>; }
