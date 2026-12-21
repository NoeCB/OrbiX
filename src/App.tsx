import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StarfieldBackground } from './components/StarfieldBackground';
import { LobbyPage } from './pages/LobbyPage';
import { PlayPage } from './pages/PlayPage';
import { AdminPage } from './pages/AdminPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#070B19] text-slate-100">
        <StarfieldBackground />
        <Routes>
          <Route path="/" element={<LobbyPage />} />
          <Route path="/play/:roomCode" element={<PlayPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
