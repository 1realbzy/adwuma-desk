import { z } from "zod";
import { businessTypeSchema, districtSchema, sectorSchema } from "./requirements.js";

export const businessProfileSchema = z.object({
  businessType: businessTypeSchema,
  sector: sectorSchema,
  district: districtSchema,
  hasStaff: z.boolean(),
  proposedName: z.string().max(120).optional(),
});

export const privateVisitorSchema = z.object({
  fullName: z.string().max(120).optional(),
  phone: z.string().max(40).optional(),
  ghanaCard: z.string().max(40).optional(),
  tin: z.string().max(40).optional(),
  email: z.string().max(120).optional(),
});

export const partnerPayloadSchema = z
  .object({
    businessType: businessTypeSchema,
    sector: sectorSchema,
    district: districtSchema,
    hasStaff: z.boolean(),
  })
  .strict();

export type BusinessProfile = z.infer<typeof businessProfileSchema>;
export type PrivateVisitor = z.infer<typeof privateVisitorSchema>;
export type PartnerPayload = z.infer<typeof partnerPayloadSchema>;
