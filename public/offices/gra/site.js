import { boot } from "./runtime/index.js";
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
  if (status) status.textContent = "Assistant connected. This site pays for the default model.";
} catch (error) {
  if (status) status.textContent = "The assistant could not load. The published requirements below still work.";
  console.error(error);
}
