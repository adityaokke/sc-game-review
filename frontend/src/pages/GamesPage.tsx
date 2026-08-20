import { useCallback } from 'react';
import { api } from '../api/client';
import { GameList } from '../components/GameList';
import { useAsync } from '../hooks/useAsync';

export function GamesPage() {
  const load = useCallback((signal: AbortSignal) => api.listGames(signal), []);
  const { data: games, error, isLoading } = useAsync(load, 'games');

  return (
    <section>
      <h1 className="text-2xl font-semibold text-slate-900">Games</h1>
      <p className="mt-1 text-slate-600">Pick a game to read its reviews or add your own.</p>

      <div className="mt-6">
        {isLoading && <p className="text-slate-600">Loading games…</p>}
        {error && (
          <p role="alert" className="text-red-700">
            {error.message}
          </p>
        )}
        {games && <GameList games={games} />}
      </div>
    </section>
  );
}
