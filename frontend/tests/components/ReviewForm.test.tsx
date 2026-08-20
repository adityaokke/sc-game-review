import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../src/api/client';
import { ReviewForm } from '../../src/components/ReviewForm';
import { makeReview } from '../helpers/fixtures';

describe('ReviewForm', () => {
  const onSubmitted = vi.fn();

  beforeEach(() => {
    onSubmitted.mockClear();
    render(<ReviewForm gameId="a-game" onSubmitted={onSubmitted} />);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function fillIn(name: string, text: string, rating = '4') {
    const user = userEvent.setup();

    // user.type rejects an empty string, and leaving a field blank is exactly
    // what some of these cases need.
    if (name !== '') {
      await user.type(screen.getByLabelText(/your name/i), name);
    }

    if (text !== '') {
      await user.type(screen.getByLabelText(/your review/i), text);
    }

    await user.click(screen.getByRole('radio', { name: rating }));

    return user;
  }

  it('offers the whole rating scale', () => {
    expect(screen.getAllByRole('radio')).toHaveLength(5);
  });

  it('sends what was typed and reports the created review', async () => {
    const created = makeReview({ reviewerName: 'Priya', rating: 4, text: 'Very good.' });
    const createReview = vi.spyOn(api, 'createReview').mockResolvedValue(created);

    const user = await fillIn('Priya', 'Very good.');
    await user.click(screen.getByRole('button', { name: /submit review/i }));

    await waitFor(() => {
      expect(createReview).toHaveBeenCalledWith('a-game', {
        reviewerName: 'Priya',
        rating: 4,
        text: 'Very good.',
      });
    });
    expect(onSubmitted).toHaveBeenCalledWith(created);
  });

  it('clears the fields after a successful submission', async () => {
    vi.spyOn(api, 'createReview').mockResolvedValue(makeReview());

    const user = await fillIn('Priya', 'Very good.');
    await user.click(screen.getByRole('button', { name: /submit review/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/your name/i)).toHaveValue('');
    });
    expect(screen.getByLabelText(/your review/i)).toHaveValue('');
  });

  it('disables the form while the request is in flight', async () => {
    let release: (review: ReturnType<typeof makeReview>) => void = () => {};
    vi.spyOn(api, 'createReview').mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }),
    );

    const user = await fillIn('Priya', 'Very good.');
    await user.click(screen.getByRole('button', { name: /submit review/i }));

    const button = screen.getByRole('button', { name: /submitting/i });
    expect(button).toBeDisabled();
    expect(screen.getByLabelText(/your name/i)).toBeDisabled();

    release(makeReview());
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /submit review/i })).toBeEnabled();
    });
  });

  it('submits only once even if the button is clicked twice', async () => {
    const createReview = vi
      .spyOn(api, 'createReview')
      .mockReturnValue(new Promise(() => {}) as Promise<ReturnType<typeof makeReview>>);

    const user = await fillIn('Priya', 'Very good.');
    const button = screen.getByRole('button', { name: /submit review/i });
    await user.click(button);
    await user.click(button);

    expect(createReview).toHaveBeenCalledTimes(1);
  });

  it('shows the field error the API reported', async () => {
    vi.spyOn(api, 'createReview').mockRejectedValue(
      new ApiError(400, 'The submitted data is invalid', [
        { field: 'reviewerName', message: 'Reviewer name is required' },
      ]),
    );

    const user = await fillIn('', 'Very good.');
    await user.click(screen.getByRole('button', { name: /submit review/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Reviewer name is required');
    expect(screen.getByLabelText(/your name/i)).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmitted).not.toHaveBeenCalled();
  });

  it('shows a general message when the request fails without field detail', async () => {
    vi.spyOn(api, 'createReview').mockRejectedValue(
      new ApiError(0, 'Could not reach the server. Is the backend running?'),
    );

    const user = await fillIn('Priya', 'Very good.');
    await user.click(screen.getByRole('button', { name: /submit review/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not reach the server/i);
  });

  it('lets the reviewer try again after a failure', async () => {
    const createReview = vi
      .spyOn(api, 'createReview')
      .mockRejectedValueOnce(new ApiError(500, 'Internal Server Error'))
      .mockResolvedValueOnce(makeReview());

    const user = await fillIn('Priya', 'Very good.');
    await user.click(screen.getByRole('button', { name: /submit review/i }));
    await screen.findByRole('alert');

    await user.click(screen.getByRole('button', { name: /submit review/i }));

    await waitFor(() => {
      expect(createReview).toHaveBeenCalledTimes(2);
    });
    expect(onSubmitted).toHaveBeenCalledTimes(1);
  });
});
