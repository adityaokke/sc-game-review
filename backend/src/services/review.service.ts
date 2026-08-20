import { NotFoundError, ValidationError, type ValidationIssue } from '../domain/errors.js';
import { createReviewSchema, type Review } from '../domain/review.js';
import type { ReviewPublisher } from '../events/review-publisher.js';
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

  /**
   * The publisher is a required argument rather than an optional dependency: a
   * silent default would let the composition root forget it and lose every live
   * update with no compiler or test failure. Callers that genuinely want no
   * fan-out pass noopPublisher and say so.
   */
  constructor(
    private readonly games: GameRepository,
    private readonly reviews: ReviewRepository,
    private readonly publisher: ReviewPublisher,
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

    const created = await this.reviews.add({
      id: this.deps.generateId(),
      gameId,
      reviewerName: parsed.data.reviewerName,
      rating: parsed.data.rating,
      text: parsed.data.text,
      createdAt: this.deps.now().toISOString(),
    });

    // Announced only once the review is stored, so a subscriber can never see a
    // review that a later read would not return.
    this.publisher.publish(created);

    return created;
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
