import type { FastifyInstance } from 'fastify';
import { NotFoundError, ValidationError, type ValidationIssue } from '../domain/errors.js';

/** The single error shape every failing endpoint returns. */
export interface ErrorResponse {
  readonly message: string;
  readonly issues?: readonly ValidationIssue[];
}

/**
 * Translates domain errors into status codes in one place, so route handlers
 * can throw and stay free of HTTP concerns.
 */
export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ValidationError) {
      return reply.status(400).send({ message: error.message, issues: error.issues });
    }

    if (error instanceof NotFoundError) {
      return reply.status(404).send({ message: error.message });
    }

    // Fastify's own client errors: unparseable JSON, wrong content type, and so on.
    const statusCode = clientErrorStatus(error);

    if (statusCode !== undefined) {
      return reply.status(statusCode).send({ message: messageOf(error) });
    }

    request.log.error({ err: error }, 'Unhandled error while serving request');

    return reply.status(500).send({ message: 'Internal Server Error' });
  });

  app.setNotFoundHandler((request, reply) => {
    return reply
      .status(404)
      .send({ message: `Route ${request.method} ${request.url} was not found` });
  });
}

/** Fastify types the thrown value as unknown, so its shape is checked at runtime. */
function clientErrorStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('statusCode' in error)) {
    return undefined;
  }

  const { statusCode } = error as { statusCode: unknown };

  return typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500
    ? statusCode
    : undefined;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Bad Request';
}
