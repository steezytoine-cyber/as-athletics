import Client from "@/components/client/Client";
import "../book/book.css";
import "../client.css";
export const metadata = { title: "Your locker | A.S. Athletics", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default function Page() { return <Client page="locker" />; }
