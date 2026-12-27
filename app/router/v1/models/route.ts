import { modelsResponse, optionsResponse } from "../../../../server/router";

export async function OPTIONS(request: Request): Promise<Response> {
  return optionsResponse(request);
}

export async function GET(request: Request): Promise<Response> {
  return modelsResponse(request);
}
