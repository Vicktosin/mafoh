import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["800"], variable: "--font-display", display: "swap" });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "Mafoh",
  description: "Don't be afraid. AI is coming, but we've got you.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#FF5B3A", width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Applies the saved theme and low-data mode before paint, so there is no flash. */
const prefsScript = `try{var p=JSON.parse(localStorage.getItem('mafoh-prefs')||'{}');if(p.theme)document.documentElement.setAttribute('data-theme',p.theme);if(p.lowdata)document.documentElement.classList.add('lowdata')}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="light" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prefsScript }} />
      </head>
      <body>
        <div className="wrap">
          <Providers>{children}</Providers>
        </div>
      </body>
    </html>
  );
}
