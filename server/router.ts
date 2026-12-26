import { chatCompletionsRequestSchema } from "../src/schema/router";
import { corsHeaders } from "./origin";
import { checkRateLimit, clientIp } from "./rate-limit";

const DEFAULT_MODEL = "google/gemini-2.0-flash-001";
const MAX_TOKENS = 1024;
const MAX_BODY_BYTES = 80_000;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export const ALLOWANCE_MESSAGE =
  "The free model on this site is not available right now. Add your own key in AI model settings to keep going. OpenRouter, Otari, OpenAI, Anthropic and a custom OpenAI-compatible URL are supported. Your key stays in this browser.";

function sseHeaders(): HeadersInit {
  return {
    ...corsHeaders("text/event-stream; charset=utf-8"),
    "Cache-Control": "no-cache, no-transform",
  };
}

function completionPayload(content: string, model: string): Record<string, unknown> {
  return {
    id: "adwuma-router",
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [
      {
        index: 0,
        message: { role: "assistant", content },
        finish_reason: "stop",
      },
    ],
  };
}

function streamBody(content: string, model: string): string {
  const chunk = {
    id: "adwuma-router",
    object: "chat.completion.chunk",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [{ index: 0, delta: { role: "assistant", content }, finish_reason: null }],
  };
  const done = {
    id: "adwuma-router",
    object: "chat.completion.chunk",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
  };
  return `data: ${JSON.stringify(chunk)}\n\ndata: ${JSON.stringify(done)}\n\ndata: [DONE]\n\n`;
}

export function allowanceResponse(stream: boolean, model: string, message = ALLOWANCE_MESSAGE): Response {
  if (stream) {
    return new Response(streamBody(message, model), { status: 200, headers: sseHeaders() });
  }
  return new Response(JSON.stringify(completionPayload(message, model)), {
    status: 200,
    headers: corsHeaders("application/json; charset=utf-8"),
  });
}

export function optionsResponse(): Response {
  return new Response(null, { status: 204, headers: corsHeaders("text/plain; charset=utf-8") });
}

export async function handleChatCompletions(request: Request): Promise<Response> {
  const model = process.env.ROUTER_MODEL?.trim() || DEFAULT_MODEL;
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return allowanceResponse(true, model, "That request is too large for the free router. Shorten it, or add your own key in AI model settings.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return allowanceResponse(false, model, "The router could not read that request. Try again, or add your own key in AI model settings.");
  }

  const body = chatCompletionsRequestSchema.safeParse(parsed);
  if (!body.success) {
    return allowanceResponse(false, model, "The router needs a chat messages list. Try again, or add your own key in AI model settings.");
  }

  const stream = body.data.stream !== false;
  const key = process.env.OPENROUTER_API_KEY?.trim() ?? "";
  if (!key) {
    return allowanceResponse(stream, model);
  }

  const limit = checkRateLimit(clientIp(request), MAX_TOKENS);
  if (!limit.ok) {
    return allowanceResponse(stream, model, limit.reason);
  }

  const outbound = {
    model,
    messages: body.data.messages,
    stream,
    max_tokens: MAX_TOKENS,
    tools: body.data.tools,
    tool_choice: body.data.tool_choice,
  };

  try {
    const upstream = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        "HTTP-Referer": "https://adwuma-desk.local",
        "X-Title": "Adwuma Desk",
      },
      body: JSON.stringify(outbound),
    });

    if (!upstream.ok || !upstream.body) {
      return allowanceResponse(
        stream,
        model,
        "The free model could not answer just now. Add your own key in AI model settings, or try again later.",
      );
    }

    const contentType = stream ? "text/event-stream; charset=utf-8" : "application/json; charset=utf-8";
    return new Response(upstream.body, {
      status: 200,
      headers: corsHeaders(contentType),
    });
  } catch {
    return allowanceResponse(
      stream,
      model,
      "The free model could not be reached. Add your own key in AI model settings, or try again later.",
    );
  }
}

export function modelsResponse(): Response {
  const model = process.env.ROUTER_MODEL?.trim() || DEFAULT_MODEL;
  return new Response(
    JSON.stringify({
      object: "list",
      data: [{ id: model, object: "model" }],
    }),
    { status: 200, headers: corsHeaders("application/json; charset=utf-8") },
  );
}
