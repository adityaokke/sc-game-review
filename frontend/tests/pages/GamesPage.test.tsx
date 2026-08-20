import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../src/api/client';
import { GamesPage } from '../../src/pages/GamesPage';
import { gameSummary } from '../helpers/fixtures';

function renderPage() {
  return render(
    <MemoryRouter>
      <GamesPage />
    </MemoryRouter>,
  );
}

describe('GamesPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the games once they load', async () => {
    vi.spyOn(api, 'listGames').mockResolvedValue([gameSummary]);
    renderPage();

    expect(await screen.findByRole('link', { name: /A Game/ })).toBeInTheDocument();
  });

  it('says it is loading before they arrive', () => {
    vi.spyOn(api, 'listGames').mockReturnValue(new Promise(() => {}));
    renderPage();

    expect(screen.getByText(/loading games/i)).toBeInTheDocument();
  });

  it('reports a failure to reach the backend', async () => {
    vi.spyOn(api, 'listGames').mockRejectedValue(
      new ApiError(0, 'Could not reach the server. Is the backend running?'),
    );
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not reach the server/i);
  });
});
