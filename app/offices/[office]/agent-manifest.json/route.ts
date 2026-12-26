import { serveAgentFile } from "../../../../server/agent-files";

const OFFICES = new Set(["orc", "gra", "assembly", "ssnit"]);

export async function GET(
  request: Request,
  context: { params: Promise<{ office: string }> },
): Promise<Response> {
  const { office } = await context.params;
  if (!OFFICES.has(office)) {
    return new Response("Not found", { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
  }
  return serveAgentFile(request, `offices/${office}/agent-manifest.json`);
}
