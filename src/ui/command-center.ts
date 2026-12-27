import { officesFor } from "../domain/applies.js";
import { OFFICE_IDS, type OfficeId } from "../ids.js";
import { deskState, liveOfficeState, type OfficeVisualState } from "./desk-state.js";
import { clearChildren } from "./dom.js";

type ScenarioId = "sole" | "company" | "fees" | "docs";
export type { OfficeVisualState };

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

export function officeFromText(text: string): OfficeId | null {
  const value = text.toLowerCase();
  if (value.includes("ssnit")) return "ssnit";
  if (value.includes("assembly") || value.includes("permit") || value.includes("bop")) return "assembly";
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
  for (const officeId of OFFICE_IDS) {
    delete liveOfficeState[officeId];
    setOfficeState(officeId, "idle");
  }
}

function planIncludes(officeId: OfficeId): boolean {
  return deskState.plan?.steps.some((step) => step.officeId === officeId) ?? false;
}

export function syncPipelineFromDesk(): void {
  const wanted = new Set(deskState.profile ? officesFor(deskState.profile) : []);
  for (const officeId of OFFICE_IDS) {
    const live = liveOfficeState[officeId];
    if (live === "active") {
      setOfficeState(officeId, "active");
      continue;
    }
    if (deskState.consents[officeId] === false) {
      setOfficeState(officeId, "declined");
      continue;
    }
    if (
      live === "checked"
      || deskState.consents[officeId] === true
      || deskState.requirements[officeId] !== undefined
      || (wanted.has(officeId) && planIncludes(officeId))
    ) {
      setOfficeState(officeId, "checked");
      continue;
    }
    setOfficeState(officeId, "idle");
  }
}

export function noteOfficeActivity(officeId: OfficeId, state: OfficeVisualState): void {
  liveOfficeState[officeId] = state;
  syncPipelineFromDesk();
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
    const optional = document.querySelector("#summary-optional-fees");
    if (optional instanceof HTMLElement) {
      optional.hidden = true;
      optional.textContent = "";
    }
    const item = document.createElement("li");
    item.textContent = "Fill a scenario or the form, then ask the offices.";
    steps.append(item);
    return;
  }
  fees.textContent = `GH₵ ${deskState.plan.fees.confirmedStandardFeesGhs.toFixed(2)}`;
  const optional = document.querySelector("#summary-optional-fees");
  if (optional instanceof HTMLElement) {
    if (deskState.plan.fees.optionalVipFeesGhs > 0) {
      optional.hidden = false;
      optional.textContent = `Optional VIP / Prestige add-on: GH₵ ${deskState.plan.fees.optionalVipFeesGhs.toFixed(2)}. Not included in the confirmed total.`;
    } else {
      optional.hidden = true;
      optional.textContent = "";
    }
  }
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
        noteOfficeActivity(officeId, "active");
      } else if (node.classList.contains("done")) {
        noteOfficeActivity(officeId, "checked");
      }
    }
    const status = root.querySelector("#ns-status-text")?.textContent ?? "";
    const statusOffice = officeFromText(status);
    if (statusOffice && /contacting|loading|asking/i.test(status)) {
      noteOfficeActivity(statusOffice, "active");
    }
  };
  const observer = new MutationObserver(sync);
  observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true, attributeFilter: ["class"] });
}

export function watchRuntimeTrace(trace: EventTarget): void {
  trace.addEventListener("event", (event) => {
    const detail = (event as CustomEvent<Record<string, unknown>>).detail;
    const kind = typeof detail.kind === "string" ? detail.kind : "";
    if (kind !== "remote_fetch" && kind !== "remote_call" && kind !== "consent") {
      return;
    }
    const officeId = officeFromText([
      detail.network,
      detail.brand,
      detail.url,
      detail.peerOrigin,
      detail.peerLabel,
    ].filter((value) => typeof value === "string").join(" "));
    if (!officeId) {
      return;
    }
    if (kind === "consent" && detail.decision === "declined") {
      noteOfficeActivity(officeId, "declined");
      return;
    }
    if (detail.phase === "start") {
      noteOfficeActivity(officeId, "active");
      return;
    }
    if (detail.phase === "end") {
      noteOfficeActivity(officeId, detail.status === "error" ? "idle" : "checked");
    }
  });
}

export function mountCommandCenter(commitProfile: () => Promise<unknown>): void {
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
      void (async () => {
        await commitProfile();
        document.querySelector("#assistant")?.scrollIntoView({ block: "start" });
        await sendPrompt(scenario.prompt);
      })();
    });
  }
}
