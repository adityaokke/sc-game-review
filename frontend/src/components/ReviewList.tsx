import type { Review } from '../api/types';
import { Rating } from './Rating';

export function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return <p className="text-slate-600">Nobody has reviewed this game yet. Be the first.</p>;
  }

  return (
    <ul className="space-y-3">
      {reviews.map((review) => (
        <li key={review.id} className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-medium text-slate-900">{review.reviewerName}</h3>
            <Rating value={review.rating} />
          </div>
          <p className="mt-2 whitespace-pre-line text-slate-700">{review.text}</p>
          <p className="mt-2 text-xs text-slate-500">
            <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
          </p>
        </li>
      ))}
    </ul>
  );
}

function formatDate(iso: string): string {
  const parsed = new Date(iso);

  return Number.isNaN(parsed.getTime())
    ? iso
    : parsed.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
