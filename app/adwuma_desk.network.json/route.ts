import { serveAgentFile } from "../../server/agent-files";

export async function GET(request: Request): Promise<Response> {
  return serveAgentFile(request, "adwuma_desk.network.json");
}
