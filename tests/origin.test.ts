import { afterEach, describe, expect, it } from "vitest";
import { rewriteOrigin, requestOrigin } from "../server/origin";
import { serveAgentFile } from "../server/agent-files";

afterEach(() => {
  delete process.env.PUBLIC_ORIGIN;
});

describe("public origin resolution", () => {
  it("keeps localhost and 127.0.0.1 for local requests", () => {
    const local = new Request("http://127.0.0.1:3000/agent-manifest.json", {
      headers: { host: "127.0.0.1:3000" },
    });
    expect(requestOrigin(local)).toBe("http://127.0.0.1:3000");

    const loopback = new Request("http://localhost:3000/agent-manifest.json", {
      headers: { host: "localhost:3000" },
    });
    expect(requestOrigin(loopback)).toBe("http://localhost:3000");
  });

  it("uses the public forwarded host when it is not a vercel.app deployment", () => {
    const request = new Request("https://adwuma-desk-apps-grok-9gz83w5o9-cursor-user52884412-aa1qksdx.vercel.app/agent-manifest.json", {
      headers: {
        host: "adwuma-desk-apps-grok-9gz83w5o9-cursor-user52884412-aa1qksdx.vercel.app",
        "x-forwarded-host": "adwuma-desk.apps.grok.bot",
        "x-forwarded-proto": "https",
      },
    });
    expect(requestOrigin(request)).toBe("https://adwuma-desk.apps.grok.bot");
  });

  it("never advertises a vercel.app host", async () => {
    const request = new Request("https://adwuma-desk-apps-grok-9gz83w5o9-cursor-user52884412-aa1qksdx.vercel.app/agent-manifest.json", {
      headers: {
        host: "adwuma-desk-apps-grok-9gz83w5o9-cursor-user52884412-aa1qksdx.vercel.app",
        "x-forwarded-host": "adwuma-desk-apps-grok-9gz83w5o9-cursor-user52884412-aa1qksdx.vercel.app",
        "x-forwarded-proto": "https",
      },
    });
    const origin = requestOrigin(request);
    expect(origin).toBe("https://adwuma-desk.apps.grok.bot");
    expect(origin).not.toContain("vercel.app");

    const manifest = await serveAgentFile(request, "agent-manifest.json");
    const links = await serveAgentFile(request, "links.json");
    const manifestText = await manifest.text();
    const linksText = await links.text();
    expect(manifestText).not.toContain("vercel.app");
    expect(linksText).not.toContain("vercel.app");
    expect(manifestText).toContain("https://adwuma-desk.apps.grok.bot/router/v1");
    expect(linksText).toContain("https://adwuma-desk.apps.grok.bot/offices/orc/orc_registrar");
  });

  it("does not treat a Vercel host as local just because the internal URL is loopback", () => {
    const request = new Request("http://localhost:3000/agent-manifest.json", {
      headers: {
        host: "preview.vercel.app",
        "x-forwarded-host": "preview.vercel.app",
        "x-forwarded-proto": "https",
      },
    });
    expect(requestOrigin(request)).toBe("https://adwuma-desk.apps.grok.bot");
  });

  it("honors PUBLIC_ORIGIN when the request host is a Vercel deployment", () => {
    process.env.PUBLIC_ORIGIN = "https://example.grok.bot";
    const request = new Request("https://preview.vercel.app/links.json", {
      headers: { host: "preview.vercel.app" },
    });
    expect(requestOrigin(request)).toBe("https://example.grok.bot");
    expect(rewriteOrigin("__ORIGIN__/router/v1", requestOrigin(request))).toBe("https://example.grok.bot/router/v1");
  });
});
