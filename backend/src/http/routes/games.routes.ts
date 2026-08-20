import { PassThrough } from 'node:stream';
import type { FastifyPluginAsync } from 'fastify';
import type { ReviewEmitter } from '../../events/review-emitter.js';
import type { GameService } from '../../services/game.service.js';
import type { ReviewService } from '../../services/review.service.js';

export interface GameRoutesOptions {
  readonly gameService: GameService;
  readonly reviewService: ReviewService;
  readonly emitter: ReviewEmitter;
}

interface GameIdParams {
  readonly id: string;
}

/** Kept well under the typical proxy idle timeout so streams are not cut. */
const HEARTBEAT_INTERVAL_MS = 25_000;

/**
 * Routes are deliberately thin: read the request, call a service, shape the
 * response. Validation and business rules live in the services, and failures
 * are thrown for the error handler to translate.
 */
export const gameRoutes: FastifyPluginAsync<GameRoutesOptions> = async (app, options) => {
  const { gameService, reviewService, emitter } = options;

  app.get('/games', async () => {
    return gameService.listGames();
  });

  app.get<{ Params: GameIdParams }>('/games/:id', async (request) => {
    return gameService.getGameDetail(request.params.id);
  });

  app.post<{ Params: GameIdParams }>('/games/:id/reviews', async (request, reply) => {
    const review = await reviewService.addReview(request.params.id, request.body);

    return reply.status(201).send(review);
  });

  /**
   * Server-sent events carrying reviews added to this game after the client
   * subscribed. The initial list comes from GET /games/:id, so nothing is
   * replayed here.
   */
  app.get<{ Params: GameIdParams }>('/games/:id/reviews/stream', async (request, reply) => {
    const { id } = request.params;

    // Throws NotFoundError before any streaming headers are written.
    await gameService.requireGame(id);

    const stream = new PassThrough();

    const unsubscribe = emitter.subscribe(id, (review) => {
      stream.write(`data: ${JSON.stringify(review)}\n\n`);
    });

    // Comment frames keep idle connections open without reaching the client's
    // message handler.
    const heartbeat = setInterval(() => stream.write(': heartbeat\n\n'), HEARTBEAT_INTERVAL_MS);
    heartbeat.unref();

    request.raw.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
      stream.end();
    });

    stream.write(': connected\n\n');

    return (
      reply
        .header('Content-Type', 'text/event-stream')
        .header('Cache-Control', 'no-cache')
        .header('Connection', 'keep-alive')
        // Nginx and similar proxies buffer responses by default, which would hold
        // events back until the buffer filled.
        .header('X-Accel-Buffering', 'no')
        .send(stream)
    );
  });
};
