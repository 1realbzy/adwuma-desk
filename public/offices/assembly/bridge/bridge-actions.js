async function loadRequirements() {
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
