"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { PortfolioChat } from "@/components/chat/PortfolioChat";
import { useChat } from "@/components/providers/ChatProvider";
import { cn } from "@/lib/utils";

export function ChatWidget() {
  const pathname = usePathname();
  const { isOpen, toggleChat, closeChat } = useChat();
  const [mounted, setMounted] = useState(false);
  const [askBarVisible, setAskBarVisible] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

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
    if (wasOpen.current) launcherRef.current?.focus({ preventScroll: true });
  }, [isOpen, closeChat]);

  // The hero has its own question bar, so the launcher waits until that's off screen.
  useEffect(() => {
    const bar = document.getElementById("hero-question");
    if (!bar) {
      setAskBarVisible(false);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setAskBarVisible(entry.isIntersecting));
    observer.observe(bar);
    return () => observer.disconnect();
  }, [pathname]);

  const showLauncher = isOpen || !askBarVisible;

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
          "fixed inset-0 z-50 transition-[opacity,transform,visibility] duration-300 ease-out-soft sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[min(72dvh,36rem)] sm:w-[25rem]",
          isOpen ? "visible opacity-100" : "invisible translate-y-6 opacity-0",
        )}
      >
        {mounted ? <PortfolioChat onClose={closeChat} className="h-full sm:rounded-3xl sm:border sm:border-border sm:shadow-2xl" /> : null}
      </div>
      <button
        ref={launcherRef}
        type="button"
        onClick={toggleChat}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close AI assistant" : "Open AI assistant"}
        className={cn(
          "fixed bottom-4 right-4 z-40 h-16 w-16 overflow-hidden rounded-full border-2 border-action bg-sky shadow-lg transition-[transform,opacity,visibility] hover:scale-105 sm:bottom-6 sm:right-6",
          !showLauncher && "invisible scale-75 opacity-0",
        )}
      >
        <Image src="/memoji/face.webp" alt="" width={64} height={64} unoptimized className="translate-y-1.5" />
      </button>
    </>
  );
}
