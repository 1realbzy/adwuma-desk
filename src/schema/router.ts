import { z } from "zod";

export const chatMessageSchema = z.object({
  role: z.string(),
  content: z.unknown().optional(),
  tool_calls: z.unknown().optional(),
  tool_call_id: z.string().optional(),
  name: z.string().optional(),
});

export const chatCompletionsRequestSchema = z.object({
  model: z.string().optional(),
  messages: z.array(chatMessageSchema).min(1),
  stream: z.boolean().optional(),
  tools: z.array(z.unknown()).optional(),
  tool_choice: z.unknown().optional(),
  max_tokens: z.number().optional(),
  temperature: z.number().optional(),
});

export type ChatCompletionsRequest = z.infer<typeof chatCompletionsRequestSchema>;
