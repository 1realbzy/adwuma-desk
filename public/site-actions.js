import { deskState } from "./lib/ui/desk-state.js";
import { buildRegistrationPlanAction, startDemoFiling } from "./lib/ui/desk-app.js";

function registerActions(actions) {
  actions.register({
    name: "get_desk_state",
    description: "Read the business form, consent decisions, whether a plan is ready, and the demo notice. Private visitor fields are omitted.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => ({
      profile: deskState.profile,
      consents: deskState.consents,
      hasPlan: deskState.plan !== null,
      demoStarted: deskState.demoStarted,
      demoNotice: "Adwuma Desk is a demo. Nothing is filed with a live office.",
    }),
  });

  actions.register({
    name: "build_registration_plan",
    description: "Ask the visitor for consent if needed, then build the ordered plan. confirmed_standard_fees_ghs is the standard required statutory total. optional_vip_fees_ghs is the optional VIP or Prestige add-on and is not included in that total. Quote confirmed_standard_fees_ghs as the confirmed fee total.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => buildRegistrationPlanAction(),
  });

  actions.register({
    name: "verify_office_reply",
    description: "Return the latest code checks of office answers against published requirements.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => deskState.plan?.verdicts ?? [],
  });

  actions.register({
    name: "start_demo_filing",
    description: "Start a demo application. The visitor must confirm in the sandbox window. Nothing is filed with a live government API.",
    effect: "irreversible",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => {
      if (!deskState.demoStarted) {
        const accepted = await startDemoFiling();
        if (!accepted) {
          return { ok: false, reason: "The visitor declined. Nothing was filed." };
        }
      }
      return { ok: true, filed: false, notice: "Demo only. No live government API was called." };
    },
  });
}

export { registerActions };
