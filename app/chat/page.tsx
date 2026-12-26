import type { Metadata } from "next";
import { PortfolioChat } from "@/components/chat/PortfolioChat";
import { Header } from "@/components/layout/Header";

export const metadata: Metadata = {
  title: "Ask my AI assistant",
  description: "Ask about Christian Lugod’s projects, skills, experience and hobbies.",
  alternates: { canonical: "/chat" },
};

export default function ChatPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="bg-sky">
        <div className="mx-auto flex h-dvh max-w-3xl flex-col gap-6 px-5 pb-6 pt-24">
          <h1 className="text-4xl">Ask my AI about me</h1>
          <PortfolioChat className="min-h-0 flex-1 rounded-3xl border border-border" />
        </div>
      </main>
    </>
  );
}
