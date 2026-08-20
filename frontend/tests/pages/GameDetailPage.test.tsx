import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../src/api/client';
import { GameDetailPage } from '../../src/pages/GameDetailPage';
import { gameDetail, makeReview, review } from '../helpers/fixtures';
import { installMockEventSource, MockEventSource } from '../helpers/mock-event-source';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={[`/games/${gameDetail.id}`]}>
      <Routes>
        <Route path="/games/:gameId" element={<GameDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('GameDetailPage', () => {
  beforeEach(() => {
    installMockEventSource();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shows the game with its existing reviews', async () => {
    vi.spyOn(api, 'getGame').mockResolvedValue(gameDetail);
    renderPage();

    expect(await screen.findByRole('heading', { name: 'A Game', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: review.reviewerName })).toBeInTheDocument();
  });

  it('reports a game that could not be loaded', async () => {
    vi.spyOn(api, 'getGame').mockRejectedValue(new ApiError(404, "Game 'nope' was not found"));
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(/was not found/i);
  });

  it('appends a review pushed over the stream', async () => {
    vi.spyOn(api, 'getGame').mockResolvedValue(gameDetail);
    renderPage();
    await screen.findByRole('heading', { name: 'A Game', level: 1 });

    MockEventSource.latest.emit(makeReview({ reviewerName: 'Someone else', rating: 5 }));

    expect(await screen.findByRole('heading', { name: 'Someone else' })).toBeInTheDocument();
  });

  it('updates the average when a streamed review arrives', async () => {
    vi.spyOn(api, 'getGame').mockResolvedValue(gameDetail);
    renderPage();
    await screen.findByText('4.0');

    MockEventSource.latest.emit(makeReview({ rating: 5 }));

    // 4 and 5 average to 4.5
    expect(await screen.findByText('4.5')).toBeInTheDocument();
  });

  it('shows a review the reviewer submitted themselves', async () => {
    vi.spyOn(api, 'getGame').mockResolvedValue(gameDetail);
    const submitted = makeReview({ id: 'mine', reviewerName: 'Priya', rating: 5 });
    vi.spyOn(api, 'createReview').mockResolvedValue(submitted);
    renderPage();
    await screen.findByRole('heading', { name: 'A Game', level: 1 });

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/your name/i), 'Priya');
    await user.type(screen.getByLabelText(/your review/i), 'Excellent.');
    await user.click(screen.getByRole('button', { name: /submit review/i }));

    expect(await screen.findByRole('heading', { name: 'Priya' })).toBeInTheDocument();
  });

  it('does not show a review twice when the stream echoes the submission back', async () => {
    vi.spyOn(api, 'getGame').mockResolvedValue(gameDetail);
    const submitted = makeReview({ id: 'mine', reviewerName: 'Priya', rating: 5 });
    vi.spyOn(api, 'createReview').mockResolvedValue(submitted);
    renderPage();
    await screen.findByRole('heading', { name: 'A Game', level: 1 });

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/your name/i), 'Priya');
    await user.type(screen.getByLabelText(/your review/i), 'Excellent.');
    await user.click(screen.getByRole('button', { name: /submit review/i }));
    await screen.findByRole('heading', { name: 'Priya' });

    // The server sends the same review to every subscriber, including its author.
    MockEventSource.latest.emit(submitted);

    await waitFor(() => {
      expect(screen.getAllByRole('heading', { name: 'Priya' })).toHaveLength(1);
    });
  });

  it('links back to the full list', async () => {
    vi.spyOn(api, 'getGame').mockResolvedValue(gameDetail);
    renderPage();

    // Waits for the load to settle first: finishing the test while the request
    // is still pending lets the update land after cleanup has torn the stubs down.
    await screen.findByRole('heading', { name: 'A Game', level: 1 });

    expect(screen.getByRole('link', { name: /all games/i })).toHaveAttribute('href', '/');
  });
});
