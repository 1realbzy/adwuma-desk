import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ALLOWANCE_MESSAGE,
  DEFAULT_FREE_MODELS,
  DEFAULT_MODEL,
  handleChatCompletions,
  modelsResponse,
  publisherModelChain,
} from "../server/router";
import { resetRateLimitForTests } from "../server/rate-limit";

afterEach(() => {
  resetRateLimitForTests();
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.OPENROUTER_MODEL;
  delete process.env.ROUTER_MODEL;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function chatRequest(stream: boolean): Request {
  return new Request("http://127.0.0.1:3000/router/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.0-flash-001",
      messages: [{ role: "user", content: "Hello" }],
      stream,
    }),
  });
}

describe("publisher-funded router", () => {
  it("defaults to OpenRouter free models when OPENROUTER_MODEL is unset", () => {
    expect(publisherModelChain()).toEqual([...DEFAULT_FREE_MODELS]);
    expect(DEFAULT_MODEL).toBe("openrouter/free");
  });

  it("uses OPENROUTER_MODEL when it is set", () => {
    process.env.OPENROUTER_MODEL = "z-ai/glm-5.3:free";
    expect(publisherModelChain()).toEqual(["z-ai/glm-5.3:free"]);
  });

  it("returns HTTP 200 with a helpful message when the key is not configured", async () => {
    const response = await handleChatCompletions(chatRequest(false));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { choices: Array<{ message: { content: string } }>; model: string };
    expect(body.choices[0]?.message.content).toBe(ALLOWANCE_MESSAGE);
    expect(body.model).toBe("openrouter/free");
  });

  it("never answers 402, 429 or 5xx for a missing key", async () => {
    const response = await handleChatCompletions(chatRequest(true));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("data:");
  });

  it("falls through 404 and 429 free models, then returns the successful free reply", async () => {
    process.env.OPENROUTER_API_KEY = "test-key";
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const payload = JSON.parse(String(init?.body ?? "{}")) as { model?: string };
      if (payload.model === "openrouter/free") {
        return new Response("missing", { status: 404 });
      }
      if (payload.model === "z-ai/glm-5.3:free") {
        return new Response("busy", { status: 429 });
      }
      return new Response(JSON.stringify({ id: "ok", model: payload.model, choices: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleChatCompletions(chatRequest(false));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { model: string };
    expect(body.model).toBe("prime-intellect/intellect-4:free");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const firstCall = fetchMock.mock.calls[0]?.[1];
    const firstBody = JSON.parse(String(firstCall?.body ?? "{}")) as { model?: string };
    expect(firstBody.model).toBe("openrouter/free");
  });

  it("returns HTTP 200 when every free model is rate limited or down", async () => {
    process.env.OPENROUTER_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("limited", { status: 429 })),
    );

    const response = await handleChatCompletions(chatRequest(false));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { choices: Array<{ message: { content: string } }> };
    expect(body.choices[0]?.message.content).toContain("free model");
  });

  it("lists the free model chain on /models", async () => {
    const response = modelsResponse();
    expect(response.status).toBe(200);
    const body = (await response.json()) as { data: Array<{ id: string }> };
    expect(body.data.map((item) => item.id)).toEqual([...DEFAULT_FREE_MODELS]);
  });
});
