import { PortfolioChat } from "@/components/chat/PortfolioChat";
import { Header } from "@/components/layout/Header";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Ask my AI about Christian Lugod",
  description: "Ask about Christian Lugod’s projects, skills, experience and hobbies.",
  path: "/chat",
});

export default function ChatPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="bg-sky pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
        <div className="mx-auto flex h-[calc(100dvh-env(safe-area-inset-bottom))] max-w-3xl flex-col gap-6 px-5 pb-6 pt-24 [body:has([data-dock])_&]:pb-[6.5rem] [@media(max-height:500px)]:pb-2 [@media(max-height:500px)]:pt-16">
          <h1 className="text-4xl [@media(max-height:500px)]:sr-only">Ask my AI about me</h1>
          <PortfolioChat className="min-h-0 flex-1 rounded-3xl border border-border" />
        </div>
      </main>
    </>
  );
}
