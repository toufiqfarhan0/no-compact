export type NdjsonFrame<T = unknown> =
  | { type: 'status'; message: string }
  | { type: 'heartbeat'; ts: number }
  | { type: 'result'; status: number; body: T };

export function wantsNdjsonStream(req: Request): boolean {
  const accept = (req.headers.get('accept') || '').toLowerCase();
  return accept.includes('text/event-stream') || accept.includes('application/x-ndjson');
}

export function createNdjsonStreamResponse<T>(
  runner: (emitStatus: (message: string) => void) => Promise<{ status: number; body: T }>,
  options?: { headers?: Record<string, string>; signal?: AbortSignal },
): Response {
  const encoder = new TextEncoder();
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const safeEnqueue = (frame: NdjsonFrame<T>) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(frame)}\n\n`));
        } catch {
          closed = true;
        }
      };

      const closeStream = () => {
        if (heartbeatTimer) {
          clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // Stream already closed by client abort
          }
        }
      };

      options?.signal?.addEventListener('abort', closeStream, { once: true });
      safeEnqueue({ type: 'status', message: 'Connected to SubQ live runtime...' });
      heartbeatTimer = setInterval(() => {
        safeEnqueue({ type: 'heartbeat', ts: Date.now() });
      }, 3_000);

      try {
        const result = await runner((message) => safeEnqueue({ type: 'status', message }));
        safeEnqueue({ type: 'result', status: result.status, body: result.body });
      } catch (err) {
        safeEnqueue({
          type: 'result',
          status: 500,
          body: { error: err instanceof Error ? err.message : 'Unexpected server stream failure.' } as T,
        });
      } finally {
        options?.signal?.removeEventListener('abort', closeStream);
        closeStream();
      }
    },
    cancel() {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    },
  });

  // Use text/event-stream so edge proxies (Vercel/Cloudflare) never Brotli-buffer small keepalive frames
  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
      ...(options?.headers ?? {}),
    },
  });
}
