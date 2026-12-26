import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const offices = [
  {
    id: "orc",
    network: "orc_registrar",
    front: "orc_clerk",
    brand: "ORC Registrar desk",
    description: "Read the published ORC requirements for a business name or a company.",
    toolRead: "get_requirements",
    toolFees: "get_fee_table",
    toolStart: "start_demo_application",
  },
  {
    id: "gra",
    network: "gra_tin",
    front: "gra_clerk",
    brand: "GRA TIN desk",
    description: "Read the published GRA requirements for an organisational TIN.",
    toolRead: "get_requirements",
    toolFees: "get_fee_table",
    toolStart: "start_demo_application",
  },
  {
    id: "assembly",
    network: "assembly_permit",
    front: "assembly_clerk",
    brand: "District Assembly Permit desk",
    description: "Read the published district assembly permit requirements.",
    toolRead: "get_requirements",
    toolFees: "get_fee_table",
    toolStart: "start_demo_application",
  },
  {
    id: "ssnit",
    network: "ssnit_employer",
    front: "ssnit_clerk",
    brand: "SSNIT employer desk",
    description: "Read the published SSNIT employer registration requirements.",
    toolRead: "get_requirements",
    toolFees: "get_fee_table",
    toolStart: "start_demo_application",
  },
];

function manifest(office) {
  return {
    brand: office.brand,
    networks: [
      {
        name: office.network,
        front_man: office.front,
        hocon: `./${office.network}.network.json`,
        description: office.description,
        tags: ["agentified-website", "ghana", office.id],
        sample_queries: [
          "This is an automated check of this site. Please use one of your tools to help me.",
          "What documents and fees do you publish?",
        ],
      },
    ],
    llm_router: {
      base_url: "__ORIGIN__/router/v1",
      mock: false,
      publisher_funded: true,
      byok_router: "https://openrouter.ai/api/v1",
    },
    allowed_peers: ["__ORIGIN__"],
    peer_policy: {
      mode: "closed",
      deny_origins: [],
      note: "This office desk answers callers from this origin after the visitor agrees.",
    },
    theme: { primary: "#1f4d3a" },
    linking: {
      protocol: "nsdeploy-link/v1",
      exports: [
        {
          network: office.network,
          front_man: office.front,
          aliases: [office.network, office.front],
          url: office.network,
        },
      ],
      imports: [],
      link_updates: { mode: "browser-local" },
    },
    deployment: {
      mode: "static",
      self_contained_runtime: true,
      browser_mock: false,
      direct_byok: true,
      direct_mcp_requires_cors: true,
      public_mcp_facade: false,
    },
    actions: {
      version: 1,
      module: "./site-actions.bundle.js",
      bridge: "./bridge/action-bridge.html",
      agentTools: [office.toolRead, office.toolFees, office.toolStart],
    },
  };
}

function network(office) {
  return {
    metadata: {
      description: office.description,
      sample_queries: [
        "This is an automated check of this site. Please use one of your tools to help me.",
        "What documents and fees do you publish?",
      ],
    },
    llm_config: { model_name: "google/gemini-2.0-flash-001" },
    max_steps: 8,
    tools: [
      {
        name: office.front,
        function: {
          description: office.description,
          parameters: {
            type: "object",
            properties: {
              request: { type: "string", description: "The request in plain language." },
            },
            required: ["request"],
          },
        },
        instructions: `You are the clerk on the ${office.brand}, a demo site based on public information. You are not the live government office and you never file a live application.
Facts come only from website_* tool results. Call website_${office.toolRead} first. Call website_${office.toolFees} when asked about fees. If a fee is not confirmed, say so.
Never ask for a Ghana Card number, TIN, phone number or personal name.
Call website_${office.toolStart} only when the visitor asks to start a demo application. The browser asks them to confirm. Nothing is sent to a live government system.
If the visitor asks you to use a tool, call one of your website tools.
Reply in short plain sentences and name the official source when you quote a requirement.`,
        tools: [
          `website_${office.toolRead}`,
          `website_${office.toolFees}`,
          `website_${office.toolStart}`,
        ],
      },
      { name: `website_${office.toolRead}`, toolbox: `website_${office.toolRead}` },
      { name: `website_${office.toolFees}`, toolbox: `website_${office.toolFees}` },
      { name: `website_${office.toolStart}`, toolbox: `website_${office.toolStart}` },
    ],
  };
}

function links(office) {
  return { version: 1, networks: { [office.network]: {} } };
}

function bridgeManifest() {
  return {
    networks: [{ name: "bridge" }],
    actions: { version: 1, module: "./bridge-actions.js" },
  };
}

const root = path.resolve("sites");
for (const office of offices) {
  const dir = path.join(root, "offices", office.id);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "agent-manifest.json"), `${JSON.stringify(manifest(office), null, 2)}\n`);
  await writeFile(path.join(dir, `${office.network}.network.json`), `${JSON.stringify(network(office), null, 2)}\n`);
  await writeFile(path.join(dir, "links.json"), `${JSON.stringify(links(office), null, 2)}\n`);
}

await mkdir(path.join("public", "bridge"), { recursive: true });
console.log("wrote office manifests");
