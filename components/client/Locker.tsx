import type { CSSProperties, ReactNode } from "react";
/** Name size, so short names fill the plate and long ones still fit on it (two lines at most). */
export const plateSize = (name: string) => { const w = name.split(" "), one = name.length, two = Math.max(...w.map((x) => x.length), Math.ceil(name.length / 2)); return one <= 10 || w.length === 1 ? Math.min(25, 205 / Math.max(one, 4)) : Math.min(14.5, 200 / two); };
/** One iron locker. The door is a real 3D panel on hinges; what is behind it is always there. */
export default function Locker({ name, open, big, look = "a", children, inside, card }: { inside?: ReactNode; card?: ReactNode; name?: string; open?: boolean; big?: boolean; look?: "a" | "b"; children?: ReactNode }) {
  return <span className={`locker${open ? " open" : ""}${big ? " big" : ""}`}><span className={`hollow${big ? " home" : ""}`} />{inside}<span className="swing"><span className={`front ${look}`}>{name && <span className="plate-name"><b style={{ "--fs": plateSize(name) } as CSSProperties}>{name}</b></span>}{children}</span><span className={`back-side${big ? " home" : ""}`}>{card}</span></span></span>;
}
