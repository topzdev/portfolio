import { tracks } from "@/lib/data/tracks";

/** Strings the browser needs. The assistant's knowledge is in lib/chatbot/context.ts. */
export const CHAT_WELCOME_MESSAGE =
  "Hi! I’m an AI assistant that knows Christian’s work. Ask about projects, skills, experience or hobbies, and I’ll point you to the right part of the site.";

export const CHAT_SUGGESTED_QUESTIONS = [
  "What has Christian built with React?",
  "What does Christian do at WebDev200?",
  tracks.length > 0
    ? "What music does Christian like?"
    : "What does Christian do outside work?",
  "How do I get in touch?",
];
