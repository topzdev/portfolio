import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { ChatProvider } from "@/components/providers/ChatProvider";
import { Calm } from "@/components/fx/Calm";
import { Favourites } from "@/components/music/Favourites";
import { MusicDock } from "@/components/music/MusicDock";
import { MusicProvider } from "@/components/providers/MusicProvider";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { CHAT_STORAGE_KEY } from "@/lib/chat/storage";
import { profile } from "@/lib/data/profile";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

/** Whoever has a saved chat does not see the welcome in its place on /chat until the scripts are there (PortfolioChat.tsx). */
const chattedScript = `try{if(localStorage.getItem('${CHAT_STORAGE_KEY}'))document.documentElement.dataset.chatted=''}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(profile.seo.url),
  title: {
    default: profile.seo.title,
    template: `%s | ${profile.alias}`,
  },
  description: profile.seo.description,
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/topzdev-logo.svg", sizes: "any", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  // Netlify sets CONTEXT at build time; only production should be indexed.
  ...(process.env.CONTEXT && process.env.CONTEXT !== "production" && { robots: { index: false, follow: false } }),
};

export const viewport: Viewport = {
  viewportFit: "cover", // the page goes on behind the phone's own bars
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e6f3fc" },
    { media: "(prefers-color-scheme: dark)", color: "#15222f" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={figtree.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript + chattedScript }} />
      </head>
      <body>
        <ThemeProvider>
          <MusicProvider>
          <ChatProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-surface"
            >
              Skip to content
            </a>
            {children}
            <Calm />
            <Favourites />
            <MusicDock />
            <ChatWidget />
          </ChatProvider>
          </MusicProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
