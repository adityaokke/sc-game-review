import { z } from 'zod';

export const RATING_MIN = 1;
export const RATING_MAX = 5;

const REVIEWER_NAME_MAX = 60;
const REVIEW_TEXT_MAX = 2000;

/** A single review written by one reviewer for one game. */
export interface Review {
  readonly id: string;
  readonly gameId: string;
  readonly reviewerName: string;
  /** Whole number between RATING_MIN and RATING_MAX inclusive. */
  readonly rating: number;
  readonly text: string;
  /** ISO 8601 timestamp of when the review was submitted. */
  readonly createdAt: string;
}

/**
 * What a client is allowed to send when submitting a review. The id, gameId and
 * createdAt are assigned by the server, so they are deliberately absent here.
 */
export const createReviewSchema = z.object({
  reviewerName: z.string().trim().min(1, 'Reviewer name is required').max(REVIEWER_NAME_MAX),
  rating: z
    .number()
    .int('Rating must be a whole number')
    .min(RATING_MIN, `Rating must be at least ${RATING_MIN}`)
    .max(RATING_MAX, `Rating must be at most ${RATING_MAX}`),
  text: z.string().trim().min(1, 'Review text is required').max(REVIEW_TEXT_MAX),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

/**
 * Mean rating rounded to one decimal place, or null when there is nothing to
 * average. Kept as a pure function so it can be tested without a repository.
 */
export function averageRating(reviews: readonly Review[]): number | null {
  if (reviews.length === 0) {
    return null;
  }

  const total = reviews.reduce((sum, review) => sum + review.rating, 0);

  return Math.round((total / reviews.length) * 10) / 10;
}
