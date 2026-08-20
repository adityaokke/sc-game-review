/**
 * Minimal server-sent events reader. Node has no EventSource, and the browser
 * one cannot be pointed at an arbitrary test port, so the frames are parsed by
 * hand: each is terminated by a blank line, and lines starting with a colon are
 * comments that carry no payload.
 */
export interface SseClient {
  /** Resolves with the next JSON payload, skipping comment frames. */
  next(): Promise<unknown>;
  close(): void;
}

export async function openSseClient(url: string): Promise<SseClient> {
  const controller = new AbortController();
  const response = await fetch(url, {
    headers: { accept: 'text/event-stream' },
    signal: controller.signal,
  });

  if (!response.ok) {
    throw new Error(`Stream request failed with ${response.status}`);
  }

  const body = response.body;

  if (!body) {
    throw new Error('Stream response had no body');
  }

  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  return {
    async next(): Promise<unknown> {
      for (;;) {
        const boundary = buffer.indexOf('\n\n');

        if (boundary === -1) {
          const { value, done } = await reader.read();

          if (done) {
            throw new Error('Stream closed before an event arrived');
          }

          buffer += decoder.decode(value, { stream: true });
          continue;
        }

        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);

        const data = frame
          .split('\n')
          .filter((line) => line.startsWith('data: '))
          .map((line) => line.slice('data: '.length))
          .join('\n');

        if (data.length > 0) {
          return JSON.parse(data);
        }
      }
    },
    close(): void {
      controller.abort();
    },
  };
}
