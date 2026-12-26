import type { RequirementsFile } from "../schema/requirements.js";
import type { BusinessProfile } from "../schema/business.js";
import { itemApplies } from "./applies.js";

export type FeeLine = {
  officeId: RequirementsFile["officeId"];
  itemId: string;
  label: string;
  amountGhs: number | null;
  status: "confirmed" | "not_confirmed" | "conflicting_sources";
  sourceIds: string[];
  note: string;
};

export type FeeSummary = {
  lines: FeeLine[];
  confirmedTotalGhs: number;
  unconfirmedCount: number;
  conflictCount: number;
};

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
        sourceIds: item.sourceIds,
        note: item.amountNote ?? item.detail,
      });
    }
  }

  let confirmedTotalGhs = 0;
  let unconfirmedCount = 0;
  let conflictCount = 0;
  for (const line of lines) {
    switch (line.status) {
      case "confirmed":
        if (line.amountGhs !== null) {
          confirmedTotalGhs += line.amountGhs;
        }
        break;
      case "not_confirmed":
        unconfirmedCount += 1;
        break;
      case "conflicting_sources":
        conflictCount += 1;
        if (line.amountGhs !== null) {
          confirmedTotalGhs += line.amountGhs;
        }
        break;
      default: {
        const exhaustive: never = line.status;
        throw new Error(`Unhandled fee status: ${String(exhaustive)}`);
      }
    }
  }

  return { lines, confirmedTotalGhs, unconfirmedCount, conflictCount };
}
