/* eslint-disable @next/next/no-html-link-for-pages -- Full navigation clears private route state. */
import type { Metadata } from "next";
import { DM_Sans, Pixelify_Sans, Space_Mono } from "next/font/google";
import "./globals.css";

const body = DM_Sans({ variable: "--font-body", subsets: ["latin"] });
const display = Pixelify_Sans({ variable: "--font-display", subsets: ["latin"] });
const mono = Space_Mono({ variable: "--font-counter", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "GameSlot",
  description: "Fill your slots. Find your next adventure.",
  referrer: "no-referrer",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} ${mono.variable}`}>
      <body>
        <header className="site-header"><div className="shell header-inner">
          <a className="wordmark" href="/" aria-label="GameSlot home"><span aria-hidden="true">&#9635;</span> GameSlot<span className="wordmark-dot">.</span></a>
          <span className="header-note">PICK. SHARE. PLAY.</span>
        </div></header>
        {children}
        <footer className="site-footer"><div className="shell footer-inner"><strong>GameSlot<span className="wordmark-dot">.</span></strong><span>Good games. Better friends.</span></div></footer>
      </body>
    </html>
  );
}
