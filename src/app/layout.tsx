import type { Metadata, Viewport } from "next";
import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/dm-mono/latin-400.css";
import "./globals.css";
import MainNav from "@/components/MainNav";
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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-black font-sans text-white antialiased">
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.08),transparent_55%)]" />
        <MainNav />
        <div className="relative min-h-screen has-[[data-landing]]:lg:pl-0 lg:pl-56">
          <div className="mx-auto max-w-md px-4 pb-28 pt-8 sm:max-w-2xl lg:max-w-6xl lg:px-10 lg:pb-16 lg:pt-12">
            {children}
          </div>
        </div>
        <TimeZoneSync />
      </body>
    </html>
  );
}
