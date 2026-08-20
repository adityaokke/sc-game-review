import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useReviewStream } from '../../src/hooks/useReviewStream';
import { installMockEventSource, MockEventSource } from '../helpers/mock-event-source';
import { makeReview } from '../helpers/fixtures';

describe('useReviewStream', () => {
  beforeEach(() => {
    installMockEventSource();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('subscribes to the stream for the given game', () => {
    renderHook(() => useReviewStream('a-game', vi.fn()));

    expect(MockEventSource.latest.url).toMatch(/\/api\/games\/a-game\/reviews\/stream$/);
  });

  it('does not open a stream without a game', () => {
    renderHook(() => useReviewStream(undefined, vi.fn()));

    expect(MockEventSource.instances).toHaveLength(0);
  });

  it('hands each received review to the callback', () => {
    const onReview = vi.fn();
    const incoming = makeReview({ reviewerName: 'Live' });
    renderHook(() => useReviewStream('a-game', onReview));

    MockEventSource.latest.emit(incoming);

    expect(onReview).toHaveBeenCalledWith(incoming);
  });

  it('ignores a frame it cannot parse rather than throwing', () => {
    const onReview = vi.fn();
    renderHook(() => useReviewStream('a-game', onReview));

    expect(() => MockEventSource.latest.emitRaw('not json')).not.toThrow();
    expect(onReview).not.toHaveBeenCalled();
  });

  it('calls the newest callback, not the one from the first render', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ onReview }) => useReviewStream('a-game', onReview), {
      initialProps: { onReview: first },
    });

    rerender({ onReview: second });
    MockEventSource.latest.emit(makeReview());

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('does not reopen the stream when only the callback changes', () => {
    const { rerender } = renderHook(({ onReview }) => useReviewStream('a-game', onReview), {
      initialProps: { onReview: vi.fn() },
    });

    rerender({ onReview: vi.fn() });

    expect(MockEventSource.instances).toHaveLength(1);
  });

  it('closes the old stream and opens a new one when the game changes', () => {
    const { rerender } = renderHook(({ gameId }) => useReviewStream(gameId, vi.fn()), {
      initialProps: { gameId: 'a-game' },
    });
    const first = MockEventSource.latest;

    rerender({ gameId: 'another-game' });

    expect(first.close).toHaveBeenCalled();
    expect(MockEventSource.latest.url).toMatch(/another-game/);
  });

  it('closes the stream when the component unmounts', () => {
    const { unmount } = renderHook(() => useReviewStream('a-game', vi.fn()));
    const source = MockEventSource.latest;

    unmount();

    expect(source.close).toHaveBeenCalled();
  });
});
