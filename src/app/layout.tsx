import type { Metadata } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import AppViewManager from "@/components/AppViewManager";
import Navigation from "@/components/Navigation";
import { shieldLocations, shieldShowsModelFit } from "@/config/shield";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Editorial display serif, shared across the portal (matches the group site
// and the Ryan White costing explorer).
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "JHEEM Portal",
  description: "Interactive HIV policy modeling tools from JHEEM",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} antialiased flex flex-col min-h-screen`}
      >
        <Navigation
          shield={
            shieldLocations.length
              ? { modelFit: shieldShowsModelFit }
              : undefined
          }
        />
        <main id="main-content" tabIndex={-1} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <AppViewManager>{children}</AppViewManager>
        </main>
        <Analytics />
      </body>
    </html>
  );
}
