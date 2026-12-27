import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ALLOWANCE_MESSAGE,
  DEFAULT_FREE_MODELS,
  DEFAULT_GROQ_MODEL,
  DEFAULT_GROQ_MODELS,
  handleChatCompletions,
  modelsResponse,
  publisherModelChain,
} from "../server/router";
import { resetRateLimitForTests } from "../server/rate-limit";
import { issueRouterSession, ROUTER_SESSION_COOKIE } from "../server/router-session";

afterEach(() => {
  resetRateLimitForTests();
  delete process.env.GROQ_API_KEY;
  delete process.env.GROQ_MODEL;
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.OPENROUTER_MODEL;
  delete process.env.ROUTER_MODEL;
  delete process.env.ROUTER_SESSION_SECRET;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function chatRequest(stream: boolean, extraHeaders: Record<string, string> = {}): Promise<Request> {
  const token = await issueRouterSession();
  return new Request("http://127.0.0.1:3000/router/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://127.0.0.1:3000",
      "Sec-Fetch-Site": "same-origin",
      Cookie: `${ROUTER_SESSION_COOKIE}=${token}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model: "google/gemini-2.0-flash-001",
      messages: [{ role: "user", content: "Hello" }],
      stream,
    }),
  });
}

describe("publisher-funded router", () => {
  it("defaults to Groq free-tier models when no key is configured", () => {
    expect(publisherModelChain()).toEqual([...DEFAULT_GROQ_MODELS]);
    expect(DEFAULT_GROQ_MODEL).toBe("openai/gpt-oss-120b");
  });

  it("uses GROQ_MODEL when Groq is the active provider", () => {
    process.env.GROQ_API_KEY = "gsk_test";
    process.env.GROQ_MODEL = "openai/gpt-oss-20b";
    expect(publisherModelChain()).toEqual(["openai/gpt-oss-20b"]);
  });

  it("returns HTTP 200 with a helpful message when no publisher key is configured", async () => {
    const response = await handleChatCompletions(await chatRequest(false));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { choices: Array<{ message: { content: string } }>; model: string };
    expect(body.choices[0]?.message.content).toBe(ALLOWANCE_MESSAGE);
    expect(body.model).toBe("openai/gpt-oss-120b");
  });

  it("never answers 402, 429 or 5xx for a missing key", async () => {
    const response = await handleChatCompletions(await chatRequest(true));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("data:");
  });

  it("does not call a provider when the caller has no site session", async () => {
    process.env.GROQ_API_KEY = "gsk_test";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleChatCompletions(
      new Request("http://127.0.0.1:3000/router/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: "Hello" }],
          stream: false,
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
    const body = (await response.json()) as { choices: Array<{ message: { content: string } }> };
    expect(body.choices[0]?.message.content).toContain("Adwuma Desk");
  });

  it("does not call a provider for a cross-site browser request", async () => {
    process.env.GROQ_API_KEY = "gsk_test";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleChatCompletions(
      await chatRequest(false, {
        Origin: "https://evil.example",
        "Sec-Fetch-Site": "cross-site",
      }),
    );

    expect(response.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("calls Groq first and falls through 404 and 429 to the next Groq model", async () => {
    process.env.GROQ_API_KEY = "gsk_test";
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
      const payload = JSON.parse(String(init?.body ?? "{}")) as { model?: string };
      if (payload.model === "openai/gpt-oss-120b") {
        return new Response("missing", { status: 404 });
      }
      if (payload.model === "openai/gpt-oss-20b") {
        return new Response("busy", { status: 429 });
      }
      return new Response(JSON.stringify({ id: "ok", model: payload.model, choices: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleChatCompletions(await chatRequest(false));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { model: string };
    expect(body.model).toBe("qwen/qwen3.8-27b");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("falls back to OpenRouter when every Groq model fails", async () => {
    process.env.GROQ_API_KEY = "gsk_test";
    process.env.OPENROUTER_API_KEY = "or_test";
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const payload = JSON.parse(String(init?.body ?? "{}")) as { model?: string };
      if (url.includes("api.groq.com")) {
        return new Response("down", { status: 503 });
      }
      return new Response(JSON.stringify({ id: "ok", model: payload.model, choices: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleChatCompletions(await chatRequest(false));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { model: string };
    expect(body.model).toBe("openrouter/free");
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes("openrouter.ai"))).toBe(true);
  });

  it("uses OpenRouter when GROQ_API_KEY is not set", async () => {
    process.env.OPENROUTER_API_KEY = "or_test";
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
      const payload = JSON.parse(String(init?.body ?? "{}")) as { model?: string };
      return new Response(JSON.stringify({ id: "ok", model: payload.model, choices: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleChatCompletions(await chatRequest(false));
    expect(response.status).toBe(200);
    expect(publisherModelChain()).toEqual([...DEFAULT_FREE_MODELS]);
  });

  it("returns HTTP 200 when every configured free model is rate limited or down", async () => {
    process.env.GROQ_API_KEY = "gsk_test";
    process.env.OPENROUTER_API_KEY = "or_test";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("limited", { status: 429 })),
    );

    const response = await handleChatCompletions(await chatRequest(false));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { choices: Array<{ message: { content: string } }> };
    expect(body.choices[0]?.message.content).toContain("free model");
  });

  it("lists the Groq model chain on /models for a site session", async () => {
    const token = await issueRouterSession();
    const response = await modelsResponse(
      new Request("http://127.0.0.1:3000/router/v1/models", {
        headers: {
          Origin: "http://127.0.0.1:3000",
          "Sec-Fetch-Site": "same-origin",
          Cookie: `${ROUTER_SESSION_COOKIE}=${token}`,
        },
      }),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { data: Array<{ id: string }> };
    expect(body.data.map((item) => item.id)).toEqual([...DEFAULT_GROQ_MODELS]);
  });
});
