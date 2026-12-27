import type { RequirementItem } from "../schema/requirements.js";
import { requirementsFileSchema } from "../schema/requirements.js";
import { clearChildren, requireElement } from "./dom.js";
import { confirmSandbox } from "./sandbox.js";

function feeAmount(item: RequirementItem): string {
  if (item.feeStatus === "confirmed" && item.amountGhs !== undefined) {
    return `GH₵ ${item.amountGhs.toFixed(2)}`;
  }
  if (item.feeStatus === "conflicting_sources") {
    const published = item.amountGhs !== undefined ? `GH₵ ${item.amountGhs.toFixed(2)}` : "Amount disputed";
    const other = item.conflictingClaim?.amountGhs !== undefined
      ? ` vs GH₵ ${item.conflictingClaim.amountGhs.toFixed(2)}`
      : "";
    return `${published}${other}`;
  }
  return "Not confirmed";
}

function feeBadgeClass(item: RequirementItem): string {
  switch (item.feeStatus) {
    case "confirmed":
      return "badge confirmed";
    case "not_confirmed":
      return "badge not_confirmed";
    case "conflicting_sources":
      return "badge conflicting_sources";
    case undefined:
      return "badge not_confirmed";
    default: {
      const exhaustive: never = item.feeStatus;
      return exhaustive;
    }
  }
}

function feeBadgeLabel(item: RequirementItem): string {
  switch (item.feeStatus) {
    case "confirmed":
      return "confirmed";
    case "not_confirmed":
      return "not confirmed";
    case "conflicting_sources":
      return "conflicting sources";
    case undefined:
      return "not confirmed";
    default: {
      const exhaustive: never = item.feeStatus;
      return exhaustive;
    }
  }
}

export async function mountOfficeApp(): Promise<void> {
  const response = await fetch("./requirements.json");
  const requirements = requirementsFileSchema.parse(await response.json());
  requireElement("#office-notice").textContent = requirements.demoNotice;

  const feeTable = document.querySelector("#fee-table");
  if (feeTable) {
    clearChildren(feeTable);
    for (const item of requirements.items.filter((entry) => entry.kind === "fee")) {
      const card = document.createElement("article");
      card.className = "fee-card";
      const title = document.createElement("strong");
      title.textContent = item.label;
      const amount = document.createElement("p");
      amount.className = "fee";
      amount.textContent = feeAmount(item);
      const badge = document.createElement("span");
      badge.className = feeBadgeClass(item);
      badge.textContent = feeBadgeLabel(item);
      const detail = document.createElement("p");
      detail.textContent = item.amountNote ?? item.detail;
      card.append(title, amount, badge, detail);
      if (item.conflictingClaim) {
        const conflict = document.createElement("p");
        conflict.textContent = `Conflicting official claim: ${item.conflictingClaim.detail}`;
        card.append(conflict);
      }
      feeTable.append(card);
    }
  }

  const list = requireElement("#requirement-list");
  clearChildren(list);
  for (const item of requirements.items.filter((entry) => entry.kind !== "fee")) {
    const row = document.createElement("li");
    row.className = "req-card office-item";
    const title = document.createElement("strong");
    title.textContent = item.label;
    const detail = document.createElement("p");
    detail.textContent = item.detail;
    row.append(title, detail);
    if (item.conflictingClaim) {
      const conflict = document.createElement("p");
      conflict.textContent = `Conflicting official claim: ${item.conflictingClaim.detail}`;
      row.append(conflict);
    }
    list.append(row);
  }
  requireElement("#start-demo").addEventListener("click", () => {
    void confirmSandbox(
      `Sandbox confirmation: this starts a demo application on ${requirements.officeName} only. It does not call a live government API.`,
    );
  });
}
