import cors from '@fastify/cors';
import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import type { ReviewEmitter } from '../events/review-emitter.js';
import type { GameService } from '../services/game.service.js';
import type { ReviewService } from '../services/review.service.js';
import { registerErrorHandler } from './error-handler.js';
import { gameRoutes } from './routes/games.routes.js';

export interface ServerOptions {
  readonly gameService: GameService;
  readonly reviewService: ReviewService;
  readonly emitter: ReviewEmitter;
  readonly corsOrigin: string;
  readonly logger?: FastifyServerOptions['logger'];
}

/**
 * Builds the HTTP application without starting it, so tests can drive it
 * through inject() and the entry point can own the listening.
 */
export async function buildServer(options: ServerOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger: options.logger ?? false });

  await app.register(cors, { origin: options.corsOrigin });

  registerErrorHandler(app);

  app.get('/health', async () => ({ status: 'ok' }));

  await app.register(gameRoutes, {
    prefix: '/api',
    gameService: options.gameService,
    reviewService: options.reviewService,
    emitter: options.emitter,
  });

  return app;
}
