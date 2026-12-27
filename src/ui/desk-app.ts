import { officesFor } from "../domain/applies.js";
import { buildPlan, type RegistrationPlan } from "../domain/plan.js";
import { publishedReplyFrom, verifyOfficeReply } from "../domain/verify.js";
import type { OfficeId } from "../ids.js";
import { officeSite } from "../offices/paths.js";
import { partnerPayloadFrom, partnerRequestText } from "../privacy/strip.js";
import { businessProfileSchema, privateVisitorSchema, type BusinessProfile, type PrivateVisitor } from "../schema/business.js";
import { requirementsFileSchema, type RequirementsFile } from "../schema/requirements.js";
import { renderCommandSummary, resetPipeline, setOfficeState, syncPipelineFromDesk } from "./command-center.js";
import { clearChildren, requireElement } from "./dom.js";
import { deskState } from "./desk-state.js";
import { confirmSandbox } from "./sandbox.js";

function readForm(): { profile: BusinessProfile; visitor: PrivateVisitor } {
  const form = requireElement<HTMLFormElement>("#business-form");
  const data = new FormData(form);
  const profile = businessProfileSchema.parse({
    businessType: String(data.get("businessType") ?? ""),
    sector: String(data.get("sector") ?? ""),
    district: String(data.get("district") ?? ""),
    hasStaff: String(data.get("hasStaff") ?? "") === "yes",
    proposedName: String(data.get("proposedName") ?? "") || undefined,
  });
  const visitor = privateVisitorSchema.parse({
    fullName: String(data.get("fullName") ?? "") || undefined,
    phone: String(data.get("phone") ?? "") || undefined,
    ghanaCard: String(data.get("ghanaCard") ?? "") || undefined,
    tin: String(data.get("tin") ?? "") || undefined,
  });
  return { profile, visitor };
}

async function loadRequirements(officeId: OfficeId): Promise<RequirementsFile> {
  const site = officeSite(officeId);
  const response = await fetch(`${site.folder}requirements.json`);
  if (!response.ok) {
    throw new Error(`Could not read ${site.brand} requirements.`);
  }
  return requirementsFileSchema.parse(await response.json());
}

function renderShareLog(): void {
  const list = requireElement("#share-list");
  clearChildren(list);
  for (const record of deskState.shareLog.list()) {
    const item = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = `${record.officeName} · ${record.allowed ? "allowed" : "declined"}`;
    const body = document.createElement("pre");
    body.textContent = record.allowed
      ? JSON.stringify({ origin: record.origin, request: record.requestText, payload: record.payload }, null, 2)
      : "Nothing was sent.";
    item.append(title, body);
    list.append(item);
  }
}

function feeSummaryText(fees: RegistrationPlan["fees"]): string {
  const optional =
    fees.optionalVipFeesGhs > 0
      ? ` Optional VIP / Prestige add-on: GHS ${fees.optionalVipFeesGhs.toFixed(2)}, not included in the confirmed total.`
      : "";
  return `Confirmed fees in the starting total: GHS ${fees.confirmedStandardFeesGhs.toFixed(2)}.${optional} ${fees.unconfirmedCount} fee(s) not confirmed. ${fees.conflictCount} fee(s) have conflicting official sources.`;
}

function renderPlan(): void {
  const plan = deskState.plan;
  const empty = requireElement<HTMLElement>("#plan-empty");
  const total = requireElement<HTMLElement>("#fee-total");
  const list = requireElement("#plan-list");
  const verdicts = requireElement("#verdict-list");
  clearChildren(list);
  clearChildren(verdicts);
  if (!plan) {
    empty.hidden = false;
    total.hidden = true;
    renderCommandSummary();
    syncPipelineFromDesk();
    return;
  }
  empty.hidden = true;
  total.hidden = false;
  total.textContent = feeSummaryText(plan.fees);
  for (const step of plan.steps) {
    const item = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = `${step.order}. ${step.title}`;
    const detail = document.createElement("p");
    detail.textContent = step.detail;
    item.append(title, detail);
    list.append(item);
  }
  for (const verdict of plan.verdicts) {
    const item = document.createElement("li");
    const badge = document.createElement("span");
    badge.className = `badge ${verdict.verdict}`;
    badge.textContent = verdict.verdict.replace("_", " ");
    const text = document.createElement("span");
    text.textContent = ` ${verdict.label}: published “${verdict.publishedDetail}”${verdict.agentDetail ? `; office answer “${verdict.agentDetail}”` : ""}`;
    item.append(badge, text);
    verdicts.append(item);
  }
  renderCommandSummary();
  syncPipelineFromDesk();
}

async function askOffice(officeId: OfficeId, profile: BusinessProfile): Promise<boolean> {
  const site = officeSite(officeId);
  const payload = partnerPayloadFrom(profile);
  const requestText = partnerRequestText(payload);
  const list = requireElement("#consent-list");
  const item = document.createElement("li");
  const heading = document.createElement("p");
  heading.textContent = `${site.brand} (${location.origin}${site.folder}) asks to receive:`;
  const request = document.createElement("pre");
  request.textContent = requestText;
  const allow = document.createElement("button");
  allow.type = "button";
  allow.textContent = `Allow ${site.brand}`;
  const deny = document.createElement("button");
  deny.type = "button";
  deny.className = "secondary";
  deny.textContent = "Decline";
  item.append(heading, request, allow, deny);
  list.append(item);
  setOfficeState(officeId, "active");
  item.scrollIntoView({ block: "center" });
  allow.focus();

  const allowed = await new Promise<boolean>((resolve) => {
    allow.addEventListener("click", () => resolve(true), { once: true });
    deny.addEventListener("click", () => resolve(false), { once: true });
  });
  allow.disabled = true;
  deny.disabled = true;
  deskState.consents[officeId] = allowed;
  setOfficeState(officeId, allowed ? "checked" : "declined");
  deskState.shareLog.add({
    officeId,
    officeName: site.brand,
    origin: `${location.origin}${site.folder}`,
    allowed,
    payload: allowed ? payload : null,
    requestText: allowed ? requestText : null,
    at: new Date().toISOString(),
  });
  renderShareLog();
  return allowed;
}

export function saveDeskProfileFromForm(): BusinessProfile {
  const { profile, visitor } = readForm();
  deskState.profile = profile;
  deskState.visitor = visitor;
  return profile;
}

export async function buildPlanFromSavedProfile(): Promise<RegistrationPlan | null> {
  const profile = deskState.profile;
  if (!profile) {
    return null;
  }
  const files: RequirementsFile[] = [];
  const verdicts = [];
  for (const officeId of officesFor(profile)) {
    const requirements = deskState.requirements[officeId] ?? await loadRequirements(officeId);
    deskState.requirements[officeId] = requirements;
    files.push(requirements);
    const reply = publishedReplyFrom(requirements, profile);
    verdicts.push(...verifyOfficeReply(requirements, reply, profile));
  }
  deskState.plan = buildPlan(files, profile, verdicts);
  renderPlan();
  return deskState.plan;
}

export async function commitDeskProfileFromForm(): Promise<RegistrationPlan | null> {
  saveDeskProfileFromForm();
  return buildPlanFromSavedProfile();
}

export function planForTool(plan: RegistrationPlan): Record<string, unknown> {
  return {
    steps: plan.steps,
    sources: plan.sources,
    verdicts: plan.verdicts,
    confirmed_standard_fees_ghs: plan.fees.confirmedStandardFeesGhs,
    optional_vip_fees_ghs: plan.fees.optionalVipFeesGhs,
    fee_breakdown: plan.fees.lines.map((line) => ({
      office_id: line.officeId,
      item_id: line.itemId,
      label: line.label,
      amount_ghs: line.amountGhs,
      status: line.status,
      optional: line.optional,
      included_in_confirmed_standard_total:
        !line.optional && line.status === "confirmed" && line.amountGhs !== null,
    })),
    fees: {
      confirmed_standard_fees_ghs: plan.fees.confirmedStandardFeesGhs,
      optional_vip_fees_ghs: plan.fees.optionalVipFeesGhs,
      unconfirmed_count: plan.fees.unconfirmedCount,
      conflict_count: plan.fees.conflictCount,
      lines: plan.fees.lines,
    },
  };
}

export async function buildRegistrationPlanAction(): Promise<Record<string, unknown> | { ok: false; reason: string }> {
  if (deskState.plan) {
    return planForTool(deskState.plan);
  }
  if (!deskState.profile) {
    return { ok: false, reason: "Fill the business form and ask the offices first." };
  }
  const plan = await buildPlanFromSavedProfile();
  return plan ? planForTool(plan) : { ok: false, reason: "Fill the business form and ask the offices first." };
}

export async function runDeskQuery(): Promise<void> {
  const profile = saveDeskProfileFromForm();
  deskState.shareLog.clear();
  deskState.plan = null;
  resetPipeline();
  clearChildren(requireElement("#consent-list"));
  renderShareLog();
  renderPlan();

  const files: RequirementsFile[] = [];
  const verdicts = [];
  for (const officeId of officesFor(profile)) {
    const allowed = await askOffice(officeId, profile);
    if (!allowed) {
      continue;
    }
    const requirements = await loadRequirements(officeId);
    deskState.requirements[officeId] = requirements;
    files.push(requirements);
    const reply = publishedReplyFrom(requirements, profile);
    verdicts.push(...verifyOfficeReply(requirements, reply, profile));
  }
  deskState.plan = buildPlan(files, profile, verdicts);
  renderPlan();
}

export async function startDemoFiling(): Promise<boolean> {
  const accepted = await confirmSandbox(
    "Sandbox confirmation: this starts a demo application on Adwuma Desk only. It does not call a live ORC, GRA, assembly or SSNIT system.",
  );
  deskState.demoStarted = accepted;
  renderCommandSummary();
  return accepted;
}

export function mountDeskApp(): void {
  const form = requireElement<HTMLFormElement>("#business-form");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void runDeskQuery();
  });
  requireElement("#start-demo").addEventListener("click", () => {
    void startDemoFiling();
  });
}
