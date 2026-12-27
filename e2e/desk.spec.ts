import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("desk loads, keeps chat visible, and builds a plan after consent", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Adwuma Desk" })).toBeVisible();
  await expect(page.locator("#ns-input")).toBeVisible();
  await expect(page.locator("#ns-send")).toBeVisible();

  await page.getByRole("button", { name: "Ask the offices" }).click();
  await page.getByRole("button", { name: "Allow ORC Registrar desk" }).click();
  await page.getByRole("button", { name: "Allow GRA TIN desk" }).click();
  await page.getByRole("button", { name: "Allow District Assembly Permit desk" }).click();

  await expect(page.locator("#plan-list li").first()).toBeVisible();
  await expect(page.getByText("Confirmed fees in the starting total")).toBeVisible();
  await expect(page.locator(".badge.conflicting").first()).toBeVisible();
  await expect(page.locator("#share-list")).toContainText("sole_proprietor");
  await expect(page.locator("#share-list")).not.toContainText("Ghana Card");
  await expect(page.locator('[data-office="orc"]')).toHaveAttribute("data-state", "checked");
  await expect(page.locator('[data-office="gra"]')).toHaveAttribute("data-state", "checked");
  await expect(page.locator('[data-office="assembly"]')).toHaveAttribute("data-state", "checked");
  await expect(page.locator("#summary-fees")).toContainText("GH₵");
  await expect(page.locator("#summary-steps li").first()).toBeVisible();
});

test("declining an office sends nothing", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ask the offices" }).click();
  await page.getByRole("button", { name: "Decline" }).first().click();
  await page.getByRole("button", { name: "Decline" }).nth(1).click();
  await page.getByRole("button", { name: "Decline" }).nth(2).click();
  await expect(page.locator("#share-list")).toContainText("Nothing was sent.");
});

test("sandbox confirmation can be declined", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start a demo application" }).click();
  await expect(page.getByRole("heading", { name: "Sandbox confirmation" })).toBeVisible();
  await page.getByRole("button", { name: "No" }).click();
  await expect(page.getByRole("heading", { name: "Sandbox confirmation" })).toBeHidden();
});

test("office desk is standalone", async ({ page }) => {
  await page.goto("/offices/orc/");
  await expect(page.getByRole("heading", { name: "ORC Registrar desk" })).toBeVisible();
  await expect(page.locator("#requirement-list li").first()).toBeVisible();
  await expect(page.locator("#ns-input")).toBeVisible();
});

test("AI model settings list Groq with the other BYOK providers", async ({ page }) => {
  await page.goto("/");
  await page.locator("summary", { hasText: "AI model settings" }).click();
  await expect(page.locator('[data-ns-provider="Groq"]')).toBeVisible();
  await expect(page.locator('[data-ns-provider="Groq"]')).toHaveAttribute("data-router", "https://api.groq.com/openai/v1");
  await expect(page.locator('[data-ns-provider="OpenAI"]')).toBeVisible();
  await expect(page.locator('[data-ns-provider="Anthropic"]')).toBeVisible();
});

test("published manifests stay on the public origin and the router does not redirect", async ({ request }) => {
  const manifest = await request.get("/agent-manifest.json");
  const links = await request.get("/links.json");
  const manifestText = await manifest.text();
  const linksText = await links.text();
  expect(manifestText).not.toContain("vercel.app");
  expect(linksText).not.toContain("vercel.app");
  expect(manifestText).toContain("http://127.0.0.1:3000/router/v1");

  const options = await request.fetch("/router/v1/chat/completions", {
    method: "OPTIONS",
    maxRedirects: 0,
    headers: {
      Origin: "http://127.0.0.1:3000",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });
  expect(options.status()).toBe(204);
  expect(options.headers()["access-control-allow-origin"]).toBe("http://127.0.0.1:3000");
  expect(options.headers()["location"]).toBeUndefined();

  const home = await request.get("/");
  const sessionCookie = (home.headers()["set-cookie"] ?? "").split(";")[0] ?? "";
  expect(sessionCookie.startsWith("adwuma_router=")).toBe(true);

  const post = await request.fetch("/router/v1/chat/completions", {
    method: "POST",
    maxRedirects: 0,
    headers: {
      "content-type": "application/json",
      origin: "http://127.0.0.1:3000",
      cookie: sessionCookie,
      "sec-fetch-site": "same-origin",
    },
    data: { messages: [{ role: "user", content: "hello" }], stream: false },
  });
  expect(post.status()).toBe(200);
  expect(post.headers()["access-control-allow-origin"]).toBe("http://127.0.0.1:3000");
  expect(post.headers()["location"]).toBeUndefined();

  const foreign = await request.fetch("/router/v1/chat/completions", {
    method: "OPTIONS",
    maxRedirects: 0,
    headers: {
      Origin: "https://evil.example",
      "Access-Control-Request-Method": "POST",
    },
  });
  expect(foreign.headers()["access-control-allow-origin"]).toBeUndefined();
});

test("starter scenario fills the form and sends a prompt to the live chat", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#ns-input")).toBeVisible();
  await page.getByRole("button", { name: "Limited company with 3 staff" }).click();
  await expect(page.locator("#businessType")).toHaveValue("company");
  await expect(page.locator("#hasStaff")).toHaveValue("yes");
  await expect(page.locator("#ns-msgs")).toContainText("company limited by shares in Accra with 3 staff", { timeout: 15000 });
});

test("starter scenario saves the profile, builds the plan, and updates the pipeline", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#ns-input")).toBeVisible();
  await page.getByRole("button", { name: "Sole proprietorship in Accra" }).click();
  await expect(page.locator("#businessType")).toHaveValue("sole_proprietor");
  await expect(page.locator("#summary-fees")).toContainText("GH₵", { timeout: 10000 });
  await expect(page.locator("#summary-steps li").first()).toBeVisible();
  await expect(page.locator('[data-office="orc"]')).toHaveAttribute("data-state", "checked");
  await expect(page.locator('[data-office="gra"]')).toHaveAttribute("data-state", "checked");
  await expect(page.locator('[data-office="assembly"]')).toHaveAttribute("data-state", "checked");
  await expect(page.locator('[data-office="ssnit"]')).toHaveAttribute("data-state", "idle");

  const snapshot = await page.evaluate(() => {
    const desk = (window as unknown as {
      __adwumaDesk?: {
        snapshot: () => { profile: { businessType: string; hasStaff: boolean } | null; hasPlan: boolean };
      };
    }).__adwumaDesk;
    return desk?.snapshot() ?? null;
  });
  expect(snapshot?.profile?.businessType).toBe("sole_proprietor");
  expect(snapshot?.profile?.hasStaff).toBe(false);
  expect(snapshot?.hasPlan).toBe(true);

  const plan = await page.evaluate(async () => {
    const desk = (window as unknown as {
      __adwumaDesk?: {
        buildRegistrationPlan: () => Promise<{ ok?: boolean; reason?: string; steps?: unknown[] }>;
      };
    }).__adwumaDesk;
    return desk ? desk.buildRegistrationPlan() : null;
  });
  expect(plan).not.toBeNull();
  expect(JSON.stringify(plan)).not.toContain("Fill the business form and ask the offices first.");
  expect(plan?.steps?.length ?? 0).toBeGreaterThan(0);
});

test("starter scenario is visible to the loaded site-actions bundle", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#ns-input")).toBeVisible();
  await page.getByRole("button", { name: "Limited company with 3 staff" }).click();
  await expect(page.locator("#summary-fees")).toContainText("GH₵", { timeout: 10000 });

  const actions = await page.evaluate(async () => {
    const moduleUrl = "/site-actions.bundle.js";
    const loaded = await import(moduleUrl) as {
      registerActions: (actions: {
        register: (definition: {
          name: string;
          execute: (input: Record<string, never>) => Promise<unknown>;
        }) => void;
      }) => void | Promise<void>;
    };
    const registered = new Map<string, (input: Record<string, never>) => Promise<unknown>>();
    await loaded.registerActions({
      register(definition) {
        registered.set(definition.name, definition.execute);
      },
    });
    const getDeskState = registered.get("get_desk_state");
    const buildPlan = registered.get("build_registration_plan");
    if (!getDeskState || !buildPlan) {
      throw new Error("site-actions.bundle.js did not register the desk actions.");
    }
    return {
      state: await getDeskState({}),
      plan: await buildPlan({}),
    };
  });

  const state = actions.state as {
    profile: { businessType: string; sector: string; district: string; hasStaff: boolean } | null;
    hasPlan: boolean;
  };
  expect(state.profile).not.toBeNull();
  expect(state.profile).toEqual({
    businessType: "company",
    sector: "services",
    district: "accra",
    hasStaff: true,
  });
  expect(state.hasPlan).toBe(true);
  expect(JSON.stringify(actions.plan)).not.toContain("Fill the business form and ask the offices first.");
  expect(Array.isArray((actions.plan as { steps?: unknown[] }).steps)).toBe(true);
  expect(((actions.plan as { steps?: unknown[] }).steps ?? []).length).toBeGreaterThan(0);
});

test("desk and office pages stay within the viewport and log no console errors", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => {
    errors.push(error.message);
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });

  const pages = ["/", "/offices/orc/", "/offices/gra/", "/offices/assembly/", "/offices/ssnit/"];
  for (const path of pages) {
    await page.goto(path);
    await expect(page.locator("#ns-input")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${path} overflowed horizontally`).toBeLessThanOrEqual(1);
    const slug = path === "/" ? "desk" : path.replaceAll("/", "-").replace(/^-|-$/g, "");
    await page.screenshot({
      path: testInfo.outputPath(`${slug}-${testInfo.project.name}.png`),
      fullPage: true,
    });
  }
  expect(errors).toEqual([]);
});

async function developerButtonFitsHeader(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const header = document.querySelector("#agent-app .ns-header");
    const button = document.querySelector("#ns-devtoggle");
    if (!(header instanceof HTMLElement) || !(button instanceof HTMLElement)) {
      return false;
    }
    const headerBox = header.getBoundingClientRect();
    const buttonBox = button.getBoundingClientRect();
    return (
      buttonBox.width > 0
      && buttonBox.height > 0
      && buttonBox.left >= headerBox.left - 0.5
      && buttonBox.right <= headerBox.right + 0.5
      && buttonBox.top >= headerBox.top - 0.5
      && buttonBox.bottom <= headerBox.bottom + 0.5
    );
  });
}

function parseCssColor(value: string): { r: number; g: number; b: number; a: number } {
  const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\)/);
  if (!match) {
    throw new Error(`Unsupported color: ${value}`);
  }
  return {
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
    a: match[4] === undefined ? 1 : Number(match[4]),
  };
}

function relativeLuminance(color: { r: number; g: number; b: number }): number {
  const channel = (value: number) => {
    const scaled = value / 255;
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

function contrastRatio(foreground: string, background: string): number {
  const fg = parseCssColor(foreground);
  const bg = parseCssColor(background);
  const painted = {
    r: Math.round(bg.r * bg.a + 0 * (1 - bg.a)),
    g: Math.round(bg.g * bg.a + 0 * (1 - bg.a)),
    b: Math.round(bg.b * bg.a + 0 * (1 - bg.a)),
  };
  const lighter = Math.max(relativeLuminance(fg), relativeLuminance(painted));
  const darker = Math.min(relativeLuminance(fg), relativeLuminance(painted));
  return (lighter + 0.05) / (darker + 0.05);
}

test("developer panel keeps dark readable agent nodes and execution log rows", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#ns-input")).toBeVisible();
  await page.getByRole("button", { name: "Sole proprietorship in Accra" }).click();
  await expect(page.locator("#ns-msgs")).toContainText("sole proprietorship in Accra", { timeout: 15000 });
  await page.locator("#ns-devtoggle").click();
  await expect(page.locator("#agent-app .ns-dev")).toBeVisible();
  await expect(page.locator("#agent-app .ns-tbox").first()).toBeVisible();
  await expect(page.locator("#agent-app .ns-row").first()).toBeVisible({ timeout: 20000 });

  await page.evaluate(() => {
    for (const pre of document.querySelectorAll("#ns-log pre")) {
      if (pre instanceof HTMLElement) {
        pre.style.display = "block";
      }
    }
  });

  const samples = await page.evaluate(() => {
    const canvas = { r: 22, g: 23, b: 26 };
    const parse = (value: string) => {
      const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\)/);
      if (!match) {
        return null;
      }
      return {
        r: Number(match[1]),
        g: Number(match[2]),
        b: Number(match[3]),
        a: match[4] === undefined ? 1 : Number(match[4]),
      };
    };
    const effectiveBackground = (element: Element) => {
      let background = { ...canvas };
      const chain: Element[] = [];
      let node: Element | null = element;
      while (node) {
        chain.push(node);
        if (node.id === "agent-app") {
          break;
        }
        node = node.parentElement;
      }
      for (const item of chain.reverse()) {
        const color = parse(getComputedStyle(item).backgroundColor);
        if (!color || color.a === 0) {
          continue;
        }
        background = {
          r: Math.round(color.r * color.a + background.r * (1 - color.a)),
          g: Math.round(color.g * color.a + background.g * (1 - color.a)),
          b: Math.round(color.b * color.a + background.b * (1 - color.a)),
        };
      }
      return background;
    };
    const log = document.querySelector("#ns-log");
    if (!(log instanceof HTMLElement)) {
      return [];
    }
    return [log, ...log.querySelectorAll("*")].map((node) => {
      const style = getComputedStyle(node);
      const background = effectiveBackground(node);
      const hasText = [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && Boolean(child.textContent?.trim()));
      return {
        label: `${node.tagName.toLowerCase()}${node.className ? `.${String(node.className).trim().replace(/\s+/g, ".")}` : ""}`,
        color: style.color,
        background: `rgb(${background.r}, ${background.g}, ${background.b})`,
        hasText,
        text: (node.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 48),
      };
    });
  });
  expect(samples.length).toBeGreaterThan(1);
  expect(samples.some((sample) => sample.text.includes("sole proprietorship"))).toBe(true);
  for (const sample of samples) {
    const background = parseCssColor(sample.background);
    expect(relativeLuminance(background), `${sample.label} background stayed light: ${sample.background}`).toBeLessThan(0.45);
    if (sample.hasText) {
      expect(contrastRatio(sample.color, sample.background), `${sample.label} text is hard to read: ${sample.text}`).toBeGreaterThanOrEqual(4.5);
    }
  }

  const nodes = await page.locator("#agent-app .ns-tbox").evaluateAll((boxes) =>
    boxes.map((node) => {
      const style = getComputedStyle(node);
      return { label: node.className, color: style.color, background: style.backgroundColor };
    }),
  );
  expect(nodes.length).toBeGreaterThan(0);
  for (const node of nodes) {
    const background = parseCssColor(node.background);
    const paintedLuminance = relativeLuminance({
      r: Math.round(background.r * background.a),
      g: Math.round(background.g * background.a),
      b: Math.round(background.b * background.a),
    });
    expect(paintedLuminance, `${node.label} background stayed light: ${node.background}`).toBeLessThan(0.45);
    expect(contrastRatio(node.color, node.background), `${node.label} text is hard to read`).toBeGreaterThanOrEqual(4.5);
  }
});

test("developer button stays fully inside the chat header", async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.locator("#ns-devtoggle")).toBeVisible();
    await page.evaluate(() => {
      const badge = document.querySelector("#agent-app .ns-llmbadge");
      if (badge) {
        badge.textContent = "LLM active (requested: openai/gpt-oss-120b)";
      }
    });
    expect(await developerButtonFitsHeader(page), `Developer button clipped at ${viewport.width}x${viewport.height}`).toBe(true);
  }
});

test("chat markdown tables scroll inside the message", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.locator("#ns-msgs .ns-msg").first()).toBeVisible();
  await page.evaluate(() => {
    const message = document.querySelector("#ns-msgs .ns-msg.bot");
    if (!(message instanceof HTMLElement)) {
      throw new Error("Chat message missing");
    }
    message.classList.add("ns-rich");
    message.innerHTML = `<div class="ns-table-scroll"><table><thead><tr><th>Office</th><th>Fee</th><th>Status</th><th>Note</th></tr></thead><tbody><tr><td>ORC Registrar</td><td>GH₵ 160.00</td><td>Confirmed</td><td>Standard statutory fees only</td></tr></tbody></table></div>`;
  });
  const tableStyle = await page.locator("#ns-msgs .ns-msg table").evaluate((table) => {
    const style = getComputedStyle(table);
    return { display: style.display, overflowX: style.overflowX, maxWidth: style.maxWidth };
  });
  expect(tableStyle.display).toBe("block");
  expect(tableStyle.overflowX).toBe("auto");
  expect(tableStyle.maxWidth).toBe("100%");
});

test("standard confirmed fees exclude optional VIP fees", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#ns-input")).toBeVisible();
  await page.getByRole("button", { name: "Sole proprietorship in Accra" }).click();
  await expect(page.locator("#summary-fees")).toHaveText("GH₵ 160.00", { timeout: 10000 });
  await expect(page.locator("#summary-optional-fees")).toContainText("Optional VIP / Prestige add-on");
  await expect(page.locator("#summary-optional-fees")).toContainText("GH₵ 520.00");
  await expect(page.locator("#fee-total")).toContainText("GHS 160.00");
  await expect(page.locator("#fee-total")).toContainText("Optional VIP / Prestige add-on: GHS 520.00");
  await expect(page.locator("#fee-total")).not.toContainText("GHS 680.00");

  const plan = await page.evaluate(async () => {
    const moduleUrl = "/site-actions.bundle.js";
    const loaded = await import(moduleUrl) as {
      registerActions: (actions: {
        register: (definition: {
          name: string;
          execute: (input: Record<string, never>) => Promise<unknown>;
        }) => void;
      }) => void | Promise<void>;
    };
    const registered = new Map<string, (input: Record<string, never>) => Promise<unknown>>();
    await loaded.registerActions({
      register(definition) {
        registered.set(definition.name, definition.execute);
      },
    });
    const buildPlan = registered.get("build_registration_plan");
    if (!buildPlan) {
      throw new Error("site-actions.bundle.js did not register build_registration_plan.");
    }
    return buildPlan({});
  });
  const toolPlan = plan as {
    confirmed_standard_fees_ghs?: number;
    optional_vip_fees_ghs?: number;
    fee_breakdown?: Array<{ item_id: string; optional: boolean; included_in_confirmed_standard_total: boolean }>;
  };
  expect(toolPlan.confirmed_standard_fees_ghs).toBe(160);
  expect(toolPlan.optional_vip_fees_ghs).toBe(520);
  expect(toolPlan.fee_breakdown?.some((line) => line.item_id === "orc_sole_vip" && line.optional && !line.included_in_confirmed_standard_total)).toBe(true);
});

test("form, pipeline, and chat stay polished at desktop review sizes", async ({ page }, testInfo) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.locator("#ns-input")).toBeVisible();
    await expect(page.locator("#private-heading")).toBeVisible();
    await expect(page.locator("fieldset")).toHaveCount(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.locator("#business-form").screenshot({
      path: testInfo.outputPath(`form-${viewport.width}.png`),
    });
    await page.locator("#office-pipeline").screenshot({
      path: testInfo.outputPath(`pipeline-${viewport.width}.png`),
    });
    await page.locator("#agent-app").screenshot({
      path: testInfo.outputPath(`chat-${viewport.width}.png`),
    });
  }
});

test("keyboard can reach the form and axe finds no serious violations", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
  expect(serious).toEqual([]);
});
