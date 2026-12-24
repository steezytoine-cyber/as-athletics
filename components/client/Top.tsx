import { AS_PATH } from "@/components/site/content";
export type Go = [label: string, href: string];
/** The bar at the top of every page that isn't the 3D journey. */
export default function Top({ links, here }: { links: Go[]; here?: string }) {
  return <header className="past"><a className="logo" href="/" aria-label="A.S. Athletics home"><svg viewBox="220 90 740 325" aria-hidden="true"><path d={AS_PATH} fill="none" stroke="currentColor" strokeWidth={11} /></svg></a>{links.map(([n, h]) => <a key={h} className="back" href={h} aria-current={h === here ? "page" : undefined}>{n}</a>)}</header>;
}
