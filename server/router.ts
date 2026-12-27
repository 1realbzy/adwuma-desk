import { chatCompletionsRequestSchema, type ChatCompletionsRequest } from "../src/schema/router";
import { checkRateLimit, clientIp } from "./rate-limit";
import { routerCallerAllowed, routerCorsHeaders } from "./router-session";

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

export const DEFAULT_GROQ_MODELS = [
  DEFAULT_GROQ_MODEL,
  "openai/gpt-oss-20b",
  "qwen/qwen3.8-27b",
] as const;

export const DEFAULT_OPENROUTER_MODEL = "openrouter/free";

export const DEFAULT_FREE_MODELS = [
  DEFAULT_OPENROUTER_MODEL,
  "z-ai/glm-5.3:free",
  "prime-intellect/intellect-4:free",
  "nvidia/nemotron-3.5-lightning:free",
] as const;

const MAX_TOKENS = 1024;
const MAX_BODY_BYTES = 80_000;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export const ALLOWANCE_MESSAGE =
  "The free model on this site is not available right now. Add your own key in AI model settings to keep going. Groq, OpenRouter, Otari, OpenAI, Anthropic and a custom OpenAI-compatible URL are supported. Your key stays in this browser.";

export function groqModelChain(): string[] {
  const override = process.env.GROQ_MODEL?.trim() || "";
  if (override) {
    return [override];
  }
  return [...DEFAULT_GROQ_MODELS];
}

export function openRouterModelChain(): string[] {
  const override = process.env.OPENROUTER_MODEL?.trim() || process.env.ROUTER_MODEL?.trim() || "";
  if (override) {
    return [override];
  }
  return [...DEFAULT_FREE_MODELS];
}

export function publisherModelChain(): string[] {
  if (process.env.GROQ_API_KEY?.trim()) {
    return groqModelChain();
  }
  if (process.env.OPENROUTER_API_KEY?.trim()) {
    return openRouterModelChain();
  }
  return groqModelChain();
}

function sseHeaders(request: Request): HeadersInit {
  return {
    ...routerCorsHeaders(request, "text/event-stream; charset=utf-8"),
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

export function allowanceResponse(
  request: Request,
  stream: boolean,
  model: string,
  message = ALLOWANCE_MESSAGE,
): Response {
  if (stream) {
    return new Response(streamBody(message, model), { status: 200, headers: sseHeaders(request) });
  }
  return new Response(JSON.stringify(completionPayload(message, model)), {
    status: 200,
    headers: routerCorsHeaders(request, "application/json; charset=utf-8"),
  });
}

export function optionsResponse(request: Request): Response {
  return new Response(null, { status: 204, headers: routerCorsHeaders(request, "text/plain; charset=utf-8") });
}

async function discardBody(response: Response): Promise<void> {
  try {
    await response.arrayBuffer();
  } catch {
    // The next free model can still answer.
  }
}

type UpstreamTarget = {
  url: string;
  key: string;
  models: string[];
  extraHeaders: Record<string, string>;
};

async function tryProvider(
  request: Request,
  target: UpstreamTarget,
  body: ChatCompletionsRequest,
  stream: boolean,
): Promise<Response | null> {
  for (const model of target.models) {
    const outbound = {
      model,
      messages: body.messages,
      stream,
      max_tokens: MAX_TOKENS,
      tools: body.tools,
      tool_choice: body.tool_choice,
    };

    try {
      const upstream = await fetch(target.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${target.key}`,
          ...target.extraHeaders,
        },
        body: JSON.stringify(outbound),
      });

      if (upstream.status === 401 || upstream.status === 403) {
        await discardBody(upstream);
        return null;
      }

      if (upstream.ok && upstream.body) {
        const contentType = stream ? "text/event-stream; charset=utf-8" : "application/json; charset=utf-8";
        return new Response(upstream.body, {
          status: 200,
          headers: routerCorsHeaders(request, contentType),
        });
      }

      await discardBody(upstream);
    } catch {
      // Try the next free model, then the next provider.
    }
  }
  return null;
}

export async function handleChatCompletions(request: Request): Promise<Response> {
  const models = publisherModelChain();
  const displayModel = models[0] ?? DEFAULT_GROQ_MODEL;
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return allowanceResponse(
      request,
      true,
      displayModel,
      "That request is too large for the free router. Shorten it, or add your own key in AI model settings.",
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return allowanceResponse(
      request,
      false,
      displayModel,
      "The router could not read that request. Try again, or add your own key in AI model settings.",
    );
  }

  const body = chatCompletionsRequestSchema.safeParse(parsed);
  if (!body.success) {
    return allowanceResponse(
      request,
      false,
      displayModel,
      "The router needs a chat messages list. Try again, or add your own key in AI model settings.",
    );
  }

  const stream = body.data.stream !== false;
  if (!(await routerCallerAllowed(request))) {
    return allowanceResponse(
      request,
      stream,
      displayModel,
      "This free model is available from Adwuma Desk. Open the site to continue, or add your own key in AI model settings.",
    );
  }

  const groqKey = process.env.GROQ_API_KEY?.trim() ?? "";
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim() ?? "";
  if (!groqKey && !openRouterKey) {
    return allowanceResponse(request, stream, displayModel);
  }

  const limit = checkRateLimit(clientIp(request), MAX_TOKENS);
  if (!limit.ok) {
    return allowanceResponse(request, stream, displayModel, limit.reason);
  }

  if (groqKey) {
    const groqReply = await tryProvider(
      request,
      { url: GROQ_URL, key: groqKey, models: groqModelChain(), extraHeaders: {} },
      body.data,
      stream,
    );
    if (groqReply) {
      return groqReply;
    }
  }

  if (openRouterKey) {
    const openRouterReply = await tryProvider(
      request,
      {
        url: OPENROUTER_URL,
        key: openRouterKey,
        models: openRouterModelChain(),
        extraHeaders: {
          "HTTP-Referer": "https://adwuma-desk.apps.grok.bot",
          "X-Title": "Adwuma Desk",
        },
      },
      body.data,
      stream,
    );
    if (openRouterReply) {
      return openRouterReply;
    }
  }

  return allowanceResponse(
    request,
    stream,
    displayModel,
    "The free model could not answer just now. Add your own key in AI model settings, or try again later.",
  );
}

export async function modelsResponse(request: Request): Promise<Response> {
  if (!(await routerCallerAllowed(request))) {
    return new Response(JSON.stringify({ error: "Open Adwuma Desk to list the free models." }), {
      status: 401,
      headers: routerCorsHeaders(request, "application/json; charset=utf-8"),
    });
  }
  const models = publisherModelChain();
  return new Response(
    JSON.stringify({
      object: "list",
      data: models.map((id) => ({ id, object: "model" })),
    }),
    { status: 200, headers: routerCorsHeaders(request, "application/json; charset=utf-8") },
  );
}
