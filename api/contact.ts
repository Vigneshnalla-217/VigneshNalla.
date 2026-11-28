import { handleContactSubmission } from './_lib/handlers.js';

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

export async function POST(request: Request): Promise<Response> {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ delivered: false, error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const result = await handleContactSubmission(body, extractClientIp(request));
  return Response.json(result.body, { status: result.status, headers: result.headers });
}
