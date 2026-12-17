export async function fetchNdjsonOrJson<T>(
  input: string,
  init: RequestInit & { onStatus?: (message: string) => void },
): Promise<{ ok: boolean; status: number; data: T }> {
  const { onStatus, headers, ...rest } = init;
  const res = await fetch(input, {
    ...rest,
    headers: {
      ...headers,
      Accept: 'text/event-stream, application/x-ndjson, application/json',
    },
  });

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if ((!contentType.includes('text/event-stream') && !contentType.includes('application/x-ndjson')) || !res.body) {
    const text = await res.text();
    let parsed = {} as T;
    try {
      parsed = (text ? JSON.parse(text) : {}) as T;
    } catch {
      throw new Error(`Request failed with HTTP ${res.status}`);
    }
    return { ok: res.ok, status: res.status, data: parsed };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalResult: { status: number; body: T } | null = null;

  const consumeLine = (rawLine: string) => {
    let line = rawLine.trim();
    if (!line || line.startsWith(':')) return;
    if (line.startsWith('data:')) line = line.slice(5).trim();
    if (!line || line === '[DONE]') return;
    const frame = JSON.parse(line) as { type?: string; message?: string; status?: number; body?: T };
    if (frame.type === 'status' && frame.message && onStatus) {
      onStatus(frame.message);
    } else if (frame.type === 'result') {
      finalResult = { status: frame.status ?? 500, body: (frame.body ?? {}) as T };
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf('\n')) !== -1) {
      consumeLine(buffer.slice(0, nl));
      buffer = buffer.slice(nl + 1);
    }
  }
  buffer += decoder.decode();
  if (buffer.trim()) consumeLine(buffer);

  if (!finalResult) {
    throw new Error(`Stream closed before completion (HTTP ${res.status})`);
  }
  const doneResult = finalResult as { status: number; body: T };
  return {
    ok: doneResult.status >= 200 && doneResult.status < 300,
    status: doneResult.status,
    data: doneResult.body,
  };
}
