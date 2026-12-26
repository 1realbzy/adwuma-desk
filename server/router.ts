import { chatCompletionsRequestSchema } from "../src/schema/router";
import { corsHeaders } from "./origin";
import { checkRateLimit, clientIp } from "./rate-limit";

/** Free models that currently list tool calling on OpenRouter. */
export const DEFAULT_MODEL = "openrouter/free";

export const DEFAULT_FREE_MODELS = [
  DEFAULT_MODEL,
  "z-ai/glm-5.3:free",
  "prime-intellect/intellect-4:free",
  "nvidia/nemotron-3.5-lightning:free",
] as const;

const MAX_TOKENS = 1024;
const MAX_BODY_BYTES = 80_000;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export const ALLOWANCE_MESSAGE =
  "The free model on this site is not available right now. Add your own key in AI model settings to keep going. OpenRouter, Otari, OpenAI, Anthropic and a custom OpenAI-compatible URL are supported. Your key stays in this browser.";

export function publisherModelChain(): string[] {
  const override = process.env.OPENROUTER_MODEL?.trim() || process.env.ROUTER_MODEL?.trim() || "";
  if (override) {
    return [override];
  }
  return [...DEFAULT_FREE_MODELS];
}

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

async function discardBody(response: Response): Promise<void> {
  try {
    await response.arrayBuffer();
  } catch {
    // The next free model can still answer.
  }
}

export async function handleChatCompletions(request: Request): Promise<Response> {
  const models = publisherModelChain();
  const displayModel = models[0] ?? DEFAULT_MODEL;
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return allowanceResponse(true, displayModel, "That request is too large for the free router. Shorten it, or add your own key in AI model settings.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return allowanceResponse(false, displayModel, "The router could not read that request. Try again, or add your own key in AI model settings.");
  }

  const body = chatCompletionsRequestSchema.safeParse(parsed);
  if (!body.success) {
    return allowanceResponse(false, displayModel, "The router needs a chat messages list. Try again, or add your own key in AI model settings.");
  }

  const stream = body.data.stream !== false;
  const key = process.env.OPENROUTER_API_KEY?.trim() ?? "";
  if (!key) {
    return allowanceResponse(stream, displayModel);
  }

  const limit = checkRateLimit(clientIp(request), MAX_TOKENS);
  if (!limit.ok) {
    return allowanceResponse(stream, displayModel, limit.reason);
  }

  for (const model of models) {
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
          "HTTP-Referer": "https://adwuma-desk.apps.grok.bot",
          "X-Title": "Adwuma Desk",
        },
        body: JSON.stringify(outbound),
      });

      if (upstream.status === 401 || upstream.status === 403) {
        await discardBody(upstream);
        return allowanceResponse(
          stream,
          model,
          "The free model could not answer just now. Add your own key in AI model settings, or try again later.",
        );
      }

      if (upstream.ok && upstream.body) {
        const contentType = stream ? "text/event-stream; charset=utf-8" : "application/json; charset=utf-8";
        return new Response(upstream.body, {
          status: 200,
          headers: corsHeaders(contentType),
        });
      }

      await discardBody(upstream);
    } catch {
      // Try the next free model, then the HTTP 200 allowance message.
    }
  }

  return allowanceResponse(
    stream,
    displayModel,
    "The free model could not answer just now. Add your own key in AI model settings, or try again later.",
  );
}

export function modelsResponse(): Response {
  const models = publisherModelChain();
  return new Response(
    JSON.stringify({
      object: "list",
      data: models.map((id) => ({ id, object: "model" })),
    }),
    { status: 200, headers: corsHeaders("application/json; charset=utf-8") },
  );
}
