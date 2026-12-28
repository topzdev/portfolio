import { tracks } from "@/lib/data/tracks";

/** Strings the browser needs. The assistant's knowledge is in lib/chatbot/context.ts. */
export const CHAT_WELCOME_MESSAGE =
  "Hi! I’m an AI assistant that knows Christian’s work. Ask about projects, skills, experience or hobbies, and I’ll point you to the right part of the site.";

/** Each must have a ready answer (lib/chatbot/ready.ts). The first three also show on the home hero. */
export const CHAT_SUGGESTED_QUESTIONS = [
  "What has Christian built with React?",
  "What does Christian do at WebDev200?",
  tracks.length > 0
    ? "What music does Christian like?"
    : "What does Christian do outside work?",
  "How do I get in touch?",
  "What have you built?",
  "What is the Healthcare AI Assistant?",
  "What is on your desk?",
  "How was this site built?",
  "Are you open to new work?",
  "Can I see your resume?",
];

/** Take turns as the placeholder of the question box on Home. Short, so they fit on a phone. */
export const CHAT_PLACEHOLDER_QUESTIONS = [
  "What have you built?",
  "What is your job now?",
  "What awards did you get?",
  "What are your best skills?",
  "Any testimonials?",
  "What are your hobby projects?",
  "What are your hobbies?",
  "What games do you play?",
  "Are you open to new work?",
  "How do I contact you?",
];
