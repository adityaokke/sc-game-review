import { loadConfig } from './config.js';
import { ReviewEmitter } from './events/review-emitter.js';
import { InMemoryGameRepository } from './repositories/in-memory-game.repository.js';
import { InMemoryReviewRepository } from './repositories/in-memory-review.repository.js';
import { seedGames, seedReviews } from './seed/seed-data.js';
import { GameService } from './services/game.service.js';
import { ReviewService } from './services/review.service.js';
import { buildServer } from './http/server.js';

/**
 * Composition root: this is the only place that decides which implementations
 * the application runs with.
 */
async function main(): Promise<void> {
  const config = loadConfig();

  const games = new InMemoryGameRepository(seedGames);
  const reviews = new InMemoryReviewRepository(seedReviews);
  const emitter = new ReviewEmitter();

  const app = await buildServer({
    gameService: new GameService(games, reviews),
    reviewService: new ReviewService(games, reviews, emitter),
    emitter,
    corsOrigin: config.corsOrigin,
    logger: { level: process.env['LOG_LEVEL'] ?? 'info' },
  });

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(signal, () => {
      app.log.info(`Received ${signal}, shutting down`);
      void app.close().then(() => process.exit(0));
    });
  }

  await app.listen({ port: config.port, host: config.host });
}

main().catch((error: unknown) => {
  console.error('Failed to start the server', error);
  process.exit(1);
});
