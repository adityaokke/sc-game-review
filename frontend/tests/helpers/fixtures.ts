import type { GameDetail, GameSummary, Review } from '../../src/api/types';

export const gameSummary: GameSummary = {
  id: 'a-game',
  title: 'A Game',
  platform: 'PC',
  genre: 'Puzzle',
  releaseYear: 2020,
  reviewCount: 1,
  averageRating: 4,
};

export const review: Review = {
  id: 'existing-review',
  gameId: 'a-game',
  reviewerName: 'Ari',
  rating: 4,
  text: 'Rather good.',
  createdAt: '2026-06-01T00:00:00.000Z',
};

export const gameDetail: GameDetail = { ...gameSummary, reviews: [review] };

export function makeReview(overrides: Partial<Review> = {}): Review {
  return { ...review, id: `review-${Math.random()}`, ...overrides };
}
