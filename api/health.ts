import { handleHealth } from './_lib/handlers.js';

export async function GET(): Promise<Response> {
  const result = await handleHealth();
  return Response.json(result.body, { status: result.status, headers: result.headers });
}
