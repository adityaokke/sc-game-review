import { describe, expect, it } from 'vitest';
import { RATING_MAX, RATING_MIN } from '../../src/domain/review.js';
import { seedGames, seedReviews } from '../../src/seed/seed-data.js';

describe('seed data', () => {
  it('provides several games so the app is not empty on first run', () => {
    expect(seedGames.length).toBeGreaterThanOrEqual(3);
  });

  it('provides reviews to read', () => {
    expect(seedReviews.length).toBeGreaterThanOrEqual(3);
  });

  it('uses unique game ids', () => {
    expect(new Set(seedGames.map((game) => game.id)).size).toBe(seedGames.length);
  });

  it('uses unique review ids', () => {
    expect(new Set(seedReviews.map((review) => review.id)).size).toBe(seedReviews.length);
  });

  it('only references games that exist', () => {
    const gameIds = new Set(seedGames.map((game) => game.id));
    const orphaned = seedReviews.filter((review) => !gameIds.has(review.gameId));

    expect(orphaned).toEqual([]);
  });

  it('keeps every rating on the scale', () => {
    for (const review of seedReviews) {
      expect(Number.isInteger(review.rating)).toBe(true);
      expect(review.rating).toBeGreaterThanOrEqual(RATING_MIN);
      expect(review.rating).toBeLessThanOrEqual(RATING_MAX);
    }
  });

  it('gives every review a parseable timestamp', () => {
    for (const review of seedReviews) {
      expect(Number.isNaN(Date.parse(review.createdAt))).toBe(false);
    }
  });
});
