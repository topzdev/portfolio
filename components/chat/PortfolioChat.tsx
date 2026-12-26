"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { FormattedMessage } from "@/components/chat/FormattedMessage";
import { Icon } from "@/components/icons/Icons";
import { useChat } from "@/components/providers/ChatProvider";
import { checkClientRateLimit } from "@/lib/chat/clientRateLimit";
import { navigateToWebsiteSection } from "@/lib/chat/navigateToSection";
import { clearStoredChatMessages, loadStoredChatMessages, saveStoredChatMessages } from "@/lib/chat/storage";
import type { ChatMessage } from "@/lib/chat/types";
import { useTypewriter } from "@/lib/chat/useTypewriter";
import { CHAT_SUGGESTED_QUESTIONS, CHAT_WELCOME_MESSAGE } from "@/lib/data/chatbot";
import { cn } from "@/lib/utils";

const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
const WELCOME: ChatMessage = { id: "welcome", role: "assistant", content: CHAT_WELCOME_MESSAGE };
const assistantBubble = "max-w-[88%] rounded-2xl rounded-bl-md bg-sky px-4 py-3";

function TypingReply({
  text,
  onComplete,
  onSectionNavigate,
}: {
  text: string;
  onComplete: () => void;
  onSectionNavigate: (id: string) => void;
}) {
  const displayed = useTypewriter(text, true, onComplete);
  return (
    <div className={assistantBubble} aria-hidden>
      <FormattedMessage content={displayed} showCaret onSectionNavigate={onSectionNavigate} />
    </div>
  );
}

export function PortfolioChat({ onClose, className }: { onClose?: () => void; className?: string }) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pending, setPending] = useState<ChatMessage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recentSends = useRef<number[]>([]);

  const pathname = usePathname();
  const { closeChat, isOpen, queued, takeQueued } = useChat();
  const isBusy = isLoading || pending !== null;

  const goToSection = useCallback(
    (id: string) =>
      navigateToWebsiteSection(id, {
        pathname: pathname ?? "/",
        // The desktop panel can stay open beside the section it links to.
        closeChat: window.matchMedia("(max-width: 639px)").matches ? closeChat : undefined,
      }),
    [closeChat, pathname],
  );

  useEffect(() => setMessages(loadStoredChatMessages() ?? [WELCOME]), []);

  const ready = messages !== null;
  useEffect(() => {
    // Skip on touch screens, where focusing would pop the keyboard over the chat.
    if (ready && isOpen && window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [ready, isOpen]);

  useEffect(() => {
    const scroll = () => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    scroll();
    if (!pending) return;
    const timer = window.setInterval(scroll, 80);
    return () => window.clearInterval(timer);
  }, [messages, isLoading, pending, error]);

  const finishTyping = useCallback(() => {
    setPending((reply) => {
      if (reply) {
        setMessages((current) => {
          if (!current || current.some((m) => m.id === reply.id)) return current;
          const next = [...current, reply];
          saveStoredChatMessages(next);
          return next;
        });
      }
      return null;
    });
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isBusy || !messages) return;

      const limit = checkClientRateLimit(recentSends.current.at(-1) ?? 0, recentSends.current);
      if (!limit.allowed) {
        setInput(trimmed);
        setError(limit.message ?? "Wait a moment, then send again.");
        return;
      }

      setError(null);
      setInput("");
      const now = Date.now();
      recentSends.current = [...recentSends.current, now].filter((sent) => now - sent < 60_000);

      const history = messages
        .filter((message) => message.id !== WELCOME.id)
        .slice(-6)
        .map(({ role, content }) => ({ role, content }));
      const next: ChatMessage[] = [...messages, { id: createId(), role: "user", content: trimmed }];
      setMessages(next);
      saveStoredChatMessages(next);
      setIsLoading(true);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: trimmed, history }),
        });
        const data = (await response.json().catch(() => ({}))) as { reply?: string; error?: string };
        if (!response.ok || !data.reply) {
          throw new Error(data.error ?? "The assistant didn’t answer. Try again in a moment.");
        }
        setPending({ id: createId(), role: "assistant", content: data.reply });
      } catch (reason) {
        setInput(trimmed);
        setError(
          reason instanceof TypeError
            ? "You seem to be offline. Check your connection and send again."
            : (reason as Error).message,
        );
      } finally {
        setIsLoading(false);
      }
    },
    [isBusy, messages],
  );

  useEffect(() => {
    if (!queued || !messages || isBusy) return;
    takeQueued();
    void sendMessage(queued);
  }, [queued, messages, isBusy, takeQueued, sendMessage]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const onlyWelcome = messages?.length === 1 && messages[0].id === WELCOME.id;

  return (
    <div className={cn("flex flex-col overflow-hidden bg-surface text-base", className)}>
      <header className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
        <span className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-sky">
          <Image src="/memoji/face.webp" alt="" width={44} height={44} unoptimized className="translate-y-1" />
        </span>
        <p className="min-w-0 flex-1 leading-tight">
          <span className="block font-bold">Ask about Christian</span>
          <span className="block text-sm text-ink-muted">AI assistant, so it can make mistakes</span>
        </p>
        {messages && !onlyWelcome && !isBusy ? (
          <button
            type="button"
            onClick={() => {
              clearStoredChatMessages();
              setMessages([WELCOME]);
              setError(null);
            }}
            className="rounded-lg px-2 py-2 text-sm font-semibold text-link hover:bg-sky"
          >
            Clear
          </button>
        ) : null}
        {onClose ? (
          <button type="button" onClick={onClose} aria-label="Close chat" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-sky">
            <Icon name="close" />
          </button>
        ) : null}
      </header>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
        <div role="log" aria-live="polite" className="space-y-3">
          {messages?.map((message) =>
            message.role === "user" ? (
              <p key={message.id} className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-action px-4 py-3 text-white">
                {message.content}
              </p>
            ) : (
              <div key={message.id} className={cn(assistantBubble, "w-fit break-words")}>
                <FormattedMessage content={message.content} onSectionNavigate={goToSection} />
              </div>
            ),
          )}
        </div>

        {isLoading ? (
          <p className={cn(assistantBubble, "w-fit text-ink-muted")} role="status">Looking that up…</p>
        ) : null}
        {pending ? <TypingReply key={pending.id} text={pending.content} onComplete={finishTyping} onSectionNavigate={goToSection} /> : null}

        {onlyWelcome && !isBusy ? (
          <ul className="space-y-2 pt-2">
            {CHAT_SUGGESTED_QUESTIONS.map((question) => (
              <li key={question}>
                <button type="button" onClick={() => void sendMessage(question)} className="rounded-xl border border-border px-4 py-2.5 text-left hover:border-action hover:text-link">
                  {question}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {error ? <p role="alert" className="text-red-700 dark:text-red-300">{error}</p> : null}
      </div>

      <form onSubmit={handleSubmit} className="relative shrink-0 border-t border-border p-3" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <input
          ref={inputRef}
          name="message"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask a question…"
          aria-label="Your question"
          autoComplete="off"
          maxLength={500}
          className="field pr-14"
        />
        <button
          type="submit"
          disabled={isBusy || !input.trim()}
          aria-label="Send"
          className="absolute right-4.5 top-4.5 flex h-10 w-10 items-center justify-center rounded-lg bg-action text-white hover:bg-action-hover disabled:opacity-40"
        >
          <Icon name="send" />
        </button>
      </form>
    </div>
  );
}
