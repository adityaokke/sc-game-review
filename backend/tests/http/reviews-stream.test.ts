import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ReviewEmitter } from '../../src/events/review-emitter.js';
import { buildTestServer, testGame } from '../helpers/build-test-server.js';
import { openSseClient } from '../helpers/sse-client.js';

const otherGame = { ...testGame, id: 'other-game', title: 'Other Game' };

/**
 * These run against a listening server rather than inject(), because inject
 * buffers the whole response and a stream never finishes.
 */
describe('GET /api/games/:id/reviews/stream', () => {
  let app: FastifyInstance;
  let emitter: ReviewEmitter;
  let baseUrl: string;

  beforeEach(async () => {
    ({ app, emitter } = await buildTestServer([testGame, otherGame], []));
    baseUrl = await app.listen({ port: 0, host: '127.0.0.1' });
  });

  afterEach(async () => {
    await app.close();
  });

  async function postReview(gameId: string, reviewerName: string): Promise<void> {
    const response = await fetch(`${baseUrl}/api/games/${gameId}/reviews`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reviewerName, rating: 5, text: 'Posted by another client.' }),
    });

    expect(response.status).toBe(201);
  }

  it('delivers a review submitted by a different client', async () => {
    const client = await openSseClient(`${baseUrl}/api/games/${testGame.id}/reviews/stream`);

    try {
      const received = client.next();
      await postReview(testGame.id, 'Priya');

      expect(await received).toMatchObject({
        gameId: testGame.id,
        reviewerName: 'Priya',
        rating: 5,
      });
    } finally {
      client.close();
    }
  });

  it('delivers reviews in the order they were submitted', async () => {
    const client = await openSseClient(`${baseUrl}/api/games/${testGame.id}/reviews/stream`);

    try {
      const first = client.next();
      await postReview(testGame.id, 'First');
      expect(await first).toMatchObject({ reviewerName: 'First' });

      const second = client.next();
      await postReview(testGame.id, 'Second');
      expect(await second).toMatchObject({ reviewerName: 'Second' });
    } finally {
      client.close();
    }
  });

  it('reaches every subscriber watching the same game', async () => {
    const one = await openSseClient(`${baseUrl}/api/games/${testGame.id}/reviews/stream`);
    const two = await openSseClient(`${baseUrl}/api/games/${testGame.id}/reviews/stream`);

    try {
      const both = Promise.all([one.next(), two.next()]);
      await postReview(testGame.id, 'Broadcast');

      for (const received of await both) {
        expect(received).toMatchObject({ reviewerName: 'Broadcast' });
      }
    } finally {
      one.close();
      two.close();
    }
  });

  it('does not deliver reviews belonging to another game', async () => {
    const client = await openSseClient(`${baseUrl}/api/games/${testGame.id}/reviews/stream`);

    try {
      const received = client.next();
      await postReview(otherGame.id, 'Wrong game');
      await postReview(testGame.id, 'Right game');

      expect(await received).toMatchObject({
        gameId: testGame.id,
        reviewerName: 'Right game',
      });
    } finally {
      client.close();
    }
  });

  it('returns 404 for a game that does not exist', async () => {
    const response = await fetch(`${baseUrl}/api/games/no-such-game/reviews/stream`);

    expect(response.status).toBe(404);
    await response.body?.cancel();
  });

  it('stops listening once the client disconnects', async () => {
    const client = await openSseClient(`${baseUrl}/api/games/${testGame.id}/reviews/stream`);

    const received = client.next();
    await postReview(testGame.id, 'Before disconnect');
    await received;

    expect(emitter.subscriberCount(testGame.id)).toBe(1);

    client.close();

    await expect.poll(() => emitter.subscriberCount(testGame.id), { timeout: 2000 }).toBe(0);
  });
});
