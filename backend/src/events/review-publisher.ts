import type { Review } from '../domain/review.js';

/**
 * Announces newly created reviews. The service depends on this narrow interface
 * rather than on the emitter, so it stays unaware of how listeners are served.
 */
export interface ReviewPublisher {
  publish(review: Review): void;
}

/** Used when nobody is listening, so the service can be constructed on its own. */
export const noopPublisher: ReviewPublisher = {
  publish: () => {},
};
