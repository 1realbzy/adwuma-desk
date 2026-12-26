import { modelsResponse, optionsResponse } from "../../../../server/router";

export async function OPTIONS(): Promise<Response> {
  return optionsResponse();
}

export async function GET(): Promise<Response> {
  return modelsResponse();
}
