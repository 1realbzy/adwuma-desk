import type { RequirementsFile, Source } from "../schema/requirements.js";
import type { BusinessProfile } from "../schema/business.js";
import { itemApplies, officesFor } from "./applies.js";
import { computeFees, type FeeSummary } from "./fees.js";
import type { ItemVerdict } from "./verify.js";

export type PlanStep = {
  order: number;
  officeId: RequirementsFile["officeId"] | "visitor";
  itemId: string;
  title: string;
  detail: string;
  dependsOn: string[];
  sourceIds: string[];
};

export type RegistrationPlan = {
  steps: PlanStep[];
  fees: FeeSummary;
  sources: Source[];
  verdicts: ItemVerdict[];
};

const OFFICE_ORDER: Array<RequirementsFile["officeId"]> = ["orc", "gra", "assembly", "ssnit"];

export function buildPlan(
  files: RequirementsFile[],
  profile: BusinessProfile,
  verdicts: ItemVerdict[],
): RegistrationPlan {
  const wanted = new Set(officesFor(profile));
  const orderedFiles = OFFICE_ORDER.map((id) => files.find((file) => file.officeId === id)).filter(
    (file): file is RequirementsFile => file !== undefined && wanted.has(file.officeId),
  );

  const steps: PlanStep[] = [
    {
      order: 1,
      officeId: "visitor",
      itemId: "ghana_card_pin",
      title: "Have your Ghana Card PIN ready",
      detail:
        "For an individual, the Ghana Card PIN is the taxpayer identifier. Keep the card number on this page; it is never sent to an office agent.",
      dependsOn: [],
      sourceIds: ["gra-tin"],
    },
  ];

  let order = 2;
  for (const file of orderedFiles) {
    for (const item of file.items) {
      if (item.kind === "fee" || !itemApplies(item, profile)) {
        continue;
      }
      steps.push({
        order,
        officeId: file.officeId,
        itemId: item.id,
        title: item.label,
        detail: item.detail,
        dependsOn: item.dependsOn ?? [],
        sourceIds: item.sourceIds,
      });
      order += 1;
    }
  }

  const sources: Source[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    for (const source of file.sources) {
      if (!seen.has(source.id)) {
        seen.add(source.id);
        sources.push(source);
      }
    }
  }

  return {
    steps,
    fees: computeFees(orderedFiles, profile),
    sources,
    verdicts,
  };
}
