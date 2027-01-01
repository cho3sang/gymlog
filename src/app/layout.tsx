import type { Metadata, Viewport } from "next";
import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/dm-mono/latin-400.css";
import "./globals.css";
import BottomNav from "@/components/BottomNav";
import TimeZoneSync from "@/components/TimeZoneSync";

export const metadata: Metadata = {
  title: { default: "GymLog", template: "%s | GymLog" },
  description:
    "A mobile-first workout tracker: log sets fast, see what you lifted last time, and watch your strength trend.",
  appleWebApp: { capable: true, title: "GymLog", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-black font-sans text-white antialiased">
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.08),transparent_55%)]" />
        <div className="relative mx-auto min-h-screen max-w-md px-4 pb-28 pt-8">
          {children}
        </div>
        <BottomNav />
        <TimeZoneSync />
      </body>
    </html>
  );
}
