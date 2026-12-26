import { serveAgentFile } from "../../../../server/agent-files";

export async function GET(request: Request): Promise<Response> {
  return serveAgentFile(request, "offices/orc/orc_registrar.network.json");
}
