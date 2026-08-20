import { NotFoundError, ValidationError, type ValidationIssue } from '../domain/errors.js';
import { createReviewSchema, type Review } from '../domain/review.js';
import type { GameRepository } from '../repositories/game.repository.js';
import type { ReviewRepository } from '../repositories/review.repository.js';

/**
 * Clock and id generator are injected so tests can assert on exact values
 * rather than reaching for fake timers.
 */
export interface ReviewServiceDependencies {
  readonly now: () => Date;
  readonly generateId: () => string;
}

const defaultDependencies: ReviewServiceDependencies = {
  now: () => new Date(),
  generateId: () => crypto.randomUUID(),
};

/** Write side of the application: submitting a review for a game. */
export class ReviewService {
  private readonly deps: ReviewServiceDependencies;

  constructor(
    private readonly games: GameRepository,
    private readonly reviews: ReviewRepository,
    dependencies: Partial<ReviewServiceDependencies> = {},
  ) {
    this.deps = { ...defaultDependencies, ...dependencies };
  }

  /**
   * Validates the submission, checks the game exists, then stores the review.
   *
   * @param input unvalidated payload straight from the caller
   * @throws ValidationError when the payload is malformed
   * @throws NotFoundError when no game has that id
   */
  async addReview(gameId: string, input: unknown): Promise<Review> {
    const parsed = createReviewSchema.safeParse(input);

    if (!parsed.success) {
      throw new ValidationError(toIssues(parsed.error.issues));
    }

    const game = await this.games.findById(gameId);

    if (!game) {
      throw new NotFoundError('Game', gameId);
    }

    return this.reviews.add({
      id: this.deps.generateId(),
      gameId,
      reviewerName: parsed.data.reviewerName,
      rating: parsed.data.rating,
      text: parsed.data.text,
      createdAt: this.deps.now().toISOString(),
    });
  }

  async listForGame(gameId: string): Promise<Review[]> {
    return this.reviews.findByGameId(gameId);
  }
}

function toIssues(issues: readonly { path: PropertyKey[]; message: string }[]): ValidationIssue[] {
  return issues.map((issue) => ({
    field: issue.path.map(String).join('.') || '(root)',
    message: issue.message,
  }));
}
