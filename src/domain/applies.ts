import type { AppliesTo, BusinessType, DistrictId, RequirementItem, Sector } from "../schema/requirements.js";
import type { BusinessProfile } from "../schema/business.js";

export function itemApplies(item: RequirementItem, profile: BusinessProfile): boolean {
  const rule = item.appliesTo;
  if (!rule) {
    return true;
  }
  if (rule.businessTypes && !rule.businessTypes.includes(profile.businessType)) {
    return false;
  }
  if (rule.sectors && !rule.sectors.includes(profile.sector)) {
    return false;
  }
  if (rule.districts && !rule.districts.includes(profile.district)) {
    return false;
  }
  if (rule.hasStaff !== undefined && rule.hasStaff !== profile.hasStaff) {
    return false;
  }
  return true;
}

export function officesFor(profile: BusinessProfile): Array<"orc" | "gra" | "assembly" | "ssnit"> {
  const offices: Array<"orc" | "gra" | "assembly" | "ssnit"> = ["orc", "gra", "assembly"];
  if (profile.hasStaff) {
    offices.push("ssnit");
  }
  return offices;
}

export type { AppliesTo, BusinessType, DistrictId, Sector };
