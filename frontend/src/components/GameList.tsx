import { Link } from 'react-router-dom';
import type { GameSummary } from '../api/types';
import { AverageRating } from './Rating';

export function GameList({ games }: { games: GameSummary[] }) {
  if (games.length === 0) {
    return <p className="text-slate-600">There are no games to review yet.</p>;
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {games.map((game) => (
        <li key={game.id}>
          <Link
            to={`/games/${game.id}`}
            className="block h-full rounded-lg border border-slate-200 bg-white p-4 transition hover:border-slate-400 hover:shadow-sm focus:outline-2 focus:outline-offset-2 focus:outline-slate-900"
          >
            <h2 className="font-medium text-slate-900">{game.title}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {game.platform} &middot; {game.genre} &middot; {game.releaseYear}
            </p>
            <p className="mt-3">
              <AverageRating average={game.averageRating} count={game.reviewCount} />
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
