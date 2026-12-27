import { z } from "zod";

export const officeIdSchema = z.enum(["orc", "gra", "assembly", "ssnit"]);

export const businessTypeSchema = z.enum(["sole_proprietor", "company"]);
export const sectorSchema = z.enum(["retail", "food", "services", "technology", "other"]);
export const districtSchema = z.enum(["accra", "other"]);

export const sourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: z.string().url(),
  checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const appliesToSchema = z
  .object({
    businessTypes: z.array(businessTypeSchema).optional(),
    sectors: z.array(sectorSchema).optional(),
    districts: z.array(districtSchema).optional(),
    hasStaff: z.boolean().optional(),
  })
  .strict();

export const feeStatusSchema = z.enum(["confirmed", "not_confirmed", "conflicting_sources"]);

export const requirementItemSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["document", "step", "fee", "fact"]),
  label: z.string().min(1),
  detail: z.string().min(1),
  amountGhs: z.number().nonnegative().optional(),
  amountNote: z.string().optional(),
  feeStatus: feeStatusSchema.optional(),
  optional: z.boolean().optional(),
  sourceIds: z.array(z.string().min(1)).min(1),
  dependsOn: z.array(z.string().min(1)).optional(),
  appliesTo: appliesToSchema.optional(),
  conflictingClaim: z
    .object({
      detail: z.string().min(1),
      amountGhs: z.number().nonnegative().optional(),
      sourceId: z.string().min(1),
    })
    .optional(),
});

export const requirementsFileSchema = z.object({
  officeId: officeIdSchema,
  officeName: z.string().min(1),
  demoNotice: z.string().min(1),
  checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sources: z.array(sourceSchema).min(1),
  items: z.array(requirementItemSchema).min(1),
});

export type OfficeId = z.infer<typeof officeIdSchema>;
export type BusinessType = z.infer<typeof businessTypeSchema>;
export type Sector = z.infer<typeof sectorSchema>;
export type DistrictId = z.infer<typeof districtSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type RequirementItem = z.infer<typeof requirementItemSchema>;
export type RequirementsFile = z.infer<typeof requirementsFileSchema>;
export type AppliesTo = z.infer<typeof appliesToSchema>;
