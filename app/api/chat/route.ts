import { getPortfolioChatReply } from "@/lib/chatbot/getReply";
import {
  checkServerRateLimit,
  getClientIdFromRequest,
} from "@/lib/chatbot/rateLimit";

export const runtime = "nodejs";

type ChatRequestBody = {
  message?: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
};

export async function POST(request: Request) {
  try {
    const clientId = getClientIdFromRequest(request);
    const rateLimit = checkServerRateLimit(clientId);

    if (!rateLimit.allowed) {
      return Response.json(
        { error: rateLimit.message ?? "Too many requests." },
        {
          status: 429,
          headers: rateLimit.retryAfterMs
            ? { "Retry-After": String(Math.ceil(rateLimit.retryAfterMs / 1000)) }
            : undefined,
        },
      );
    }

    const body = (await request.json().catch(() => null)) as ChatRequestBody | null;
    if (!body) {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!message) {
      return Response.json(
        { error: "Message is required." },
        { status: 400 },
      );
    }

    if (message.length > 2000) {
      return Response.json(
        { error: "Message is too long." },
        { status: 400 },
      );
    }

    const history = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .filter(
          (entry) =>
            entry &&
            (entry.role === "user" || entry.role === "assistant") &&
            typeof entry.content === "string",
        )
          .map(({ role, content }) => ({ role, content: content.slice(0, 2000) }))
      : [];

    const reply = await getPortfolioChatReply(message, history);

    return Response.json({ reply });
  } catch (error) {
    console.error("POST /api/chat error:", error);
    return Response.json(
      { error: "Unable to process your message. Please try again." },
      { status: 500 },
    );
  }
}
