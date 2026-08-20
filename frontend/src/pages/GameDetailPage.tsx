import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { GameDetail, Review } from '../api/types';
import { AverageRating } from '../components/Rating';
import { ReviewForm } from '../components/ReviewForm';
import { ReviewList } from '../components/ReviewList';
import { useAsync } from '../hooks/useAsync';
import { useReviewStream } from '../hooks/useReviewStream';

export function GameDetailPage() {
  const { gameId = '' } = useParams<{ gameId: string }>();
  const load = useCallback((signal: AbortSignal) => api.getGame(gameId, signal), [gameId]);
  const { data: game, error, isLoading, setData } = useAsync<GameDetail>(load, gameId);

  /**
   * Both the submit response and the live stream deliver the same review to
   * whoever posted it, so this drops one it already holds.
   */
  const addReview = useCallback(
    (review: Review) => {
      setData((current) =>
        current.reviews.some((existing) => existing.id === review.id)
          ? current
          : withReview(current, review),
      );
    },
    [setData],
  );

  useReviewStream(game ? gameId : undefined, addReview);

  return (
    <section>
      <Link to="/" className="text-sm text-slate-600 underline hover:text-slate-900">
        &larr; All games
      </Link>

      {isLoading && <p className="mt-4 text-slate-600">Loading game…</p>}
      {error && (
        <p role="alert" className="mt-4 text-red-700">
          {error.message}
        </p>
      )}

      {game && (
        <>
          <header className="mt-4">
            <h1 className="text-2xl font-semibold text-slate-900">{game.title}</h1>
            <p className="mt-1 text-slate-600">
              {game.platform} &middot; {game.genre} &middot; {game.releaseYear}
            </p>
            <p className="mt-2">
              <AverageRating average={game.averageRating} count={game.reviewCount} />
            </p>
          </header>

          <div className="mt-8 grid gap-8 lg:grid-cols-[2fr_1fr]">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Reviews</h2>
              <div className="mt-3">
                <ReviewList reviews={game.reviews} />
              </div>
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-900">Write a review</h2>
              <div className="mt-3">
                <ReviewForm gameId={game.id} onSubmitted={addReview} />
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

/** Newest first, with the count and average kept consistent with the list. */
function withReview(game: GameDetail, review: Review): GameDetail {
  const reviews = [review, ...game.reviews];
  const total = reviews.reduce((sum, current) => sum + current.rating, 0);

  return {
    ...game,
    reviews,
    reviewCount: reviews.length,
    averageRating: Math.round((total / reviews.length) * 10) / 10,
  };
}
