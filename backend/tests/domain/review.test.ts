import { describe, expect, it } from 'vitest';
import { averageRating, createReviewSchema, type Review } from '../../src/domain/review.js';

function review(rating: number): Review {
  return {
    id: `review-${rating}`,
    gameId: 'a-game',
    reviewerName: 'Reviewer',
    rating,
    text: 'Some words about the game.',
    createdAt: '2026-06-01T00:00:00.000Z',
  };
}

describe('averageRating', () => {
  it('is null when there are no reviews', () => {
    expect(averageRating([])).toBeNull();
  });

  it('is the rating itself for a single review', () => {
    expect(averageRating([review(4)])).toBe(4);
  });

  it('rounds to one decimal place', () => {
    // whole number, exact half, and a value that needs rounding
    expect(averageRating([review(4), review(5), review(3)])).toBe(4);
    expect(averageRating([review(5), review(4)])).toBe(4.5);
    expect(averageRating([review(5), review(4), review(4)])).toBe(4.3);
  });
});

describe('createReviewSchema', () => {
  const valid = { reviewerName: 'Ari', rating: 4, text: 'Genuinely good.' };

  it('accepts a well formed review', () => {
    expect(createReviewSchema.parse(valid)).toEqual(valid);
  });

  it('trims surrounding whitespace', () => {
    const parsed = createReviewSchema.parse({
      ...valid,
      reviewerName: '  Ari  ',
      text: '  Genuinely good.  ',
    });

    expect(parsed.reviewerName).toBe('Ari');
    expect(parsed.text).toBe('Genuinely good.');
  });

  it.each([
    ['an empty reviewer name', { ...valid, reviewerName: '' }],
    ['a whitespace-only reviewer name', { ...valid, reviewerName: '   ' }],
    ['an empty review text', { ...valid, text: '' }],
    ['a rating below the scale', { ...valid, rating: 0 }],
    ['a rating above the scale', { ...valid, rating: 6 }],
    ['a fractional rating', { ...valid, rating: 3.5 }],
    ['a rating sent as a string', { ...valid, rating: '4' }],
    ['a missing field', { reviewerName: 'Ari', rating: 4 }],
  ])('rejects %s', (_case, input) => {
    expect(createReviewSchema.safeParse(input).success).toBe(false);
  });

  it('rejects a reviewer name longer than 60 characters', () => {
    expect(createReviewSchema.safeParse({ ...valid, reviewerName: 'a'.repeat(61) }).success).toBe(
      false,
    );
  });

  it('rejects review text longer than 2000 characters', () => {
    expect(createReviewSchema.safeParse({ ...valid, text: 'a'.repeat(2001) }).success).toBe(false);
  });
});
