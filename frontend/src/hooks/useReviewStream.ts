import { useEffect, useRef } from 'react';
import { api } from '../api/client';
import type { Review } from '../api/types';

/**
 * Subscribes to reviews added to a game after this client connected. EventSource
 * reconnects on its own if the connection drops, so there is nothing to retry here.
 *
 * The callback is held in a ref so that an inline function does not tear the
 * stream down and rebuild it on every render, while still calling the newest
 * version rather than a stale closure.
 *
 * @param onReview called for each review; must tolerate one it has already seen,
 *   since whoever posted a review also receives it back over the stream
 */
export function useReviewStream(
  gameId: string | undefined,
  onReview: (review: Review) => void,
): void {
  const onReviewRef = useRef(onReview);

  useEffect(() => {
    onReviewRef.current = onReview;
  });

  useEffect(() => {
    if (gameId === undefined) {
      return;
    }

    const source = new EventSource(api.reviewStreamUrl(gameId));

    source.onmessage = (event: MessageEvent<string>) => {
      try {
        onReviewRef.current(JSON.parse(event.data) as Review);
      } catch {
        // A frame we cannot parse is not worth tearing the stream down for.
      }
    };

    return () => {
      source.close();
    };
  }, [gameId]);
}
