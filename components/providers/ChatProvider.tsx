"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

type ChatContextValue = {
  isOpen: boolean;
  /** A question asked elsewhere on the page, waiting for the chat to send it. */
  queued: string | null;
  /** What had focus when the chat was opened, to go back to if it is still on the screen. */
  opener: RefObject<HTMLElement | null>;
  ask: (question: string) => void;
  takeQueued: () => void;
  closeChat: () => void;
  openChat: () => void;
};

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [queued, setQueued] = useState<string | null>(null);

  const opener = useRef<HTMLElement | null>(null);

  const openChat = useCallback(() => {
    const focused = document.activeElement;
    // Safari doesn't focus a clicked button, which leaves the page body here.
    opener.current = focused instanceof HTMLElement && focused !== document.body ? focused : null;
    setIsOpen(true);
  }, []);
  const ask = useCallback((question: string) => {
    openChat();
    setQueued(question);
  }, [openChat]);
  const takeQueued = useCallback(() => setQueued(null), []);
  const closeChat = useCallback(() => setIsOpen(false), []);

  const value = useMemo(
    () => ({ isOpen, queued, opener, ask, takeQueued, closeChat, openChat }),
    [isOpen, queued, ask, takeQueued, closeChat, openChat],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const context = useContext(ChatContext);
  if (!context) throw new Error("useChat must be used within ChatProvider");
  return context;
}
