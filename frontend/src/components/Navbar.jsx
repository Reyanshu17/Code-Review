import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <rect width="28" height="28" rx="8" fill="url(#grad)"/>
          <path d="M8 10l4 4-4 4M14 18h6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <defs>
            <linearGradient id="grad" x1="0" y1="0" x2="28" y2="28">
              <stop stopColor="#38bdf8"/>
              <stop offset="1" stopColor="#818cf8"/>
            </linearGradient>
          </defs>
        </svg>
        <span>CodeReview</span>
        <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>AI</span>
      </Link>

      <div className="flex items-center gap-4">
        {user ? (
          <>
            <span className="text-subtle text-sm">
              👤 {user.username}
            </span>
            <Link to="/snippet/new" className="btn btn-primary btn-sm">
              + New Snippet
            </Link>
            <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <Link to="/auth" className="btn btn-primary btn-sm">
            Get Started
          </Link>
        )}
      </div>
    </nav>
  );
}
