import Sessions from "@/components/coach/Sessions";
import "../../book/book.css";
import "../coach.css";
import "../../client.css";
import "./sessions.css";
export const metadata = { title: "Sessions | A.S. Athletics", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default function Page() { return <Sessions />; }
