import Client from "@/components/client/Client";
import "../book/book.css";
import "../client.css";
export const metadata = { title: "Your locker | A.S. Athletics", robots: { index: false, follow: false }, referrer: "no-referrer" as const, manifest: "/locker.webmanifest", appleWebApp: { capable: true, title: "A.S. Athletics", statusBarStyle: "black-translucent" as const }, icons: { icon: "/icons/192.png", apple: "/icons/180.png" } };
export default function Page() { return <Client page="locker" />; }
