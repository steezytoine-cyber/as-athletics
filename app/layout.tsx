import "./site.css";
export const metadata = { title: "A.S. Athletics", description: "One-on-one personal training with Dre. Always Striving.", robots: { index: false } };
export const viewport = { themeColor: "#09090B", viewportFit: "cover" as const };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" /><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@1,800&family=Barlow:wght@400;500&display=swap" /></head><body>{children}</body></html>;
}
