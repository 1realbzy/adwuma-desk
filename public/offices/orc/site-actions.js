async function loadRequirements() {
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
