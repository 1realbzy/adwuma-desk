import type { BusinessProfile, PartnerPayload, PrivateVisitor } from "../schema/business.js";
import { partnerPayloadSchema } from "../schema/business.js";

const PRIVATE_KEYS = ["fullName", "phone", "ghanaCard", "tin", "email", "proposedName"] as const;

export function partnerPayloadFrom(profile: BusinessProfile): PartnerPayload {
  return partnerPayloadSchema.parse({
    businessType: profile.businessType,
    sector: profile.sector,
    district: profile.district,
    hasStaff: profile.hasStaff,
  });
}

export function containsPrivateValue(text: string, visitor: PrivateVisitor, profile: BusinessProfile): boolean {
  const haystack = text.toLowerCase();
  const values: string[] = [];
  for (const key of PRIVATE_KEYS) {
    if (key === "proposedName") {
      if (profile.proposedName && profile.proposedName.trim().length > 0) {
        values.push(profile.proposedName);
      }
      continue;
    }
    const value = visitor[key];
    if (value && value.trim().length > 0) {
      values.push(value);
    }
  }
  return values.some((value) => haystack.includes(value.trim().toLowerCase()));
}

export function partnerRequestText(payload: PartnerPayload): string {
  const staff = payload.hasStaff ? "has staff" : "no staff";
  return `Business type ${payload.businessType}, sector ${payload.sector}, district ${payload.district}, ${staff}. What do you require, in what order, and which fees are published?`;
}
