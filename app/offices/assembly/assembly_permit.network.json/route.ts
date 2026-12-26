import { serveAgentFile } from "../../../../server/agent-files";

export async function GET(request: Request): Promise<Response> {
  return serveAgentFile(request, "offices/assembly/assembly_permit.network.json");
}
