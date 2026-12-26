import { handleChatCompletions, optionsResponse } from "../../../../../server/router";

export async function OPTIONS(): Promise<Response> {
  return optionsResponse();
}

export async function POST(request: Request): Promise<Response> {
  return handleChatCompletions(request);
}
