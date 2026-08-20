import type { Review } from '../domain/review.js';
import type { ReviewPublisher } from './review-publisher.js';

type Listener = (review: Review) => void;

/**
 * In-process fan-out of new reviews, grouped by game so a subscriber watching
 * one game is never woken by another. Backs the SSE endpoint.
 */
export class ReviewEmitter implements ReviewPublisher {
  private readonly listenersByGame = new Map<string, Set<Listener>>();

  /** @returns a function that removes the listener again. */
  subscribe(gameId: string, listener: Listener): () => void {
    const listeners = this.listenersByGame.get(gameId) ?? new Set<Listener>();
    listeners.add(listener);
    this.listenersByGame.set(gameId, listeners);

    return () => {
      listeners.delete(listener);

      if (listeners.size === 0) {
        this.listenersByGame.delete(gameId);
      }
    };
  }

  publish(review: Review): void {
    // Copied so a listener unsubscribing during delivery cannot disturb the loop.
    const listeners = [...(this.listenersByGame.get(review.gameId) ?? [])];

    for (const listener of listeners) {
      listener(review);
    }
  }

  subscriberCount(gameId: string): number {
    return this.listenersByGame.get(gameId)?.size ?? 0;
  }
}
