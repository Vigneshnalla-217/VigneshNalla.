import { handleGitHubActivity } from './_lib/handlers.js';

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

export async function GET(request: Request): Promise<Response> {
  const result = await handleGitHubActivity(extractClientIp(request));
  return Response.json(result.body, { status: result.status, headers: result.headers });
}
