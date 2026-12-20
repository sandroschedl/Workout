import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom';
import { LibraryPage } from './pages/LibraryPage';
import { ExercisePage } from './pages/ExercisePage';
import { RoutinesPage } from './pages/RoutinesPage';
import { PlayerPage } from './pages/PlayerPage';
import { FiguresDevPage } from './pages/FiguresDevPage';
import { HistoryPage } from './pages/HistoryPage';
import './styles.css';

function App() {
  return (
    <HashRouter>
      <nav className="topbar">
        <NavLink to="/" className="brand" end>
          <span aria-hidden>◐</span> Workout
        </NavLink>
        <div className="nav-links">
          <NavLink to="/" end>
            Exercises
          </NavLink>
          <NavLink to="/routines">Routines</NavLink>
          <NavLink to="/history">History</NavLink>
        </div>
      </nav>
      <main className="container">
        <Routes>
          <Route path="/" element={<LibraryPage />} />
          <Route path="/exercise/:id" element={<ExercisePage />} />
          <Route path="/routines" element={<RoutinesPage />} />
          <Route path="/play/:routineId" element={<PlayerPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/dev/figures" element={<FiguresDevPage />} />
          <Route path="*" element={<LibraryPage />} />
        </Routes>
      </main>
      <footer className="footer container muted small">
        For general fitness only, not medical advice. Move within a pain-free range and stop if anything hurts; if you
        have an injury, check with a physiotherapist or doctor first.
      </footer>
    </HashRouter>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
