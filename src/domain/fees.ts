import type { RequirementsFile } from "../schema/requirements.js";
import type { BusinessProfile } from "../schema/business.js";
import { itemApplies } from "./applies.js";

export type FeeLine = {
  officeId: RequirementsFile["officeId"];
  itemId: string;
  label: string;
  amountGhs: number | null;
  status: "confirmed" | "not_confirmed" | "conflicting_sources";
  optional: boolean;
  sourceIds: string[];
  note: string;
};

export type FeeSummary = {
  lines: FeeLine[];
  confirmedTotalGhs: number;
  confirmedStandardFeesGhs: number;
  optionalVipFeesGhs: number;
  unconfirmedCount: number;
  conflictCount: number;
};

export function isOptionalVipFee(item: { id: string; label: string; optional?: boolean | undefined }): boolean {
  if (item.optional === true) {
    return true;
  }
  return item.id.includes("vip") || /vip|prestige/i.test(item.label);
}

export function computeFees(files: RequirementsFile[], profile: BusinessProfile): FeeSummary {
  const lines: FeeLine[] = [];
  for (const file of files) {
    for (const item of file.items) {
      if (item.kind !== "fee" || !itemApplies(item, profile)) {
        continue;
      }
      if (item.id.includes("renewal")) {
        continue;
      }
      const status = item.feeStatus ?? (item.amountGhs === undefined ? "not_confirmed" : "confirmed");
      lines.push({
        officeId: file.officeId,
        itemId: item.id,
        label: item.label,
        amountGhs: item.amountGhs ?? null,
        status,
        optional: isOptionalVipFee(item),
        sourceIds: item.sourceIds,
        note: item.amountNote ?? item.detail,
      });
    }
  }

  let confirmedStandardFeesGhs = 0;
  let optionalVipFeesGhs = 0;
  let unconfirmedCount = 0;
  let conflictCount = 0;
  for (const line of lines) {
    switch (line.status) {
      case "confirmed":
        if (line.amountGhs !== null) {
          if (line.optional) {
            optionalVipFeesGhs += line.amountGhs;
          } else {
            confirmedStandardFeesGhs += line.amountGhs;
          }
        }
        break;
      case "not_confirmed":
        unconfirmedCount += 1;
        break;
      case "conflicting_sources":
        conflictCount += 1;
        if (line.optional && line.amountGhs !== null) {
          optionalVipFeesGhs += line.amountGhs;
        }
        break;
      default: {
        const exhaustive: never = line.status;
        throw new Error(`Unhandled fee status: ${String(exhaustive)}`);
      }
    }
  }

  return {
    lines,
    confirmedTotalGhs: confirmedStandardFeesGhs,
    confirmedStandardFeesGhs,
    optionalVipFeesGhs,
    unconfirmedCount,
    conflictCount,
  };
}
