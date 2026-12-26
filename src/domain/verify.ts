import type { OfficeClaim, OfficeReply } from "../schema/office-reply.js";
import type { RequirementItem, RequirementsFile } from "../schema/requirements.js";
import type { BusinessProfile } from "../schema/business.js";
import { itemApplies } from "./applies.js";

export type VerdictKind = "verified" | "conflicting" | "missing" | "not_confirmed";

export type ItemVerdict = {
  itemId: string;
  officeId: RequirementsFile["officeId"];
  label: string;
  verdict: VerdictKind;
  publishedDetail: string;
  agentDetail: string | null;
  publishedAmountGhs: number | null;
  agentAmountGhs: number | null;
  sourceIds: string[];
};

function amountsDiffer(published: number | undefined, claimed: number | undefined): boolean {
  if (published === undefined || claimed === undefined) {
    return false;
  }
  return published !== claimed;
}

function detailsConflict(item: RequirementItem, claim: OfficeClaim): boolean {
  if (item.conflictingClaim) {
    return true;
  }
  if (amountsDiffer(item.amountGhs, claim.amountGhs)) {
    return true;
  }
  const published = item.detail.trim().toLowerCase();
  const agent = claim.detail.trim().toLowerCase();
  if (published.length === 0 || agent.length === 0) {
    return false;
  }
  if (published === agent) {
    return false;
  }
  if (item.amountGhs !== undefined && claim.amountGhs === item.amountGhs) {
    return false;
  }
  return !agent.includes(published) && !published.includes(agent);
}

export function verifyOfficeReply(
  requirements: RequirementsFile,
  reply: OfficeReply,
  profile: BusinessProfile,
): ItemVerdict[] {
  const claims = new Map(reply.claims.map((claim) => [claim.itemId, claim]));
  const verdicts: ItemVerdict[] = [];

  for (const item of requirements.items) {
    if (!itemApplies(item, profile)) {
      continue;
    }
    const claim = claims.get(item.id) ?? null;
    let verdict: VerdictKind;
    if (item.feeStatus === "not_confirmed" && item.kind === "fee") {
      verdict = claim ? "not_confirmed" : "missing";
    } else if (!claim) {
      verdict = "missing";
    } else if (detailsConflict(item, claim) || item.feeStatus === "conflicting_sources") {
      verdict = "conflicting";
    } else {
      verdict = "verified";
    }
    verdicts.push({
      itemId: item.id,
      officeId: requirements.officeId,
      label: item.label,
      verdict,
      publishedDetail: item.detail,
      agentDetail: claim ? claim.detail : null,
      publishedAmountGhs: item.amountGhs ?? null,
      agentAmountGhs: claim?.amountGhs ?? null,
      sourceIds: item.sourceIds,
    });
  }

  return verdicts;
}

export function publishedReplyFrom(requirements: RequirementsFile, profile: BusinessProfile): OfficeReply {
  const claims: OfficeClaim[] = [];
  for (const item of requirements.items) {
    if (!itemApplies(item, profile)) {
      continue;
    }
    const claim: OfficeClaim = {
      itemId: item.id,
      label: item.label,
      detail: item.conflictingClaim ? item.conflictingClaim.detail : item.detail,
    };
    if (item.conflictingClaim?.amountGhs !== undefined) {
      claim.amountGhs = item.conflictingClaim.amountGhs;
    } else if (item.amountGhs !== undefined) {
      claim.amountGhs = item.amountGhs;
    }
    claims.push(claim);
  }
  return {
    officeId: requirements.officeId,
    claims,
    notes: "Answer taken from this office's published requirements file.",
  };
}
