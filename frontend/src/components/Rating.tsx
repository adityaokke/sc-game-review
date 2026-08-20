export const RATING_MIN = 1;
export const RATING_MAX = 5;

/** Reads a rating out loud for screen readers as well as showing the stars. */
export function Rating({ value }: { value: number }) {
  return (
    <span className="whitespace-nowrap text-amber-600" aria-label={`${value} out of ${RATING_MAX}`}>
      <span aria-hidden="true">
        {'★'.repeat(value)}
        <span className="text-slate-300">{'★'.repeat(RATING_MAX - value)}</span>
      </span>
    </span>
  );
}

/** Average across reviews, or a note that there are none yet. */
export function AverageRating({ average, count }: { average: number | null; count: number }) {
  if (average === null) {
    return <span className="text-sm text-slate-500">No reviews yet</span>;
  }

  return (
    <span className="text-sm text-slate-600">
      <span className="font-medium text-slate-900">{average.toFixed(1)}</span>
      <span aria-hidden="true"> / {RATING_MAX}</span>{' '}
      <span className="text-slate-500">
        ({count} {count === 1 ? 'review' : 'reviews'})
      </span>
    </span>
  );
}
