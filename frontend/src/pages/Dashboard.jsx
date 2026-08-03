import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const LANG_ICONS = {
  javascript: '🟨',
  python: '🐍',
  java: '☕',
  typescript: '🔷',
  cpp: '⚙️',
  go: '🐹',
  rust: '🦀',
};

export default function Dashboard() {
  const [snippets, setSnippets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchSnippets();
  }, []);

  const fetchSnippets = async () => {
    setLoading(true);
    try {
      const data = await api.getSnippets();
      if (Array.isArray(data)) {
        setSnippets(data);
      } else {
        setError('Failed to load snippets.');
      }
    } catch (err) {
      setError('Cannot connect to server. Is the backend running on port 5000?');
    } finally {
      setLoading(false);
    }
  };

  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    if (seconds < 60) return 'just now';
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <div>
      {/* Hero */}
      <div className="hero">
        <div className="glow-pill">
          <span className="glow-dot"></span>
          AI-Powered · Real-Time · Collaborative
        </div>
        <h1>Your Code Snippets</h1>
        <p className="hero-subtitle">
          Upload code, get instant AI reviews, and collaborate with your team in real time.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('/snippet/new')}>
          + Upload New Snippet
        </button>
      </div>

      {/* Stats Bar */}
      {snippets.length > 0 && (
        <div className="stats-bar">
          <div className="stat-item">
            <span className="stat-value">{snippets.length}</span>
            <span className="stat-label">Total Snippets</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--success)' }}>
              {[...new Set(snippets.map(s => s.language))].length}
            </span>
            <span className="stat-label">Languages</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--secondary)' }}>
              {snippets.filter(s => s.author?.username === user?.username).length}
            </span>
            <span className="stat-label">Your Snippets</span>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{
          background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)',
          borderRadius: '10px', padding: '1rem 1.5rem', marginBottom: '2rem', color: 'var(--danger)'
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* Snippets Grid */}
      {loading ? (
        <div className="flex justify-center items-center" style={{ minHeight: '200px', gap: '1rem' }}>
          <span className="spinner" style={{ width: 32, height: 32 }} />
          <span className="text-muted">Loading snippets...</span>
        </div>
      ) : snippets.length === 0 ? (
        <div className="glass-card empty-state">
          <div className="empty-state-icon">📂</div>
          <h3>No snippets yet</h3>
          <p className="text-muted mt-2">Upload your first code snippet to get started with AI reviews.</p>
          <button className="btn btn-primary mt-4" onClick={() => navigate('/snippet/new')}>
            Upload First Snippet
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {snippets.map(snippet => (
            <div
              key={snippet._id}
              className="glass-card snippet-card flex flex-col"
              style={{ minHeight: '160px', cursor: 'pointer' }}
              onClick={() => navigate(`/snippet/${snippet._id}`)}
            >
              <div className="flex items-start gap-3 mb-4">
                <div className="snippet-lang-icon">
                  {LANG_ICONS[snippet.language] || '📄'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 style={{ marginBottom: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {snippet.title}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="badge badge-primary">{snippet.language}</span>
                  </div>
                </div>
              </div>

              <div className="divider" />

              <div className="flex justify-between items-center">
                <span className="text-xs text-muted">
                  👤 {snippet.author?.username || 'Anonymous'}
                </span>
                <span className="text-xs text-muted">
                  {snippet.createdAt ? timeAgo(snippet.createdAt) : ''}
                </span>
              </div>

              <button
                className="btn btn-secondary btn-sm mt-4"
                style={{ alignSelf: 'flex-end' }}
              >
                View & Review →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
