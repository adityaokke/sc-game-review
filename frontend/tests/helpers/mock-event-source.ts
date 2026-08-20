import { vi } from 'vitest';

/**
 * jsdom has no EventSource, so tests install this stand-in. It records the urls
 * it was opened with and lets a test push a frame at the subscriber.
 */
export class MockEventSource {
  static instances: MockEventSource[] = [];

  onmessage: ((event: MessageEvent<string>) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  readonly close = vi.fn();

  readonly url: string;

  constructor(url: string) {
    this.url = url;
    MockEventSource.instances.push(this);
  }

  /** Delivers a payload as the server would. */
  emit(payload: unknown): void {
    this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(payload) }));
  }

  /** Delivers a raw frame, for asserting how malformed data is handled. */
  emitRaw(data: string): void {
    this.onmessage?.(new MessageEvent('message', { data }));
  }

  static get latest(): MockEventSource {
    const instance = MockEventSource.instances.at(-1);

    if (!instance) {
      throw new Error('No EventSource was opened');
    }

    return instance;
  }

  static reset(): void {
    MockEventSource.instances = [];
  }
}

export function installMockEventSource(): void {
  MockEventSource.reset();
  vi.stubGlobal('EventSource', MockEventSource);
}
