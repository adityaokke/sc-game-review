/** Mirrors the shapes the backend returns. Kept in one place so a change there
 * surfaces as a type error here rather than as a runtime surprise. */

export interface Game {
  id: string;
  title: string;
  platform: string;
  genre: string;
  releaseYear: number;
}

export interface GameSummary extends Game {
  reviewCount: number;
  /** null when nobody has reviewed the game yet. */
  averageRating: number | null;
}

export interface Review {
  id: string;
  gameId: string;
  reviewerName: string;
  rating: number;
  text: string;
  createdAt: string;
}

export interface GameDetail extends GameSummary {
  reviews: Review[];
}

export interface NewReview {
  reviewerName: string;
  rating: number;
  text: string;
}

/** Field-level detail the API returns alongside a 400. */
export interface ApiIssue {
  field: string;
  message: string;
}
