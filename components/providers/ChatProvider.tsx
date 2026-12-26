"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type ChatContextValue = {
  isOpen: boolean;
  /** A question asked elsewhere on the page, waiting for the chat to send it. */
  queued: string | null;
  ask: (question: string) => void;
  takeQueued: () => void;
  closeChat: () => void;
  toggleChat: () => void;
};

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [queued, setQueued] = useState<string | null>(null);

  const ask = useCallback((question: string) => {
    setQueued(question);
    setIsOpen(true);
  }, []);
  const takeQueued = useCallback(() => setQueued(null), []);
  const closeChat = useCallback(() => setIsOpen(false), []);
  const toggleChat = useCallback(() => setIsOpen((open) => !open), []);

  const value = useMemo(
    () => ({ isOpen, queued, ask, takeQueued, closeChat, toggleChat }),
    [isOpen, queued, ask, takeQueued, closeChat, toggleChat],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const context = useContext(ChatContext);
  if (!context) throw new Error("useChat must be used within ChatProvider");
  return context;
}
