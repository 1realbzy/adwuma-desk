import { boot } from "./runtime/index.js";
import { showByokProviders } from "./lib/ui/byok-providers.js";
import { mountCommandCenter, watchRuntimeTrace } from "./lib/ui/command-center.js";
import { buildRegistrationPlanAction, commitDeskProfileFromForm, mountDeskApp, startDemoFiling } from "./lib/ui/desk-app.js";
import { deskState } from "./lib/ui/desk-state.js";

const status = document.querySelector("#assistant-status");
const siteBase = new URL("./", import.meta.url).href;

mountDeskApp();
mountCommandCenter(() => commitDeskProfileFromForm());

window.__adwumaDesk = {
  snapshot() {
    return {
      profile: deskState.profile,
      hasPlan: deskState.plan !== null,
    };
  },
  buildRegistrationPlan() {
    return buildRegistrationPlanAction();
  },
};

try {
  const booted = await boot("#agent-app", {
    originUrl: siteBase,
    sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
  });
  const defaultReview = booted.engine.onActionConfirm;
  booted.engine.onActionConfirm = async (items) => {
    const own = items.length === 1 && items[0].action === "start_demo_filing";
    if (own) {
      return startDemoFiling();
    }
    return defaultReview(items);
  };
  watchRuntimeTrace(booted.trace);
  showByokProviders();
  if (status) {
    status.textContent = "Assistant connected. This site pays for the default model.";
  }
} catch (error) {
  if (status) {
    status.textContent = "The assistant could not load. You can still use the form on this page.";
  }
  console.error(error);
}
