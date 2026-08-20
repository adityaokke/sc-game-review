import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { GameList } from '../../src/components/GameList';
import { gameSummary } from '../helpers/fixtures';

function renderList(games = [gameSummary]) {
  return render(
    <MemoryRouter>
      <GameList games={games} />
    </MemoryRouter>,
  );
}

describe('GameList', () => {
  it('says so when there is nothing to show', () => {
    renderList([]);

    expect(screen.getByText(/no games to review yet/i)).toBeInTheDocument();
  });

  it('links each game to its own page', () => {
    renderList();

    expect(screen.getByRole('link', { name: /A Game/ })).toHaveAttribute('href', '/games/a-game');
  });

  it('shows the average rating and review count', () => {
    renderList();

    expect(screen.getByText('4.0')).toBeInTheDocument();
    expect(screen.getByText(/1 review\b/)).toBeInTheDocument();
  });

  it('says when a game has no reviews rather than showing a zero', () => {
    renderList([{ ...gameSummary, reviewCount: 0, averageRating: null }]);

    expect(screen.getByText(/no reviews yet/i)).toBeInTheDocument();
    expect(screen.queryByText('0.0')).not.toBeInTheDocument();
  });
});
