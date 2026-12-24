import Clients from "@/components/coach/Clients";
import "../../book/book.css";
import "../coach.css";
import "../../client.css";
export const metadata = { title: "Clients | A.S. Athletics", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default function Page() { return <Clients />; }
