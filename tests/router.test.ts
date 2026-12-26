import { afterEach, describe, expect, it } from "vitest";
import { ALLOWANCE_MESSAGE, handleChatCompletions } from "../server/router";
import { resetRateLimitForTests } from "../server/rate-limit";

afterEach(() => {
  resetRateLimitForTests();
  delete process.env.OPENROUTER_API_KEY;
});

describe("publisher-funded router", () => {
  it("returns HTTP 200 with a helpful message when the key is not configured", async () => {
    const request = new Request("http://127.0.0.1:3000/router/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.0-flash-001",
        messages: [{ role: "user", content: "Hello" }],
        stream: false,
      }),
    });
    const response = await handleChatCompletions(request);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { choices: Array<{ message: { content: string } }> };
    expect(body.choices[0]?.message.content).toBe(ALLOWANCE_MESSAGE);
  });

  it("never answers 402, 429 or 5xx for a missing key", async () => {
    const request = new Request("http://127.0.0.1:3000/router/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "Hi" }], stream: true }),
    });
    const response = await handleChatCompletions(request);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("data:");
  });
});
