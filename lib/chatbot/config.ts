export type ChatModelProvider = "gemini" | "openai";

/**
 * The one switch for the paid AI. Set CHAT_AI=off and the chat makes no paid request at all:
 * questions without a ready answer are told so.
 */
export function isPaidAiEnabled(): boolean {
  return process.env.CHAT_AI?.trim().toLowerCase() !== "off";
}

/** Which provider answers the chat. Set CHAT_PROVIDER=openai to switch. */
export function getActiveChatProvider(): ChatModelProvider {
  return process.env.CHAT_PROVIDER === "openai" ? "openai" : "gemini";
}

const settings = {
  gemini: { model: "GEMINI_MODEL", key: "GEMINI_API_KEY", fallback: "gemini-3.5-flash-lite" },
  openai: { model: "OPENAI_MODEL", key: "OPENAI_API_KEY", fallback: "gpt-4o-mini" },
} as const;

export function getChatModelName(provider: ChatModelProvider): string {
  return process.env[settings[provider].model] || settings[provider].fallback;
}

export function getChatApiKey(provider: ChatModelProvider): string | undefined {
  return process.env[settings[provider].key] || undefined;
}
