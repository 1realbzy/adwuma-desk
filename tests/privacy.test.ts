import { describe, expect, it } from "vitest";
import { containsPrivateValue, partnerPayloadFrom, partnerRequestText } from "../src/privacy/strip";

describe("privacy stripping", () => {
  const profile = {
    businessType: "sole_proprietor" as const,
    sector: "retail" as const,
    district: "accra" as const,
    hasStaff: false,
    proposedName: "Adwoa Fabrics",
  };
  const visitor = {
    fullName: "Ama Mensah",
    phone: "0240000000",
    ghanaCard: "GHA-123456789-0",
    tin: "C0001234567",
  };

  it("sends only business category fields to an office", () => {
    const payload = partnerPayloadFrom(profile);
    expect(payload).toEqual({
      businessType: "sole_proprietor",
      sector: "retail",
      district: "accra",
      hasStaff: false,
    });
    expect(JSON.stringify(payload)).not.toContain("Ama");
    expect(JSON.stringify(payload)).not.toContain("GHA-");
  });

  it("keeps private values out of the partner request text", () => {
    const text = partnerRequestText(partnerPayloadFrom(profile));
    expect(containsPrivateValue(text, visitor, profile)).toBe(false);
    expect(text).toContain("sole_proprietor");
  });

  it("detects a private value if it leaked into outbound text", () => {
    expect(containsPrivateValue("Please use GHA-123456789-0", visitor, profile)).toBe(true);
  });
});
