import type { Review } from '../domain/review.js';

/** Storage boundary for reviews. See GameRepository for why these are async. */
export interface ReviewRepository {
  /** Reviews for one game, newest first. */
  findByGameId(gameId: string): Promise<Review[]>;
  /** Reviews for several games at once, keyed by game id. */
  findByGameIds(gameIds: readonly string[]): Promise<Map<string, Review[]>>;
  add(review: Review): Promise<Review>;
}
