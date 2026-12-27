import type { OfficeId } from "../ids.js";
import { deskState } from "./desk-state.js";
import { clearChildren, requireElement } from "./dom.js";

type ScenarioId = "sole" | "company" | "fees" | "docs";
type OfficeVisualState = "idle" | "active" | "checked" | "declined";

const STATE_LABEL: Record<OfficeVisualState, string> = {
  idle: "Waiting",
  active: "Asking now",
  checked: "Checked",
  declined: "Declined",
};

const SCENARIOS: Record<ScenarioId, {
  businessType: string;
  sector: string;
  district: string;
  hasStaff: string;
  prompt: string;
}> = {
  sole: {
    businessType: "sole_proprietor",
    sector: "retail",
    district: "accra",
    hasStaff: "no",
    prompt: "I want to start a sole proprietorship in Accra with no staff. What do I need, in order, and which fees are confirmed?",
  },
  company: {
    businessType: "company",
    sector: "services",
    district: "accra",
    hasStaff: "yes",
    prompt: "I am starting a company limited by shares in Accra with 3 staff. Ask the offices what they need and build the registration plan.",
  },
  fees: {
    businessType: "sole_proprietor",
    sector: "retail",
    district: "accra",
    hasStaff: "no",
    prompt: "Compare the published fees and likely timeline for starting a sole proprietorship in Accra. Flag any fee that is not confirmed or has conflicting official sources.",
  },
  docs: {
    businessType: "company",
    sector: "technology",
    district: "accra",
    hasStaff: "yes",
    prompt: "List the required document sequence for a company with staff in Accra, from Ghana Card PIN through ORC, GRA, the assembly permit and SSNIT.",
  },
};

function setSelect(id: string, value: string): void {
  const field = document.querySelector(`#${id}`);
  if (field instanceof HTMLSelectElement) {
    field.value = value;
  }
}

function officeFromText(text: string): OfficeId | null {
  const value = text.toLowerCase();
  if (value.includes("ssnit")) return "ssnit";
  if (value.includes("assembly") || value.includes("permit")) return "assembly";
  if (value.includes("gra") || value.includes("tin")) return "gra";
  if (value.includes("orc") || value.includes("registrar")) return "orc";
  return null;
}

async function sendPrompt(prompt: string): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < 8000) {
    const input = document.querySelector("#ns-input");
    const send = document.querySelector("#ns-send");
    if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) {
      input.value = prompt;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      if (send instanceof HTMLButtonElement && !send.disabled) {
        send.click();
        return;
      }
    }
    await new Promise((resolve) => {
      window.setTimeout(resolve, 150);
    });
  }
}

export function setOfficeState(officeId: OfficeId, state: OfficeVisualState): void {
  const card = document.querySelector(`[data-office="${officeId}"]`);
  if (!(card instanceof HTMLElement)) {
    return;
  }
  card.dataset.state = state;
  const label = card.querySelector(".state-label");
  if (label) {
    label.textContent = STATE_LABEL[state];
  }
}

export function resetPipeline(): void {
  for (const officeId of ["orc", "gra", "assembly", "ssnit"] as const) {
    setOfficeState(officeId, "idle");
  }
}

export function renderCommandSummary(): void {
  const fees = document.querySelector("#summary-fees");
  const demo = document.querySelector("#summary-demo");
  const steps = document.querySelector("#summary-steps");
  if (!(fees instanceof HTMLElement) || !(demo instanceof HTMLElement) || !(steps instanceof HTMLOListElement)) {
    return;
  }
  demo.textContent = deskState.demoStarted ? "Sandbox confirmed" : "Not started";
  clearChildren(steps);
  if (!deskState.plan) {
    fees.textContent = "Not built yet";
    const item = document.createElement("li");
    item.textContent = "Fill a scenario or the form, then ask the offices.";
    steps.append(item);
    return;
  }
  fees.textContent = `GH₵ ${deskState.plan.fees.confirmedTotalGhs.toFixed(2)}`;
  for (const step of deskState.plan.steps) {
    const item = document.createElement("li");
    item.textContent = `${step.order}. ${step.title}`;
    steps.append(item);
  }
}

function watchAgentActivity(): void {
  const root = document.querySelector("#agent-app");
  if (!(root instanceof HTMLElement)) {
    return;
  }
  const sync = () => {
    for (const node of root.querySelectorAll(".ns-anode")) {
      const officeId = officeFromText(node.textContent ?? "");
      if (!officeId) {
        continue;
      }
      if (node.classList.contains("active")) {
        setOfficeState(officeId, "active");
      } else if (node.classList.contains("done")) {
        setOfficeState(officeId, "checked");
      }
    }
  };
  const observer = new MutationObserver(sync);
  observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
}

export function mountCommandCenter(): void {
  renderCommandSummary();
  watchAgentActivity();
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-scenario]")) {
    button.addEventListener("click", () => {
      const id = button.dataset.scenario;
      if (id !== "sole" && id !== "company" && id !== "fees" && id !== "docs") {
        return;
      }
      const scenario = SCENARIOS[id];
      setSelect("businessType", scenario.businessType);
      setSelect("sector", scenario.sector);
      setSelect("district", scenario.district);
      setSelect("hasStaff", scenario.hasStaff);
      requireElement("#assistant").scrollIntoView({ block: "start" });
      void sendPrompt(scenario.prompt);
    });
  }
}
