import type { FastifyInstance } from 'fastify';
import type { Game } from '../../src/domain/game.js';
import type { Review } from '../../src/domain/review.js';
import { ReviewEmitter } from '../../src/events/review-emitter.js';
import { InMemoryGameRepository } from '../../src/repositories/in-memory-game.repository.js';
import { InMemoryReviewRepository } from '../../src/repositories/in-memory-review.repository.js';
import { GameService } from '../../src/services/game.service.js';
import { ReviewService } from '../../src/services/review.service.js';
import { buildServer } from '../../src/http/server.js';

export const testGame: Game = {
  id: 'a-game',
  title: 'A Game',
  platform: 'PC',
  genre: 'Puzzle',
  releaseYear: 2020,
};

export const testReview: Review = {
  id: 'existing-review',
  gameId: testGame.id,
  reviewerName: 'Ari',
  rating: 4,
  text: 'Rather good.',
  createdAt: '2026-06-01T00:00:00.000Z',
};

export interface TestServer {
  readonly app: FastifyInstance;
  readonly emitter: ReviewEmitter;
}

/** Wires the real application graph over in-memory storage. */
export async function buildTestServer(
  games: readonly Game[] = [testGame],
  reviews: readonly Review[] = [testReview],
): Promise<TestServer> {
  const gameRepository = new InMemoryGameRepository(games);
  const reviewRepository = new InMemoryReviewRepository(reviews);
  const emitter = new ReviewEmitter();

  const app = await buildServer({
    gameService: new GameService(gameRepository, reviewRepository),
    reviewService: new ReviewService(gameRepository, reviewRepository, emitter),
    emitter,
    corsOrigin: 'http://localhost:5173',
  });

  return { app, emitter };
}
