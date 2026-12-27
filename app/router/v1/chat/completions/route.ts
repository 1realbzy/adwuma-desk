import { handleChatCompletions, optionsResponse } from "../../../../../server/router";

export async function OPTIONS(request: Request): Promise<Response> {
  return optionsResponse(request);
}

export async function POST(request: Request): Promise<Response> {
  return handleChatCompletions(request);
}
