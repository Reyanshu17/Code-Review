export default function QualityScore({ score, breakdown, summary }) {
  if (score === null || score === undefined) return null;

  const getColor = (s) => {
    if (s >= 80) return 'var(--success)';
    if (s >= 60) return 'var(--warning)';
    return 'var(--danger)';
  };

  const getLabel = (s) => {
    if (s >= 90) return 'Excellent';
    if (s >= 75) return 'Good';
    if (s >= 60) return 'Fair';
    if (s >= 40) return 'Needs Work';
    return 'Poor';
  };

  const metrics = [
    { key: 'readability', label: 'Readability', icon: '📖' },
    { key: 'performance', label: 'Performance', icon: '⚡' },
    { key: 'security', label: 'Security', icon: '🔒' },
    { key: 'bestPractices', label: 'Best Practices', icon: '✅' },
  ];

  const circumference = 2 * Math.PI * 36;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <div className="card-flat" style={{ marginBottom: '1rem' }}>
      <div className="flex items-center gap-4 mb-3">
        {/* Circular Score */}
        <div style={{ position: 'relative', width: '80px', height: '80px', flexShrink: 0 }}>
          <svg width="80" height="80" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="40" cy="40" r="36" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
            <circle
              cx="40" cy="40" r="36" fill="none"
              stroke={getColor(score)} strokeWidth="6"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 1s ease' }}
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '1.2rem', fontWeight: 700, color: getColor(score), lineHeight: 1 }}>{score}</span>
            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>/100</span>
          </div>
        </div>

        <div style={{ flex: 1 }}>
          <div className="flex items-center gap-2 mb-1">
            <strong style={{ fontSize: '0.9rem' }}>Quality Score</strong>
            <span className="badge" style={{ background: `${getColor(score)}22`, color: getColor(score), border: `1px solid ${getColor(score)}44`, fontSize: '0.7rem' }}>
              {getLabel(score)}
            </span>
          </div>
          {summary && <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{summary}</p>}
        </div>
      </div>

      {/* Breakdown bars */}
      {breakdown && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          {metrics.map(m => (
            breakdown[m.key] !== undefined && (
              <div key={m.key}>
                <div className="flex justify-between items-center mb-1" style={{ fontSize: '0.75rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{m.icon} {m.label}</span>
                  <span style={{ color: getColor(breakdown[m.key]), fontWeight: 600 }}>{breakdown[m.key]}</span>
                </div>
                <div style={{ height: '4px', background: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', width: `${breakdown[m.key]}%`,
                    background: getColor(breakdown[m.key]),
                    borderRadius: '2px',
                    transition: 'width 1s ease',
                  }} />
                </div>
              </div>
            )
          ))}
        </div>
      )}
    </div>
  );
}
