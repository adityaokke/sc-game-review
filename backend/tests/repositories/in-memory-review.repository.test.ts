import { beforeEach, describe, expect, it } from 'vitest';
import type { Review } from '../../src/domain/review.js';
import { InMemoryReviewRepository } from '../../src/repositories/in-memory-review.repository.js';

function review(overrides: Partial<Review> & Pick<Review, 'id' | 'gameId' | 'createdAt'>): Review {
  return {
    reviewerName: 'Reviewer',
    rating: 4,
    text: 'Some words about the game.',
    ...overrides,
  };
}

const older = review({ id: 'older', gameId: 'game-a', createdAt: '2026-01-01T00:00:00.000Z' });
const newer = review({ id: 'newer', gameId: 'game-a', createdAt: '2026-02-01T00:00:00.000Z' });
const otherGame = review({ id: 'other', gameId: 'game-b', createdAt: '2026-01-15T00:00:00.000Z' });

describe('InMemoryReviewRepository', () => {
  let repository: InMemoryReviewRepository;

  beforeEach(() => {
    repository = new InMemoryReviewRepository([older, newer, otherGame]);
  });

  describe('findByGameId', () => {
    it('returns only that game, newest first', async () => {
      const found = await repository.findByGameId('game-a');

      expect(found.map((r) => r.id)).toEqual(['newer', 'older']);
    });

    it('returns an empty list for a game with no reviews', async () => {
      expect(await repository.findByGameId('game-with-nothing')).toEqual([]);
    });
  });

  describe('findByGameIds', () => {
    it('groups reviews by game id', async () => {
      const grouped = await repository.findByGameIds(['game-a', 'game-b']);

      expect(grouped.get('game-a')?.map((r) => r.id)).toEqual(['newer', 'older']);
      expect(grouped.get('game-b')?.map((r) => r.id)).toEqual(['other']);
    });

    it('includes an empty entry for games without reviews', async () => {
      const grouped = await repository.findByGameIds(['game-a', 'game-empty']);

      expect(grouped.get('game-empty')).toEqual([]);
    });
  });

  describe('add', () => {
    it('makes the review retrievable and puts it first', async () => {
      const added = review({
        id: 'newest',
        gameId: 'game-a',
        createdAt: '2026-03-01T00:00:00.000Z',
      });

      expect(await repository.add(added)).toEqual(added);
      expect((await repository.findByGameId('game-a')).map((r) => r.id)).toEqual([
        'newest',
        'newer',
        'older',
      ]);
    });

    it('orders reviews sharing a timestamp deterministically', async () => {
      const sameInstant = '2026-04-01T00:00:00.000Z';
      await repository.add(review({ id: 'aaa', gameId: 'game-c', createdAt: sameInstant }));
      await repository.add(review({ id: 'zzz', gameId: 'game-c', createdAt: sameInstant }));

      expect((await repository.findByGameId('game-c')).map((r) => r.id)).toEqual(['zzz', 'aaa']);
    });
  });

  it('does not let the caller mutate the seeded array afterwards', async () => {
    const seed = [older];
    const isolated = new InMemoryReviewRepository(seed);
    seed.push(newer);

    expect(await isolated.findByGameId('game-a')).toHaveLength(1);
  });
});
