import { beforeEach, describe, expect, it } from 'vitest';
import { NotFoundError } from '../../src/domain/errors.js';
import type { Game } from '../../src/domain/game.js';
import type { Review } from '../../src/domain/review.js';
import { InMemoryGameRepository } from '../../src/repositories/in-memory-game.repository.js';
import { InMemoryReviewRepository } from '../../src/repositories/in-memory-review.repository.js';
import { GameService } from '../../src/services/game.service.js';

const reviewed: Game = {
  id: 'reviewed',
  title: 'Reviewed Game',
  platform: 'PC',
  genre: 'Puzzle',
  releaseYear: 2020,
};

const unreviewed: Game = {
  id: 'unreviewed',
  title: 'Unreviewed Game',
  platform: 'Switch',
  genre: 'Platformer',
  releaseYear: 2021,
};

function review(id: string, rating: number, createdAt: string): Review {
  return {
    id,
    gameId: reviewed.id,
    reviewerName: 'Reviewer',
    rating,
    text: 'Some words about the game.',
    createdAt,
  };
}

const older = review('older', 3, '2026-01-01T00:00:00.000Z');
const newer = review('newer', 4, '2026-02-01T00:00:00.000Z');

describe('GameService', () => {
  let service: GameService;

  beforeEach(() => {
    service = new GameService(
      new InMemoryGameRepository([reviewed, unreviewed]),
      new InMemoryReviewRepository([older, newer]),
    );
  });

  describe('listGames', () => {
    it('returns every game with its review count and average', async () => {
      const games = await service.listGames();

      expect(games).toEqual([
        { ...reviewed, reviewCount: 2, averageRating: 3.5 },
        { ...unreviewed, reviewCount: 0, averageRating: null },
      ]);
    });

    it('returns an empty list when there are no games', async () => {
      const empty = new GameService(new InMemoryGameRepository(), new InMemoryReviewRepository());

      expect(await empty.listGames()).toEqual([]);
    });

    it('does not include the reviews themselves', async () => {
      const [first] = await service.listGames();

      expect(first).not.toHaveProperty('reviews');
    });
  });

  describe('getGameDetail', () => {
    it('returns the game with its reviews newest first', async () => {
      const detail = await service.getGameDetail(reviewed.id);

      expect(detail.title).toBe(reviewed.title);
      expect(detail.reviewCount).toBe(2);
      expect(detail.averageRating).toBe(3.5);
      expect(detail.reviews.map((r) => r.id)).toEqual(['newer', 'older']);
    });

    it('returns an empty review list for a game nobody has reviewed', async () => {
      const detail = await service.getGameDetail(unreviewed.id);

      expect(detail.reviews).toEqual([]);
      expect(detail.averageRating).toBeNull();
    });

    it('throws NotFoundError for an unknown id', async () => {
      await expect(service.getGameDetail('no-such-game')).rejects.toThrow(NotFoundError);
    });

    it('names the missing resource in the error', async () => {
      const error = await service.getGameDetail('no-such-game').catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(NotFoundError);
      expect((error as NotFoundError).resource).toBe('Game');
      expect((error as NotFoundError).id).toBe('no-such-game');
    });
  });
});
