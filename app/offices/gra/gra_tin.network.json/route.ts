import { serveAgentFile } from "../../../../server/agent-files";

export async function GET(request: Request): Promise<Response> {
  return serveAgentFile(request, "offices/gra/gra_tin.network.json");
}
