import './Nav.css';

const VIEWS = [
  { id: 'rankings', label: 'Leaderboard' },
  { id: 'player', label: 'Players' },
  { id: 'compare', label: 'Compare' },
  { id: 'eras', label: 'Eras' },
  { id: 'viz', label: 'Charts' },
  { id: 'methodology', label: 'Method' },
];

export function Crown({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 18" aria-hidden="true">
      <path d="M1 17 L1 4 L7 10 L12 1 L17 10 L23 4 L23 17 Z" fill="currentColor" />
    </svg>
  );
}

export default function Nav({ view, setView }) {
  return (
    <header className="nav">
      <div className="nav-inner">
        <button className="nav-brand" onClick={() => setView('rankings')} aria-label="REIGN, go to the leaderboard">
          <Crown className="nav-crown" />
          <span className="nav-word">REIGN</span>
        </button>
        <nav className="nav-tabs" aria-label="Sections">
          {VIEWS.map(v => (
            <button
              key={v.id}
              className={`nav-tab${view === v.id ? ' active' : ''}`}
              aria-current={view === v.id ? 'page' : undefined}
              onClick={() => setView(v.id)}
            >
              {v.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
