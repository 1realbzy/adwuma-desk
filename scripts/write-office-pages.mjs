import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const offices = [
  {
    id: "orc",
    brand: "ORC Registrar desk",
    blurb: "Business name and company registration papers and published fees.",
    kicker: "Office of the Registrar of Companies",
  },
  {
    id: "gra",
    brand: "GRA TIN desk",
    blurb: "Organisational TIN after ORC registration.",
    kicker: "Ghana Revenue Authority",
  },
  {
    id: "assembly",
    brand: "District Assembly Permit desk",
    blurb: "Business Operating Permit papers. Fees differ by district.",
    kicker: "District Assembly",
  },
  {
    id: "ssnit",
    brand: "SSNIT employer desk",
    blurb: "Employer registration when the business has staff.",
    kicker: "Social Security and National Insurance Trust",
  },
];

function html(office) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="${office.brand}: ${office.blurb}">
    <title>${office.brand}</title>
    <meta property="og:title" content="Adwuma Desk">
    <meta property="og:image" content="/og.jpg">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="theme-color" content="#000000">
    <link rel="stylesheet" href="/styles.css">
    <script type="module" src="./site.bundle.js"></script>
  </head>
  <body class="office office-${office.id}">
    <a class="skip" href="#main">Skip to content</a>
    <header class="site-header">
      <a class="brand" href="./"><span class="brand-mark" aria-hidden="true"></span>${office.brand}</a>
      <nav aria-label="Related desks">
        <a href="/">Adwuma Desk</a>
        <a href="/offices/orc/"${office.id === "orc" ? ' aria-current="page"' : ""}>ORC</a>
        <a href="/offices/gra/"${office.id === "gra" ? ' aria-current="page"' : ""}>GRA</a>
        <a href="/offices/assembly/"${office.id === "assembly" ? ' aria-current="page"' : ""}>Assembly</a>
        <a href="/offices/ssnit/"${office.id === "ssnit" ? ' aria-current="page"' : ""}>SSNIT</a>
      </nav>
    </header>
    <main id="main">
      <p class="banner" id="office-notice">Demo office site. Not a live government service.</p>
      <section class="office-hero">
        <p class="kicker">${office.kicker}</p>
        <h1>${office.brand}</h1>
        <p class="lede">${office.blurb} Any other Open Agentic Web site can call this desk after the visitor agrees.</p>
        <p><a href="/">Back to Adwuma Desk</a></p>
      </section>

      <section id="assistant" class="assistant" aria-labelledby="assistant-heading">
        <div class="section-head">
          <div>
            <h2 id="assistant-heading">Ask this office</h2>
            <p>This site pays for the default model. You can add your own key in AI model settings.</p>
          </div>
        </div>
        <p id="assistant-status" role="status">Connecting the assistant… If this message stays, the assistant could not load. The published requirements below still work.</p>
        <div id="agent-app">
          <div data-ns-slot="header"></div>
          <div class="assistant-panels">
            <div data-ns-slot="chat"></div>
            <div data-ns-slot="agents"></div>
          </div>
          <div data-ns-slot="settings"></div>
        </div>
      </section>

      <section class="panel" aria-labelledby="fee-heading">
        <h2 id="fee-heading">Published fees</h2>
        <p>Amounts come from this office’s requirements file. Unconfirmed and conflicting fees stay marked.</p>
        <div id="fee-table" class="fee-grid"></div>
      </section>

      <section class="panel" aria-labelledby="req-heading">
        <h2 id="req-heading">Published requirements</h2>
        <ul id="requirement-list" class="req-grid"></ul>
        <p class="row"><button type="button" id="start-demo">Start a demo application</button></p>
      </section>
    </main>
    <footer class="site-footer">
      <p><a href="/">Back to Adwuma Desk</a> · <a href="./agent-manifest.json">agent-manifest.json</a> · <a href="./requirements.json">requirements.json</a></p>
    </footer>
    <dialog id="sandbox-dialog" aria-labelledby="sandbox-title">
      <h2 id="sandbox-title">Sandbox confirmation</h2>
      <p id="sandbox-copy">This is a demo window. Confirming does not file anything with a live government office or API.</p>
      <div class="row">
        <button type="button" id="sandbox-confirm">Yes, demo only</button>
        <button type="button" class="secondary" id="sandbox-decline">No</button>
      </div>
    </dialog>
  </body>
</html>
`;
}

const siteJs = `import { boot } from "./runtime/index.js";
import { showByokProviders } from "../../lib/ui/byok-providers.js";
import { mountOfficeApp } from "../../lib/ui/office-app.js";
import { confirmSandbox } from "../../lib/ui/sandbox.js";

const status = document.querySelector("#assistant-status");
const siteBase = new URL("./", import.meta.url).href;

await mountOfficeApp();

try {
  const booted = await boot("#agent-app", {
    originUrl: siteBase,
    sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
  });
  const defaultReview = booted.engine.onActionConfirm;
  booted.engine.onActionConfirm = async (items) => {
    const own = items.length === 1 && items[0].action === "start_demo_application";
    if (own) {
      return confirmSandbox("Sandbox confirmation: this starts a demo application on this office desk only. It does not call a live government API.");
    }
    return defaultReview(items);
  };
  showByokProviders();
  if (status) status.textContent = "Assistant connected. This site pays for the default model.";
} catch (error) {
  if (status) status.textContent = "The assistant could not load. The published requirements below still work.";
  console.error(error);
}
`;

const siteActions = `async function loadRequirements() {
  const response = await fetch("./requirements.json");
  return response.json();
}

function registerActions(actions) {
  actions.register({
    name: "get_requirements",
    description: "Read this office's published requirements, documents, steps and source links.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: loadRequirements,
  });
  actions.register({
    name: "get_fee_table",
    description: "Read this office's published fee items, including fees marked not confirmed or conflicting.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => {
      const requirements = await loadRequirements();
      return requirements.items.filter((item) => item.kind === "fee");
    },
  });
  actions.register({
    name: "start_demo_application",
    description: "Start a demo application on this office desk. The visitor must confirm. Nothing is filed with a live government API.",
    effect: "irreversible",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => ({
      ok: true,
      filed: false,
      notice: "Demo only. No live government API was called.",
    }),
  });
}

export { registerActions };
`;

const bridgeActions = `async function loadRequirements() {
  const response = await fetch("../requirements.json");
  return response.json();
}

function registerActions(actions) {
  actions.register({
    name: "get_requirements",
    description: "Read this office's published requirements.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: loadRequirements,
  });
  actions.register({
    name: "get_fee_table",
    description: "Read this office's published fee items.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => {
      const requirements = await loadRequirements();
      return requirements.items.filter((item) => item.kind === "fee");
    },
  });
}

export { registerActions };
`;

const bridgeHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex">
    <title>Action bridge</title>
    <script type="module" src="../runtime/action-bridge.js"></script>
  </head>
  <body></body>
</html>
`;

for (const office of offices) {
  const dir = path.join("public", "offices", office.id);
  await mkdir(path.join(dir, "bridge"), { recursive: true });
  await writeFile(path.join(dir, "index.html"), html(office));
  await writeFile(path.join(dir, "site.js"), siteJs);
  await writeFile(path.join(dir, "site-actions.js"), siteActions);
  await writeFile(path.join(dir, "bridge", "action-bridge.html"), bridgeHtml);
  await writeFile(path.join(dir, "bridge", "bridge-actions.js"), bridgeActions);
  await writeFile(
    path.join(dir, "bridge", "agent-manifest.json"),
    `${JSON.stringify({ networks: [{ name: office.id }], actions: { version: 1, module: "./bridge-actions.bundle.js" } }, null, 2)}\n`,
  );
}
console.log("wrote office pages");
