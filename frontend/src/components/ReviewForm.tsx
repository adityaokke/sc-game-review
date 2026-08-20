import { useState, type FormEvent } from 'react';
import { ApiError, api } from '../api/client';
import type { Review } from '../api/types';
import { RATING_MAX, RATING_MIN } from './Rating';

const ratings = Array.from({ length: RATING_MAX - RATING_MIN + 1 }, (_, i) => RATING_MIN + i);

interface ReviewFormProps {
  gameId: string;
  /** Called with the created review so the page can show it straight away. */
  onSubmitted: (review: Review) => void;
}

export function ReviewForm({ gameId, onSubmitted }: ReviewFormProps) {
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(RATING_MAX);
  const [text, setText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | undefined>(undefined);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setError(undefined);

    try {
      const created = await api.createReview(gameId, { reviewerName, rating, text });

      onSubmitted(created);
      setReviewerName('');
      setText('');
      setRating(RATING_MAX);
    } catch (caught: unknown) {
      setError(
        caught instanceof ApiError ? caught : new ApiError(0, 'Something went wrong. Try again.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="reviewerName" className="block text-sm font-medium text-slate-900">
          Your name
        </label>
        <input
          id="reviewerName"
          name="reviewerName"
          value={reviewerName}
          onChange={(event) => setReviewerName(event.target.value)}
          disabled={isSubmitting}
          aria-invalid={error?.issueFor('reviewerName') !== undefined}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 disabled:bg-slate-100"
        />
        <FieldError message={error?.issueFor('reviewerName')} />
      </div>

      <fieldset disabled={isSubmitting}>
        <legend className="text-sm font-medium text-slate-900">Rating</legend>
        <div className="mt-1 flex gap-4">
          {ratings.map((value) => (
            <label key={value} className="flex items-center gap-1.5 text-slate-700">
              <input
                type="radio"
                name="rating"
                value={value}
                checked={rating === value}
                onChange={() => setRating(value)}
              />
              {value}
            </label>
          ))}
        </div>
        <FieldError message={error?.issueFor('rating')} />
      </fieldset>

      <div>
        <label htmlFor="text" className="block text-sm font-medium text-slate-900">
          Your review
        </label>
        <textarea
          id="text"
          name="text"
          rows={4}
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={isSubmitting}
          aria-invalid={error?.issueFor('text') !== undefined}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 disabled:bg-slate-100"
        />
        <FieldError message={error?.issueFor('text')} />
      </div>

      {error !== undefined && error.issues.length === 0 && (
        <p role="alert" className="text-sm text-red-700">
          {error.message}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white transition hover:bg-slate-700 disabled:bg-slate-400"
      >
        {isSubmitting ? 'Submitting…' : 'Submit review'}
      </button>
    </form>
  );
}

function FieldError({ message }: { message: string | undefined }) {
  if (message === undefined) {
    return null;
  }

  return (
    <p role="alert" className="mt-1 text-sm text-red-700">
      {message}
    </p>
  );
}
