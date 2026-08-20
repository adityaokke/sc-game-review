import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReviewList } from '../../src/components/ReviewList';
import { makeReview, review } from '../helpers/fixtures';

describe('ReviewList', () => {
  it('invites the first review when there are none', () => {
    render(<ReviewList reviews={[]} />);

    expect(screen.getByText(/nobody has reviewed this game yet/i)).toBeInTheDocument();
  });

  it('shows the reviewer, the text and the rating', () => {
    render(<ReviewList reviews={[review]} />);

    expect(screen.getByRole('heading', { name: 'Ari' })).toBeInTheDocument();
    expect(screen.getByText('Rather good.')).toBeInTheDocument();
    expect(screen.getByLabelText('4 out of 5')).toBeInTheDocument();
  });

  it('renders every review', () => {
    render(
      <ReviewList
        reviews={[
          makeReview({ id: 'one', reviewerName: 'One' }),
          makeReview({ id: 'two', reviewerName: 'Two' }),
        ]}
      />,
    );

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('keeps the original timestamp available to machines', () => {
    render(<ReviewList reviews={[review]} />);

    expect(screen.getByText(/2026/).closest('time')).toHaveAttribute('dateTime', review.createdAt);
  });
});
