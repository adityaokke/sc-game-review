import { beforeEach, describe, expect, it } from 'vitest';
import { NotFoundError, ValidationError } from '../../src/domain/errors.js';
import type { Game } from '../../src/domain/game.js';
import { noopPublisher, type ReviewPublisher } from '../../src/events/review-publisher.js';
import type { Review } from '../../src/domain/review.js';
import { InMemoryGameRepository } from '../../src/repositories/in-memory-game.repository.js';
import { InMemoryReviewRepository } from '../../src/repositories/in-memory-review.repository.js';
import { ReviewService } from '../../src/services/review.service.js';

const game: Game = {
  id: 'a-game',
  title: 'A Game',
  platform: 'PC',
  genre: 'Puzzle',
  releaseYear: 2020,
};

const submittedAt = new Date('2026-06-20T12:00:00.000Z');
const validInput = { reviewerName: 'Ari', rating: 5, text: 'Superb.' };

/** Records what the service announced, so publishing can be asserted on. */
function recordingPublisher(): ReviewPublisher & { published: Review[] } {
  const published: Review[] = [];

  return { published, publish: (review) => void published.push(review) };
}

describe('ReviewService.addReview', () => {
  let reviews: InMemoryReviewRepository;
  let publisher: ReturnType<typeof recordingPublisher>;
  let service: ReviewService;

  beforeEach(() => {
    reviews = new InMemoryReviewRepository();
    publisher = recordingPublisher();
    service = new ReviewService(new InMemoryGameRepository([game]), reviews, publisher, {
      now: () => submittedAt,
      generateId: () => 'generated-id',
    });
  });

  it('stores the review and returns it with a server-assigned id and timestamp', async () => {
    const created = await service.addReview(game.id, validInput);

    expect(created).toEqual({
      id: 'generated-id',
      gameId: game.id,
      reviewerName: 'Ari',
      rating: 5,
      text: 'Superb.',
      createdAt: submittedAt.toISOString(),
    });
    expect(await reviews.findByGameId(game.id)).toEqual([created]);
  });

  it('ignores any id or timestamp the client tries to supply', async () => {
    const created = await service.addReview(game.id, {
      ...validInput,
      id: 'client-chosen',
      gameId: 'another-game',
      createdAt: '1999-01-01T00:00:00.000Z',
    });

    expect(created.id).toBe('generated-id');
    expect(created.gameId).toBe(game.id);
    expect(created.createdAt).toBe(submittedAt.toISOString());
  });

  it('trims whitespace before storing', async () => {
    const created = await service.addReview(game.id, {
      ...validInput,
      reviewerName: '  Ari  ',
      text: '  Superb.  ',
    });

    expect(created.reviewerName).toBe('Ari');
    expect(created.text).toBe('Superb.');
  });

  it('rejects an invalid rating and stores nothing', async () => {
    await expect(service.addReview(game.id, { ...validInput, rating: 9 })).rejects.toThrow(
      ValidationError,
    );

    expect(await reviews.findByGameId(game.id)).toEqual([]);
  });

  it('reports which field failed validation', async () => {
    const error = await service
      .addReview(game.id, { reviewerName: '', rating: 9, text: '' })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).issues.map((issue) => issue.field).sort()).toEqual([
      'rating',
      'reviewerName',
      'text',
    ]);
  });

  it('rejects a review for a game that does not exist', async () => {
    await expect(service.addReview('no-such-game', validInput)).rejects.toThrow(NotFoundError);
  });

  it('validates the payload before looking the game up', async () => {
    // An invalid payload for an unknown game should report the payload problem,
    // so the caller fixes the real issue first.
    await expect(service.addReview('no-such-game', { rating: 99 })).rejects.toThrow(
      ValidationError,
    );
  });

  it('keeps reviews from different games apart', async () => {
    const twoGames = new InMemoryGameRepository([game, { ...game, id: 'other-game' }]);
    const isolated = new ReviewService(twoGames, reviews, noopPublisher);

    await isolated.addReview(game.id, validInput);

    expect(await isolated.listForGame(game.id)).toHaveLength(1);
    expect(await isolated.listForGame('other-game')).toHaveLength(0);
  });

  it('generates a distinct id for each review by default', async () => {
    const withRealIds = new ReviewService(
      new InMemoryGameRepository([game]),
      reviews,
      noopPublisher,
    );

    const first = await withRealIds.addReview(game.id, validInput);
    const second = await withRealIds.addReview(game.id, validInput);

    expect(first.id).not.toBe(second.id);
  });

  describe('publishing', () => {
    it('announces the stored review so subscribers can be told', async () => {
      const created = await service.addReview(game.id, validInput);

      expect(publisher.published).toEqual([created]);
    });

    it('announces nothing when validation fails', async () => {
      await expect(service.addReview(game.id, { ...validInput, rating: 9 })).rejects.toThrow();

      expect(publisher.published).toEqual([]);
    });

    it('announces nothing when the game does not exist', async () => {
      await expect(service.addReview('no-such-game', validInput)).rejects.toThrow();

      expect(publisher.published).toEqual([]);
    });

    it('announces only after the review is retrievable', async () => {
      const seen: number[] = [];
      const checking: ReviewPublisher = {
        publish: () => void reviews.findByGameId(game.id).then((r) => seen.push(r.length)),
      };
      const withCheck = new ReviewService(new InMemoryGameRepository([game]), reviews, checking);

      await withCheck.addReview(game.id, validInput);
      await new Promise((resolve) => setImmediate(resolve));

      expect(seen).toEqual([1]);
    });
  });
});
