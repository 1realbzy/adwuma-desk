import { z } from "zod";

export const networkEntrySchema = z.object({
  name: z.string().min(1),
  front_man: z.string().min(1),
  hocon: z.string().min(1),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  sample_queries: z.array(z.string()).optional(),
});

export const llmRouterSchema = z.object({
  base_url: z.string().min(1),
  mock: z.boolean(),
  publisher_funded: z.boolean(),
  byok_router: z.string().min(1),
});

export const manifestSchema = z.object({
  brand: z.string().optional(),
  networks: z.array(networkEntrySchema).min(1).max(20),
  llm_router: llmRouterSchema,
  allowed_peers: z.array(z.string()).optional(),
  peer_policy: z
    .object({
      mode: z.enum(["closed", "open"]),
      deny_origins: z.array(z.string()).optional(),
      note: z.string().optional(),
    })
    .optional(),
  actions: z
    .object({
      version: z.literal(1),
      module: z.string(),
      bridge: z.string(),
      agentTools: z.array(z.string()),
    })
    .optional(),
});

export type AgentManifest = z.infer<typeof manifestSchema>;
