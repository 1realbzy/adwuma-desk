import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildPlan } from "../src/domain/plan";
import { computeFees } from "../src/domain/fees";
import { publishedReplyFrom, verifyOfficeReply } from "../src/domain/verify";
import { requirementsFileSchema } from "../src/schema/requirements";
import { manifestSchema } from "../src/schema/manifest";

function loadRequirements(office: string) {
  const raw = readFileSync(path.join("public/offices", office, "requirements.json"), "utf8");
  return requirementsFileSchema.parse(JSON.parse(raw));
}

const soleAccra = {
  businessType: "sole_proprietor" as const,
  sector: "retail" as const,
  district: "accra" as const,
  hasStaff: false,
};

describe("requirements and verification", () => {
  it("parses every office requirements file", () => {
    for (const office of ["orc", "gra", "assembly", "ssnit"]) {
      expect(loadRequirements(office).officeId).toBe(office);
    }
  });

  it("marks the ORC VIP fee as conflicting because two official pages disagree", () => {
    const orc = loadRequirements("orc");
    const reply = publishedReplyFrom(orc, soleAccra);
    const verdicts = verifyOfficeReply(orc, reply, soleAccra);
    const vip = verdicts.find((item) => item.itemId === "orc_sole_vip");
    expect(vip?.verdict).toBe("conflicting");
  });

  it("marks an omitted published item as missing", () => {
    const gra = loadRequirements("gra");
    const verdicts = verifyOfficeReply(gra, { officeId: "gra", claims: [] }, soleAccra);
    expect(verdicts.every((item) => item.verdict === "missing")).toBe(true);
  });

  it("computes confirmed ORC fees and leaves unsourced fees out of the total", () => {
    const files = [loadRequirements("orc"), loadRequirements("gra"), loadRequirements("assembly")];
    const fees = computeFees(files, soleAccra);
    expect(fees.confirmedStandardFeesGhs).toBe(30 + 130);
    expect(fees.confirmedTotalGhs).toBe(160);
    expect(fees.optionalVipFeesGhs).toBe(520);
    expect(fees.lines.some((line) => line.itemId === "orc_sole_vip" && line.optional)).toBe(true);
    expect(fees.unconfirmedCount).toBeGreaterThan(0);
    expect(fees.conflictCount).toBe(1);
  });

  it("keeps the optional company VIP fee out of the standard confirmed total", () => {
    const files = [loadRequirements("orc"), loadRequirements("gra"), loadRequirements("assembly"), loadRequirements("ssnit")];
    const fees = computeFees(files, { ...soleAccra, businessType: "company", hasStaff: true });
    expect(fees.confirmedStandardFeesGhs).toBe(30 + 585);
    expect(fees.optionalVipFeesGhs).toBe(1300);
    expect(fees.confirmedTotalGhs).toBe(615);
    expect(fees.lines.find((line) => line.itemId === "orc_company_vip")?.optional).toBe(true);
  });

  it("orders ORC before GRA before the assembly, and adds SSNIT only with staff", () => {
    const files = ["orc", "gra", "assembly", "ssnit"].map(loadRequirements);
    const withoutStaff = buildPlan(files, soleAccra, []);
    expect(withoutStaff.steps.some((step) => step.officeId === "ssnit")).toBe(false);
    const withStaff = buildPlan(files, { ...soleAccra, hasStaff: true }, []);
    const offices = withStaff.steps.map((step) => step.officeId);
    expect(offices.indexOf("orc")).toBeLessThan(offices.indexOf("gra"));
    expect(offices.indexOf("gra")).toBeLessThan(offices.indexOf("assembly"));
    expect(offices).toContain("ssnit");
  });
});

describe("manifest schema", () => {
  it("accepts the desk manifest after origin rewrite", () => {
    const raw = readFileSync("sites/agent-manifest.json", "utf8").replaceAll("__ORIGIN__", "https://example.test");
    const manifest = manifestSchema.parse(JSON.parse(raw));
    expect(manifest.llm_router.publisher_funded).toBe(true);
    expect(manifest.llm_router.mock).toBe(false);
    expect(manifest.llm_router.byok_router).not.toBe(manifest.llm_router.base_url);
  });
});
