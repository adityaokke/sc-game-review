import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildTestServer, testGame, testReview } from '../helpers/build-test-server.js';

describe('HTTP API', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    ({ app } = await buildTestServer());
  });

  afterEach(async () => {
    await app.close();
  });

  describe('GET /health', () => {
    it('reports that the service is up', async () => {
      const response = await app.inject({ method: 'GET', url: '/health' });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ status: 'ok' });
    });
  });

  describe('GET /api/games', () => {
    it('lists games with their review count and average', async () => {
      const response = await app.inject({ method: 'GET', url: '/api/games' });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([{ ...testGame, reviewCount: 1, averageRating: 4 }]);
    });

    it('allows the frontend origin', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/games',
        headers: { origin: 'http://localhost:5173' },
      });

      expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    });
  });

  describe('GET /api/games/:id', () => {
    it('returns the game with its reviews', async () => {
      const response = await app.inject({ method: 'GET', url: `/api/games/${testGame.id}` });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({
        id: testGame.id,
        title: testGame.title,
        reviewCount: 1,
        averageRating: 4,
        reviews: [testReview],
      });
    });

    it('returns 404 for a game that does not exist', async () => {
      const response = await app.inject({ method: 'GET', url: '/api/games/no-such-game' });

      expect(response.statusCode).toBe(404);
      expect(response.json().message).toContain('no-such-game');
    });
  });

  describe('POST /api/games/:id/reviews', () => {
    const validBody = { reviewerName: 'Priya', rating: 5, text: 'Excellent stuff.' };

    it('creates the review and returns it', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/games/${testGame.id}/reviews`,
        payload: validBody,
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toMatchObject({
        gameId: testGame.id,
        reviewerName: 'Priya',
        rating: 5,
        text: 'Excellent stuff.',
      });
      expect(response.json().id).toEqual(expect.any(String));
      expect(response.json().createdAt).toEqual(expect.any(String));
    });

    it('makes the new review visible on the game immediately', async () => {
      await app.inject({
        method: 'POST',
        url: `/api/games/${testGame.id}/reviews`,
        payload: validBody,
      });

      const detail = await app.inject({ method: 'GET', url: `/api/games/${testGame.id}` });

      expect(detail.json().reviewCount).toBe(2);
      expect(detail.json().averageRating).toBe(4.5);
      expect(detail.json().reviews).toHaveLength(2);
    });

    it.each([
      ['a rating above the scale', { ...validBody, rating: 9 }],
      ['a fractional rating', { ...validBody, rating: 2.5 }],
      ['an empty reviewer name', { ...validBody, reviewerName: '  ' }],
      ['empty review text', { ...validBody, text: '' }],
      ['a missing field', { reviewerName: 'Priya' }],
    ])('rejects %s with 400', async (_case, payload) => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/games/${testGame.id}/reviews`,
        payload,
      });

      expect(response.statusCode).toBe(400);
      expect(response.json().issues.length).toBeGreaterThan(0);
    });

    it('names the offending field in the error response', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/games/${testGame.id}/reviews`,
        payload: { ...validBody, rating: 9 },
      });

      expect(response.json().issues).toContainEqual(expect.objectContaining({ field: 'rating' }));
    });

    it('returns 404 when the game does not exist', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/games/no-such-game/reviews',
        payload: validBody,
      });

      expect(response.statusCode).toBe(404);
    });

    it('returns 400 for a malformed JSON body', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/games/${testGame.id}/reviews`,
        headers: { 'content-type': 'application/json' },
        payload: '{ not json',
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('unknown routes', () => {
    it('return a JSON 404 rather than an HTML page', async () => {
      const response = await app.inject({ method: 'GET', url: '/api/nope' });

      expect(response.statusCode).toBe(404);
      expect(response.json().message).toContain('/api/nope');
    });
  });
});
