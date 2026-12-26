import { requirementsFileSchema } from "../schema/requirements.js";
import { clearChildren, requireElement } from "./dom.js";
import { confirmSandbox } from "./sandbox.js";

export async function mountOfficeApp(): Promise<void> {
  const response = await fetch("./requirements.json");
  const requirements = requirementsFileSchema.parse(await response.json());
  requireElement("#office-notice").textContent = requirements.demoNotice;
  const list = requireElement("#requirement-list");
  clearChildren(list);
  for (const item of requirements.items) {
    const row = document.createElement("li");
    row.className = "office-item";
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
