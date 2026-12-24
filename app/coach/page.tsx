import Coach from "@/components/coach/Coach";
import "../book/book.css";
import "./coach.css";
import "../client.css";
export const metadata = { title: "Coach | A.S. Athletics", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default function Page() { return <Coach />; }
