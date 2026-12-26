import { readFile } from "node:fs/promises";
import path from "node:path";
import { corsHeaders, requestOrigin, rewriteOrigin } from "./origin";

const ROOT = path.join(process.cwd(), "sites");

const ALLOWED = new Set([
  "agent-manifest.json",
  "links.json",
  "adwuma_desk.network.json",
  "offices/orc/agent-manifest.json",
  "offices/orc/links.json",
  "offices/orc/orc_registrar.network.json",
  "offices/gra/agent-manifest.json",
  "offices/gra/links.json",
  "offices/gra/gra_tin.network.json",
  "offices/assembly/agent-manifest.json",
  "offices/assembly/links.json",
  "offices/assembly/assembly_permit.network.json",
  "offices/ssnit/agent-manifest.json",
  "offices/ssnit/links.json",
  "offices/ssnit/ssnit_employer.network.json",
]);

export async function serveAgentFile(request: Request, relativePath: string): Promise<Response> {
  if (!ALLOWED.has(relativePath)) {
    return new Response("Not found", { status: 404, headers: corsHeaders("text/plain; charset=utf-8") });
  }
  const filePath = path.join(ROOT, relativePath);
  const raw = await readFile(filePath, "utf8");
  const body = rewriteOrigin(raw, requestOrigin(request));
  return new Response(body, {
    status: 200,
    headers: corsHeaders("application/json; charset=utf-8"),
  });
}
