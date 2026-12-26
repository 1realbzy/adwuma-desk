import { z } from "zod";

export const officeClaimSchema = z.object({
  itemId: z.string().min(1),
  label: z.string().min(1),
  detail: z.string().min(1),
  amountGhs: z.number().optional(),
});

export const officeReplySchema = z.object({
  officeId: z.enum(["orc", "gra", "assembly", "ssnit"]),
  claims: z.array(officeClaimSchema),
  notes: z.string().optional(),
});

export type OfficeClaim = z.infer<typeof officeClaimSchema>;
export type OfficeReply = z.infer<typeof officeReplySchema>;
