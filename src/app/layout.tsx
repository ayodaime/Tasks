import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import Sidebar from "@/components/Sidebar";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "iLOTBET Task Tracker",
  description: "Upload and track your team's tasks",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Tasks" },
};

export const viewport = {
  themeColor: "#16a34a",
};

// Every page depends on the signed-in user's session and live data, so
// there's nothing to gain from static prerendering — and doing it at build
// time requires a valid NEXTAUTH_URL to be set before the app ever runs.
export const dynamic = "force-dynamic";

// Runs before hydration so the page never flashes the wrong theme: reads
// the stored preference (or the OS one, if "system"/unset) and sets the
// class synchronously, before any content paints.
const themeInitScript = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||((!t||t==='system')&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans">
        <Providers>
          <div className="flex min-h-screen flex-col md:flex-row">
            <Sidebar />
            <div className="min-w-0 flex-1 overflow-y-auto">
              <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
