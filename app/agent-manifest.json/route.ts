import { serveAgentFile } from "../../server/agent-files";

export async function GET(request: Request): Promise<Response> {
  return serveAgentFile(request, "agent-manifest.json");
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, {
    status: 204,
    headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" },
  });
}
