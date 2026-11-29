import {
  collectAskJsonReply,
  formatSseChunk,
  handleAskStatus,
  prepareAskRequest,
} from './_lib/askHandler.js';

export function GET(): Response {
  const result = handleAskStatus();
  return Response.json(result.body, { status: result.status, headers: result.headers });
}

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

const MAX_VERCEL_BODY_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request): Promise<Response> {
  const rawContentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(rawContentLength) && rawContentLength > MAX_VERCEL_BODY_BYTES) {
    return Response.json(
      {
        error: 'Upload is too large (max 5 MB). Please compress or attach fewer files.',
        code: 'validation',
      },
      { status: 413 }
    );
  }

  let body: Record<string, unknown> = {};
  try {
    const rawText = await request.text();
    if (Buffer.byteLength(rawText, 'utf8') > MAX_VERCEL_BODY_BYTES) {
      return Response.json(
        {
          error: 'Upload is too large (max 5 MB). Please compress or attach fewer files.',
          code: 'validation',
        },
        { status: 413 }
      );
    }
    body = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const prepared = prepareAskRequest(body, extractClientIp(request));
  if (prepared.kind === 'http-error') {
    return Response.json(prepared.body, {
      status: prepared.status,
      headers: prepared.headers,
    });
  }

  const accept = request.headers.get('accept') || '';
  const wantsJsonOnly =
    body.stream === false ||
    (accept.includes('application/json') && !accept.includes('text/event-stream'));

  if (wantsJsonOnly) {
    const controller = new AbortController();
    request.signal.addEventListener('abort', () => controller.abort(), { once: true });
    const jsonResult = await collectAskJsonReply(prepared.run, controller.signal);
    return Response.json(jsonResult.body, { status: jsonResult.status });
  }

  const encoder = new TextEncoder();
  const controller = new AbortController();

  request.signal.addEventListener('abort', () => controller.abort(), { once: true });

  const stream = new ReadableStream<Uint8Array>({
    async start(streamController) {
      const send = (chunk: string) => {
        try {
          streamController.enqueue(encoder.encode(chunk));
        } catch {
          controller.abort();
        }
      };

      const keepalive = setInterval(() => {
        if (!controller.signal.aborted) {
          send(': keepalive\n\n');
        }
      }, 4000);

      try {
        await prepared.run((evt) => send(formatSseChunk(evt)), controller.signal);
      } catch {
        send(
          formatSseChunk({
            event: 'error',
            data: {
              error: "I'm busy right now. Please try again in a minute, or email Vignesh.",
              canRetry: true,
            },
          })
        );
      } finally {
        clearInterval(keepalive);
        try {
          streamController.close();
        } catch {
          // Stream already closed
        }
      }
    },
    cancel() {
      controller.abort();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
