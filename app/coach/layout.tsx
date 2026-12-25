// Saved to a phone's Home Screen, Dre's side opens like an app and can ring him.
export const metadata = { manifest: "/coach.webmanifest", appleWebApp: { capable: true, title: "A.S. Coach", statusBarStyle: "black-translucent" as const }, icons: { icon: "/icons/192.png", apple: "/icons/180.png" } };
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
