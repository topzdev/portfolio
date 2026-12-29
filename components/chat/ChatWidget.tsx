"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChatGuy } from "@/components/chat/ChatGuy";
import { PortfolioChat } from "@/components/chat/PortfolioChat";
import { claimed } from "@/components/fx/onStage";
import { useChat } from "@/components/providers/ChatProvider";
import { cn } from "@/lib/utils";

export function ChatWidget() {
  const pathname = usePathname();
  const { isOpen, opener, openChat, closeChat } = useChat();
  const [mounted, setMounted] = useState(false);
  const [askBarVisible, setAskBarVisible] = useState(true); // until the first look, or he comes up and loads all his pictures for nothing
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const launcherHidden = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      wasOpen.current = true;
      const onKey = (event: KeyboardEvent) => {
        if (event.key === "Escape" && !document.querySelector("dialog[open]")) closeChat();
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
    if (!wasOpen.current) return;
    // Opened with a click on About me or the one in the footer: the button in the corner would show its bubble without him.
    if (!opener.current && claimed()) return;
    const from = opener.current?.getBoundingClientRect(); // all zero when it is gone
    const target = opener.current && from && getComputedStyle(opener.current).visibility === "visible" && from.bottom > 0 && from.top < window.innerHeight
      ? opener.current
      : launcherHidden.current ? document.getElementById("hero-question") : launcherRef.current;
    target?.focus({ preventScroll: true });
  }, [isOpen, opener, closeChat]);

  // The hero has its own question bar, so the launcher waits until that's off screen.
  useEffect(() => {
    const bar = document.getElementById("hero-question");
    if (!bar) {
      launcherHidden.current = false;
      setAskBarVisible(false);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      launcherHidden.current = entry.isIntersecting;
      setAskBarVisible(entry.isIntersecting);
    });
    observer.observe(bar);
    return () => observer.disconnect();
  }, [pathname]);

  // On phones the chat covers the page, so the page behind it shouldn't scroll.
  useEffect(() => {
    if (!isOpen || !window.matchMedia("(max-width: 639px)").matches) return;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [isOpen]);

  if (pathname === "/chat") return null;

  return (
    <>
      <div
        inert={!isOpen}
        role="dialog"
        aria-label="AI assistant"
        className={cn(
          "fixed inset-0 z-50 max-sm:pt-[env(safe-area-inset-top)] max-sm:pb-[env(safe-area-inset-bottom)] sm:mr-[env(safe-area-inset-right)] sm:mb-[env(safe-area-inset-bottom)] print:hidden origin-bottom-right duration-300 ease-out-soft sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(72dvh,36rem)] sm:w-[25rem] [@media(max-height:500px)]:sm:bottom-2 [@media(max-height:500px)]:sm:right-2 [@media(max-height:500px)]:sm:top-2 [@media(max-height:500px)]:sm:h-auto",
          isOpen ? "max-sm:bg-surface visible opacity-100 transition-[opacity,translate,scale]" : "invisible transition-[opacity,translate,scale,visibility] translate-y-6 opacity-0",
        )}
      >
        {mounted ? <PortfolioChat onClose={closeChat} className="h-full sm:rounded-3xl sm:border sm:border-border sm:shadow-2xl" /> : null}
      </div>
      {/* Gone while the question bar is on the screen or the chat is open. */}
      <div className={cn((isOpen || askBarVisible) && "invisible transition-[visibility] delay-500")}>
        <ChatGuy ref={launcherRef} corner={!askBarVisible} open={isOpen} onClick={openChat} />
      </div>
    </>
  );
}
