import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const LANG_ICONS = { javascript: '🟨', python: '🐍', java: '☕', typescript: '🔷', cpp: '⚙️', go: '🐹', rust: '🦀', html: '🌐', css: '🎨' };
const LANGUAGES = ['javascript', 'python', 'java', 'typescript', 'cpp', 'go', 'rust', 'html', 'css'];

export default function Dashboard() {
  const [snippets, setSnippets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterLang, setFilterLang] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchSnippets = async (params = {}) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getSnippets(params);
      if (Array.isArray(data)) setSnippets(data);
      else setError('Failed to load snippets.');
    } catch { setError('Cannot connect to server. Is the backend running on port 5001?'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchSnippets(); }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = {};
    if (search) params.search = search;
    if (filterLang) params.language = filterLang;
    if (filterTag) params.tag = filterTag;
    fetchSnippets(params);
  };

  const handleFork = async (e, snippetId) => {
    e.stopPropagation();
    const forked = await api.forkSnippet(snippetId, { authorId: user?.id });
    if (forked._id) navigate(`/snippet/${forked._id}`);
  };

  const timeAgo = (date) => {
    const s = Math.floor((new Date() - new Date(date)) / 1000);
    if (s < 60) return 'just now'; const m = Math.floor(s/60);
    if (m < 60) return `${m}m ago`; const h = Math.floor(m/60);
    if (h < 24) return `${h}h ago`; return `${Math.floor(h/24)}d ago`;
  };

  const getScoreColor = (s) => s >= 80 ? 'var(--success)' : s >= 60 ? 'var(--warning)' : 'var(--danger)';
  const allTags = [...new Set(snippets.flatMap(s => s.tags || []))];

  return (
    <div>
      {/* Hero */}
      <div className="hero">
        <div className="glow-pill"><span className="glow-dot" />AI-Powered · Real-Time · Collaborative</div>
        <h1>Code Review Hub</h1>
        <p className="hero-subtitle">Upload code, get instant AI reviews, collaborate in real-time, track quality trends.</p>
        <div className="flex gap-3 flex-wrap">
          <button className="btn btn-primary btn-lg" onClick={() => navigate('/snippet/new')}>+ Upload Snippet</button>
          <button className="btn btn-secondary btn-lg" onClick={() => navigate(`/profile/${user?.username}`)}>📊 My Analytics</button>
        </div>
      </div>

      {/* Stats Bar */}
      {snippets.length > 0 && (
        <div className="stats-bar">
          <div className="stat-item"><span className="stat-value">{snippets.length}</span><span className="stat-label">Snippets</span></div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--success)' }}>{[...new Set(snippets.map(s => s.language))].length}</span>
            <span className="stat-label">Languages</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--secondary)' }}>{snippets.filter(s => s.author?.username === user?.username).length}</span>
            <span className="stat-label">Your Snippets</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--warning)' }}>
              {snippets.filter(s => s.qualityScore).length > 0
                ? Math.round(snippets.filter(s => s.qualityScore).reduce((a, s) => a + s.qualityScore, 0) / snippets.filter(s => s.qualityScore).length)
                : '—'}
            </span>
            <span className="stat-label">Avg Quality</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--primary)' }}>{snippets.reduce((a, s) => a + (s.forkCount || 0), 0)}</span>
            <span className="stat-label">Total Forks</span>
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <form onSubmit={handleSearch} className="flex gap-3 mb-6 flex-wrap">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search snippets..." style={{ flex: 1, minWidth: '200px', padding: '0.65rem 1rem' }} />
        <select value={filterLang} onChange={e => setFilterLang(e.target.value)} style={{ background: 'rgba(10,15,30,0.8)', minWidth: '140px' }}>
          <option value="">All Languages</option>
          {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
        {allTags.length > 0 && (
          <select value={filterTag} onChange={e => setFilterTag(e.target.value)} style={{ background: 'rgba(10,15,30,0.8)', minWidth: '120px' }}>
            <option value="">All Tags</option>
            {allTags.map(t => <option key={t} value={t}>#{t}</option>)}
          </select>
        )}
        <button type="submit" className="btn btn-primary">Search</button>
        {(search || filterLang || filterTag) && (
          <button type="button" className="btn btn-secondary" onClick={() => { setSearch(''); setFilterLang(''); setFilterTag(''); fetchSnippets(); }}>Clear</button>
        )}
      </form>

      {/* Error */}
      {error && (
        <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: '10px', padding: '1rem 1.5rem', marginBottom: '2rem', color: 'var(--danger)' }}>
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
          <h3>No snippets found</h3>
          <p className="text-muted mt-2">Upload your first code snippet to get started with AI reviews.</p>
          <button className="btn btn-primary mt-4" onClick={() => navigate('/snippet/new')}>Upload First Snippet</button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {snippets.map(snippet => (
            <div key={snippet._id} className="glass-card snippet-card flex flex-col" style={{ minHeight: '180px', cursor: 'pointer' }}
              onClick={() => navigate(`/snippet/${snippet._id}`)}>
              <div className="flex items-start gap-3 mb-3">
                <div className="snippet-lang-icon">{LANG_ICONS[snippet.language] || '📄'}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 style={{ marginBottom: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{snippet.title}</h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-primary">{snippet.language}</span>
                    {!snippet.isPublic && <span className="badge" style={{ background: 'rgba(251,191,36,0.1)', color: 'var(--warning)', border: '1px solid rgba(251,191,36,0.2)', fontSize: '0.7rem' }}>🔒 Private</span>}
                    {snippet.forkedFrom && <span className="badge" style={{ background: 'rgba(129,140,248,0.1)', color: 'var(--secondary)', border: '1px solid rgba(129,140,248,0.2)', fontSize: '0.7rem' }}>🔱 Forked</span>}
                  </div>
                </div>
                {snippet.qualityScore !== null && snippet.qualityScore !== undefined && (
                  <div style={{ textAlign: 'center', flexShrink: 0 }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: getScoreColor(snippet.qualityScore) }}>{snippet.qualityScore}</div>
                    <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>score</div>
                  </div>
                )}
              </div>

              {/* Tags */}
              {snippet.tags?.length > 0 && (
                <div className="flex gap-1 flex-wrap mb-2">
                  {snippet.tags.slice(0, 3).map(t => (
                    <span key={t} style={{ fontSize: '0.7rem', background: 'rgba(56,189,248,0.08)', color: 'var(--primary)', border: '1px solid rgba(56,189,248,0.15)', borderRadius: '4px', padding: '0.05rem 0.4rem' }}>#{t}</span>
                  ))}
                </div>
              )}

              <div className="divider" />
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted">👤 {snippet.author?.username || 'Anonymous'} · {timeAgo(snippet.createdAt)}</span>
                {snippet.forkCount > 0 && <span className="text-xs text-muted">🔱 {snippet.forkCount}</span>}
              </div>

              <div className="flex gap-2 mt-3">
                <button className="btn btn-secondary btn-sm flex-1">View & Review →</button>
                <button className="btn btn-secondary btn-sm" onClick={(e) => handleFork(e, snippet._id)} title="Fork this snippet">🔱</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
