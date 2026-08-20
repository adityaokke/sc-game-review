import type { Review } from '../domain/review.js';
import type { ReviewRepository } from './review.repository.js';

/**
 * Reviews held in a flat array. Data lives for the lifetime of the process; a
 * restart returns the app to its seeded state.
 */
export class InMemoryReviewRepository implements ReviewRepository {
  private readonly reviews: Review[];

  constructor(reviews: readonly Review[] = []) {
    this.reviews = [...reviews];
  }

  async findByGameId(gameId: string): Promise<Review[]> {
    return this.reviews.filter((review) => review.gameId === gameId).sort(newestFirst);
  }

  async findByGameIds(gameIds: readonly string[]): Promise<Map<string, Review[]>> {
    const wanted = new Set(gameIds);
    const grouped = new Map<string, Review[]>(gameIds.map((id) => [id, []]));

    for (const review of this.reviews) {
      if (!wanted.has(review.gameId)) {
        continue;
      }
      grouped.get(review.gameId)?.push(review);
    }

    for (const reviews of grouped.values()) {
      reviews.sort(newestFirst);
    }

    return grouped;
  }

  async add(review: Review): Promise<Review> {
    this.reviews.push(review);

    return review;
  }
}

/** Newest first, falling back to id so the order is stable within one millisecond. */
function newestFirst(a: Review, b: Review): number {
  const byDate = b.createdAt.localeCompare(a.createdAt);

  return byDate !== 0 ? byDate : b.id.localeCompare(a.id);
}
