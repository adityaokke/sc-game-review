import { Route, Routes } from 'react-router-dom';
import { GameDetailPage } from './pages/GameDetailPage';
import { GamesPage } from './pages/GamesPage';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-4xl px-4 py-10">
        <Routes>
          <Route path="/" element={<GamesPage />} />
          <Route path="/games/:gameId" element={<GameDetailPage />} />
          <Route path="*" element={<p className="text-slate-600">That page does not exist.</p>} />
        </Routes>
      </main>
    </div>
  );
}
