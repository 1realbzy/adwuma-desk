function registerActions(actions) {
  actions.register({
    name: "get_desk_state",
    description: "Read the public demo notice for Adwuma Desk.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => ({
      brand: "Adwuma Desk",
      demoNotice: "Demo desk. Nothing is filed with a live office.",
    }),
  });
}

export { registerActions };
