import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler } from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

ChartJS.register(ArcElement, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

const PALETTE = ['#38bdf8', '#818cf8', '#4ade80', '#f87171', '#fbbf24', '#f472b6', '#34d399', '#a78bfa'];
const LANG_ICONS = { javascript: '🟨', python: '🐍', java: '☕', typescript: '🔷', cpp: '⚙️', go: '🐹', rust: '🦀', html: '🌐', css: '🎨' };

export default function Analytics() {
  const { username } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const targetUser = username || user?.username;

  useEffect(() => {
    if (!targetUser) return;
    setLoading(true);
    api.getProfile(targetUser)
      .then(d => { if (d.user) setData(d); else setError('Profile not found.'); })
      .catch(() => setError('Cannot connect to server.'))
      .finally(() => setLoading(false));
  }, [targetUser]);

  if (!targetUser) return <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}><p>Please log in first.</p></div>;

  if (loading) return (
    <div className="flex justify-center items-center" style={{ minHeight: '300px', gap: '1rem' }}>
      <span className="spinner" style={{ width: 32, height: 32 }} /><span className="text-muted">Loading analytics...</span>
    </div>
  );

  if (error || !data) return (
    <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
      <div style={{ fontSize: '3rem' }}>⚠️</div><h3>{error || 'Profile not found'}</h3>
      <button className="btn btn-primary mt-4" onClick={() => navigate('/')}>Back</button>
    </div>
  );

  const { stats, snippets } = data;

  // Donut chart data — language breakdown
  const langEntries = Object.entries(stats.languageBreakdown || {});
  const doughnutData = {
    labels: langEntries.map(([l]) => l),
    datasets: [{
      data: langEntries.map(([, v]) => v),
      backgroundColor: PALETTE.slice(0, langEntries.length),
      borderColor: 'rgba(0,0,0,0)',
      borderWidth: 0,
    }],
  };

  // Line chart — quality scores over time (snippets that have scores)
  const scored = snippets.filter(s => s.qualityScore).slice(-10);
  const lineData = {
    labels: scored.map(s => s.title.slice(0, 12) + (s.title.length > 12 ? '...' : '')),
    datasets: [{
      label: 'Quality Score',
      data: scored.map(s => s.qualityScore),
      borderColor: '#38bdf8',
      backgroundColor: 'rgba(56, 189, 248, 0.08)',
      tension: 0.4,
      fill: true,
      pointBackgroundColor: '#38bdf8',
      pointRadius: 5,
    }],
  };

  const chartOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#94a3b8', font: { family: 'Inter' } } } },
    scales: {
      x: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.04)' } },
      y: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.04)' }, min: 0, max: 100 },
    },
  };

  const donutOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'right', labels: { color: '#94a3b8', padding: 12, font: { family: 'Inter', size: 12 } } } },
  };

  const getScoreColor = (s) => s >= 80 ? 'var(--success)' : s >= 60 ? 'var(--warning)' : 'var(--danger)';

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/')}>← Back</button>
        <h2 style={{ margin: 0 }}>📊 Analytics — @{targetUser}</h2>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Snippets', value: stats.totalSnippets, icon: '📄', color: 'var(--primary)' },
          { label: 'Total Comments', value: stats.totalComments, icon: '💬', color: 'var(--secondary)' },
          { label: 'Avg Quality Score', value: stats.avgQualityScore || '—', icon: '⭐', color: getScoreColor(stats.avgQualityScore) },
        ].map((s, i) => (
          <div key={i} className="glass-card" style={{ textAlign: 'center', padding: '1.5rem' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{s.icon}</div>
            <div style={{ fontSize: '2.2rem', fontWeight: 700, color: s.color, marginBottom: '0.25rem' }}>{s.value}</div>
            <div className="text-muted text-sm">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Language Breakdown */}
        <div className="glass-card">
          <h3>Language Breakdown</h3>
          {langEntries.length > 0 ? (
            <div style={{ height: '220px' }}>
              <Doughnut data={doughnutData} options={donutOpts} />
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '2rem' }}><p className="text-muted">No data yet</p></div>
          )}
        </div>

        {/* Quality Score Trend */}
        <div className="glass-card">
          <h3>Quality Score Trend</h3>
          {scored.length > 1 ? (
            <div style={{ height: '220px' }}>
              <Line data={lineData} options={chartOpts} />
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <p className="text-muted">Review more snippets to see your quality trend!</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Snippets */}
      <div className="glass-card">
        <h3 style={{ marginBottom: '1rem' }}>Recent Snippets</h3>
        {snippets.length === 0 ? (
          <div className="empty-state" style={{ padding: '2rem' }}><p className="text-muted">No snippets yet.</p></div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {snippets.slice(0, 8).map(s => (
              <div key={s._id} className="card-flat flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => navigate(`/snippet/${s._id}`)}>
                <span style={{ fontSize: '1.3rem' }}>{LANG_ICONS[s.language] || '📄'}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 600, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</p>
                  <span className="text-xs text-muted">{new Date(s.createdAt).toLocaleDateString()}</span>
                </div>
                <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>{s.language}</span>
                {s.qualityScore !== null && s.qualityScore !== undefined && (
                  <span style={{ fontWeight: 700, color: getScoreColor(s.qualityScore), fontSize: '0.9rem', minWidth: '32px', textAlign: 'right' }}>{s.qualityScore}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
