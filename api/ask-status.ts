import { handleAskStatus } from './_lib/askHandler.js';

export function GET(): Response {
  const result = handleAskStatus();
  return Response.json(result.body, { status: result.status, headers: result.headers });
}
