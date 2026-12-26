import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { ChatProvider } from "@/components/providers/ChatProvider";
import { MusicDock } from "@/components/music/MusicDock";
import { MusicProvider } from "@/components/providers/MusicProvider";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { profile } from "@/lib/data/profile";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

const siteUrl = profile.seo.url;
const ogImage = `${siteUrl}${profile.seo.ogImage}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: profile.seo.title,
    template: `%s | ${profile.alias}`,
  },
  description: profile.seo.description,
  openGraph: {
    title: profile.seo.title,
    description: profile.seo.description,
    url: siteUrl,
    siteName: "topz.dev",
    images: [
      { url: ogImage, width: 1200, height: 630, alt: profile.seo.title },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: profile.seo.title,
    description: profile.seo.description,
    creator: `@${profile.seo.twitterHandle}`,
    images: [ogImage],
  },
  alternates: {
    canonical: siteUrl,
  },
};

export const viewport: Viewport = {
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
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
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
            <MusicDock />
            <ChatWidget />
          </ChatProvider>
          </MusicProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
