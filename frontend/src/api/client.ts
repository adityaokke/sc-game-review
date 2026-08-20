import type { ApiIssue, GameDetail, GameSummary, NewReview, Review } from './types';

/** Baked in at build time; see the README for how this is set in Docker. */
const baseUrl: string = import.meta.env['VITE_API_URL'] ?? 'http://localhost:3000';

/** A non-2xx response, carrying the field errors when the API supplied them. */
export class ApiError extends Error {
  // Declared rather than written as constructor parameter properties, which the
  // frontend tsconfig disallows via erasableSyntaxOnly.
  readonly status: number;
  readonly issues: ApiIssue[];

  constructor(status: number, message: string, issues: ApiIssue[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.issues = issues;
  }

  /** The message for one field, if the API blamed it. */
  issueFor(field: string): string | undefined {
    return this.issues.find((issue) => issue.field === field)?.message;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: { 'content-type': 'application/json', ...init?.headers },
    });
  } catch {
    // fetch only rejects when the request never completed.
    throw new ApiError(0, 'Could not reach the server. Is the backend running?');
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  return response.json() as Promise<T>;
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body: unknown = await response.json();

    if (typeof body === 'object' && body !== null && 'message' in body) {
      const { message, issues } = body as { message: string; issues?: ApiIssue[] };

      return new ApiError(response.status, message, issues ?? []);
    }
  } catch {
    // Fall through to the generic message below.
  }

  return new ApiError(response.status, `Request failed with status ${response.status}`);
}

export const api = {
  listGames(signal?: AbortSignal): Promise<GameSummary[]> {
    return request<GameSummary[]>('/api/games', signal ? { signal } : {});
  },

  getGame(id: string, signal?: AbortSignal): Promise<GameDetail> {
    return request<GameDetail>(`/api/games/${encodeURIComponent(id)}`, signal ? { signal } : {});
  },

  createReview(gameId: string, review: NewReview): Promise<Review> {
    return request<Review>(`/api/games/${encodeURIComponent(gameId)}/reviews`, {
      method: 'POST',
      body: JSON.stringify(review),
    });
  },

  /** Endpoint the live-updates hook subscribes to. */
  reviewStreamUrl(gameId: string): string {
    return `${baseUrl}/api/games/${encodeURIComponent(gameId)}/reviews/stream`;
  },
};
