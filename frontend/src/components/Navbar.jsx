import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <rect width="28" height="28" rx="8" fill="url(#nbg)"/>
          <path d="M8 10l4 4-4 4M14 18h6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <defs>
            <linearGradient id="nbg" x1="0" y1="0" x2="28" y2="28">
              <stop stopColor="#38bdf8"/><stop offset="1" stopColor="#818cf8"/>
            </linearGradient>
          </defs>
        </svg>
        <span>CodeReview</span>
        <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>AI</span>
      </Link>

      <div className="flex items-center gap-3">
        {user ? (
          <>
            <button className="btn-ghost text-sm flex items-center gap-1" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-subtle)', padding: '0.4rem 0.5rem' }}
              onClick={() => navigate(`/profile/${user.username}`)}>
              📊 Analytics
            </button>
            <Link to="/snippet/new" className="btn btn-primary btn-sm">+ New Snippet</Link>
            <NotificationBell />
            <div className="flex items-center gap-2" style={{ borderLeft: '1px solid var(--glass-border)', paddingLeft: '0.75rem' }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg, #38bdf8, #818cf8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 700, color: 'white', cursor: 'pointer' }}
                onClick={() => navigate(`/profile/${user.username}`)}>
                {user.username[0].toUpperCase()}
              </div>
              <span className="text-subtle text-sm" style={{ cursor: 'pointer' }} onClick={() => navigate(`/profile/${user.username}`)}>
                {user.username}
              </span>
              <button className="btn btn-secondary btn-sm" onClick={() => { logout(); navigate('/auth'); }}>Logout</button>
            </div>
          </>
        ) : (
          <Link to="/auth" className="btn btn-primary btn-sm">Get Started</Link>
        )}
      </div>
    </nav>
  );
}
