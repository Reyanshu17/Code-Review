import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { io } from 'socket.io-client';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import CommentThread from '../components/CommentThread';
import QualityScore from '../components/QualityScore';
import AIChat from '../components/AIChat';

const LANGUAGES = ['javascript', 'python', 'java', 'typescript', 'cpp', 'go', 'rust', 'html', 'css'];
const COMMON_TAGS = ['bug', 'optimization', 'architecture', 'security', 'review', 'question'];

export default function SnippetEditor() {
  const { id } = useParams();
  const isNew = id === 'new';
  const { user } = useAuth();
  const navigate = useNavigate();

  const [snippet, setSnippet] = useState(null);
  const [code, setCode] = useState('// Start coding here...\n');
  const [language, setLanguage] = useState('javascript');
  const [title, setTitle] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [commentLine, setCommentLine] = useState(1);
  const [loading, setLoading] = useState(!isNew);
  const [aiLoading, setAiLoading] = useState(false);
  const [fixLoading, setFixLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [liveUsers, setLiveUsers] = useState([]);
  const [qualityScore, setQualityScore] = useState(null);
  const [qualityBreakdown, setQualityBreakdown] = useState(null);
  const [qualitySummary, setQualitySummary] = useState('');
  const [activeTab, setActiveTab] = useState('comments'); // 'comments' | 'history' | 'fix'
  const [versions, setVersions] = useState([]);
  const [fixResult, setFixResult] = useState(null);
  const [explainResult, setExplainResult] = useState(null);
  const [showExplainPopup, setShowExplainPopup] = useState(false);
  const [filterResolved, setFilterResolved] = useState(false);

  const socketRef = useRef(null);
  const editorRef = useRef(null);
  const commentsEndRef = useRef(null);
  const lastCodeRef = useRef('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3500); };

  // ── Socket setup ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (isNew) return;
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';
    const socket = io(socketUrl);
    socketRef.current = socket;

    socket.emit('join_snippet', { snippetId: id, username: user?.username });
    socket.on('room_users', (users) => setLiveUsers(users));
    socket.on('receive_comment', (c) => {
      setComments(prev => [...prev, c]);
      commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
    socket.on('receive_resolve', ({ commentId, resolved }) => {
      setComments(prev => prev.map(c => c._id === commentId ? { ...c, resolved } : c));
    });
    socket.on('receive_reaction', ({ commentId }) => {
      // Re-fetch comment or just update locally
    });
    // Collaborative code sync
    socket.on('receive_code_change', ({ code: incomingCode, user: remoteUser }) => {
      if (incomingCode !== lastCodeRef.current) {
        lastCodeRef.current = incomingCode;
        setCode(incomingCode);
      }
    });

    return () => socket.close();
  }, [id, isNew, user]);

  // ── Fetch snippet ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (isNew) return;
    fetchSnippet();
  }, [id, isNew]);

  const fetchSnippet = async () => {
    setLoading(true);
    try {
      const data = await api.getSnippet(id);
      if (data.snippet) {
        setSnippet(data.snippet);
        setCode(data.snippet.code);
        setLanguage(data.snippet.language);
        setTitle(data.snippet.title);
        setTags(data.snippet.tags || []);
        setIsPublic(data.snippet.isPublic !== false);
        setComments(data.comments || []);
        if (data.snippet.qualityScore) {
          setQualityScore(data.snippet.qualityScore);
          setQualityBreakdown(data.snippet.qualityBreakdown);
        }
      } else setError('Snippet not found.');
    } catch { setError('Failed to load snippet. Is the backend running?'); }
    finally { setLoading(false); }
  };

  // ── Code change with collaborative broadcast ───────────────────────────────
  const handleCodeChange = (val) => {
    const v = val || '';
    setCode(v);
    lastCodeRef.current = v;
    socketRef.current?.emit('code_change', { snippetId: id, code: v });
  };

  // ── Save (version history) ─────────────────────────────────────────────────
  const handleSave = async () => {
    if (!snippet?._id) return;
    setSaving(true);
    try {
      const updated = await api.updateSnippet(id, { code, title, isPublic, tags, authorId: user?.id });
      setSnippet(updated);
      showToast('✅ Snippet saved — version created!');
    } catch { showToast('❌ Failed to save.'); }
    finally { setSaving(false); }
  };

  // ── Create new snippet ─────────────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) { setError('Title is required.'); return; }
    setSaving(true);
    setError('');
    try {
      const data = await api.createSnippet({ title, code, language, authorId: user?.id, isPublic, tags });
      if (data._id) navigate(`/snippet/${data._id}`, { replace: true });
      else setError(data.msg || 'Failed to create.');
    } catch { setError('Failed to save. Is the backend running?'); }
    finally { setSaving(false); }
  };

  // ── Add comment ────────────────────────────────────────────────────────────
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      const c = await api.addComment(id, { lineNumber: commentLine, text: commentText, authorId: user?.id });
      if (c._id) {
        setComments(prev => [...prev, c]);
        socketRef.current?.emit('new_comment', { ...c, snippetId: id });
        setCommentText('');
        commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        showToast('✅ Comment posted!');
      }
    } catch { showToast('❌ Failed to post comment.'); }
  };

  // ── AI Review ─────────────────────────────────────────────────────────────
  const handleAIReview = async () => {
    setAiLoading(true);
    showToast('🤖 AI is analyzing your code...');
    try {
      const res = await api.requestAIReview(id);
      if (res.comments?.length > 0) {
        setComments(prev => [...prev, ...res.comments]);
        res.comments.forEach(c => socketRef.current?.emit('new_comment', { ...c, snippetId: id }));
      }
      if (res.qualityScore !== undefined) {
        setQualityScore(res.qualityScore);
        setQualityBreakdown(res.breakdown);
        setQualitySummary(res.summary || '');
      }
      showToast(`✨ AI review complete! ${res.comments?.length || 0} comment(s) added.`);
      commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } catch { showToast('❌ AI review failed. Check your Gemini API key in backend/.env'); }
    finally { setAiLoading(false); }
  };

  // ── AI Auto-Fix ───────────────────────────────────────────────────────────
  const handleAIFix = async () => {
    setFixLoading(true);
    setActiveTab('fix');
    showToast('🔧 AI is generating a fix...');
    try {
      const res = await api.aiFix(id, '');
      setFixResult(res);
      showToast('✅ AI fix ready!');
    } catch { showToast('❌ Fix failed.'); }
    finally { setFixLoading(false); }
  };

  const applyFix = () => {
    if (fixResult?.fixedCode) {
      setCode(fixResult.fixedCode);
      setFixResult(null);
      setActiveTab('comments');
      showToast('✅ Fix applied to editor!');
    }
  };

  // ── AI Explain Line ───────────────────────────────────────────────────────
  const handleExplainLine = async () => {
    if (!commentLine) return;
    try {
      const res = await api.aiExplain(id, commentLine);
      setExplainResult(res);
      setShowExplainPopup(true);
    } catch { showToast('❌ Could not explain line.'); }
  };

  // ── Version History ────────────────────────────────────────────────────────
  const loadVersions = async () => {
    try {
      const v = await api.getVersions(id);
      setVersions(Array.isArray(v) ? v : []);
    } catch {}
  };

  // ── Comment update callback ────────────────────────────────────────────────
  const handleCommentUpdate = (updated) => {
    setComments(prev => prev.map(c => c._id === updated._id ? updated : c));
  };

  // ── Jump to line ───────────────────────────────────────────────────────────
  const jumpToLine = (line) => {
    if (editorRef.current) {
      editorRef.current.revealLineInCenter(line);
      editorRef.current.setPosition({ lineNumber: line, column: 1 });
      editorRef.current.focus();
    }
  };

  // Tag helpers
  const addTag = (t) => { const v = t.trim().toLowerCase().replace(/\s+/g, '-'); if (v && !tags.includes(v)) setTags(prev => [...prev, v]); };
  const removeTag = (t) => setTags(prev => prev.filter(x => x !== t));

  const visibleComments = filterResolved ? comments : comments.filter(c => !c.resolved);
  const aiComments = comments.filter(c => c.isAi);
  const resolvedCount = comments.filter(c => c.resolved).length;

  // ── NEW SNIPPET FORM ────────────────────────────────────────────────────────
  if (isNew) {
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/')}>← Back</button>
          <h2 style={{ margin: 0 }}>New Code Snippet</h2>
        </div>
        {error && <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: '10px', padding: '0.9rem 1.2rem', marginBottom: '1.5rem', color: 'var(--danger)' }}>⚠️ {error}</div>}

        <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label" htmlFor="snippet-title">Title *</label>
              <input id="snippet-title" placeholder="e.g. Two Sum Algorithm" value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="snippet-lang">Language</label>
              <select id="snippet-lang" value={language} onChange={e => setLanguage(e.target.value)} style={{ background: 'rgba(10,15,30,0.8)' }}>
                {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>

          {/* Tags */}
          <div className="form-group mt-4">
            <label className="form-label">Tags</label>
            <div className="flex gap-2 flex-wrap mb-2">
              {tags.map(t => (
                <span key={t} style={{ background: 'rgba(56,189,248,0.1)', color: 'var(--primary)', border: '1px solid rgba(56,189,248,0.2)', borderRadius: '6px', padding: '0.15rem 0.5rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  #{t} <button onClick={() => removeTag(t)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontSize: '0.9rem' }}>×</button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 flex-wrap mb-2">
              {COMMON_TAGS.filter(t => !tags.includes(t)).map(t => (
                <button key={t} className="btn btn-secondary btn-sm" style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }} onClick={() => addTag(t)}>+{t}</button>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(tagInput); setTagInput(''); }}} placeholder="Custom tag (Enter to add)" style={{ flex: 1 }} />
            </div>
          </div>

          {/* Visibility */}
          <div className="flex items-center gap-3 mt-4">
            <label className="form-label" style={{ margin: 0 }}>Visibility:</label>
            <button className={`btn btn-sm ${isPublic ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setIsPublic(true)}>🌐 Public</button>
            <button className={`btn btn-sm ${!isPublic ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setIsPublic(false)}>🔒 Private</button>
          </div>
        </div>

        <div className="glass-card">
          <div className="flex justify-between items-center mb-4">
            <h3 style={{ margin: 0 }}>Code Editor</h3>
            <div className="flex gap-3">
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/')}>Cancel</button>
              <button id="create-snippet-btn" className="btn btn-primary btn-sm" onClick={handleCreate} disabled={saving}>
                {saving ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Saving...</> : '✅ Save Snippet'}
              </button>
            </div>
          </div>
          <div style={{ height: '500px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
            <Editor height="100%" language={language} theme="vs-dark" value={code} onChange={v => setCode(v || '')} onMount={e => editorRef.current = e}
              options={{ minimap: { enabled: false }, fontSize: 14, lineNumbers: 'on', padding: { top: 12 } }} />
          </div>
        </div>
      </div>
    );
  }

  if (loading) return (
    <div className="flex justify-center items-center" style={{ minHeight: '400px', gap: '1rem' }}>
      <span className="spinner" style={{ width: 36, height: 36 }} />
      <span className="text-muted">Loading snippet...</span>
    </div>
  );

  if (error) return (
    <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
      <h3>{error}</h3>
      <button className="btn btn-primary mt-4" onClick={() => navigate('/')}>Back to Dashboard</button>
    </div>
  );

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)', zIndex: 9999, background: 'var(--bg-elevated)', border: '1px solid var(--glass-border)', borderRadius: '10px', padding: '0.9rem 1.5rem', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', fontWeight: 500, animation: 'slideIn 0.3s ease', whiteSpace: 'nowrap' }}>
          {toast}
        </div>
      )}

      {/* Explain Popup */}
      {showExplainPopup && explainResult && (
        <div className="modal-overlay" onClick={() => setShowExplainPopup(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 style={{ margin: 0 }}>✨ AI Explains Line {explainResult.lineNumber}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowExplainPopup(false)}>✕</button>
            </div>
            <div style={{ background: 'rgba(10,15,30,0.6)', borderRadius: '8px', padding: '0.75rem 1rem', marginBottom: '1rem', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.85rem', color: 'var(--primary)' }}>
              {explainResult.line}
            </div>
            <p style={{ color: 'var(--text-subtle)', lineHeight: 1.7 }}>{explainResult.explanation}</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center mb-4" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div className="flex items-center gap-3">
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/')}>← Back</button>
          <div>
            <h2 style={{ margin: 0 }}>{title}</h2>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="badge badge-primary">{language}</span>
              {!isPublic && <span className="badge" style={{ background: 'rgba(251,191,36,0.1)', color: 'var(--warning)', border: '1px solid rgba(251,191,36,0.2)', fontSize: '0.7rem' }}>🔒 Private</span>}
              {snippet?.forkedFrom && <span className="badge badge-secondary" style={{ fontSize: '0.7rem' }}>🔱 Forked</span>}
              {tags.map(t => <span key={t} style={{ fontSize: '0.7rem', background: 'rgba(56,189,248,0.08)', color: 'var(--primary)', border: '1px solid rgba(56,189,248,0.15)', borderRadius: '4px', padding: '0.05rem 0.4rem' }}>#{t}</span>)}
              <span className="badge" style={{ background: 'rgba(74,222,128,0.1)', color: 'var(--success)', border: '1px solid rgba(74,222,128,0.2)', fontSize: '0.7rem' }}>
                🟢 {liveUsers.length} live
              </span>
            </div>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button className="btn btn-secondary btn-sm" onClick={handleSave} disabled={saving}>
            {saving ? <><span className="spinner" style={{ width: 12, height: 12 }} /> Saving...</> : '💾 Save'}
          </button>
          <button className="btn btn-secondary btn-sm" onClick={handleAIFix} disabled={fixLoading}>
            {fixLoading ? '🔧 Fixing...' : '🔧 AI Fix'}
          </button>
          <button id="ai-review-btn" className="btn btn-primary btn-sm" onClick={handleAIReview} disabled={aiLoading}>
            {aiLoading ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Analyzing...</> : '✨ AI Review'}
          </button>
        </div>
      </div>

      {/* Live Users Avatars */}
      {liveUsers.length > 0 && (
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs text-muted">Live:</span>
          {liveUsers.map((u, i) => (
            <div key={i} title={u.username} style={{ width: 28, height: 28, borderRadius: '50%', background: u.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, color: 'white', border: '2px solid var(--bg-dark)' }}>
              {u.username[0].toUpperCase()}
            </div>
          ))}
        </div>
      )}

      {/* Main Layout */}
      <div className="editor-layout">
        {/* Editor Panel */}
        <div className="editor-panel glass-card" style={{ padding: '1.25rem' }}>
          <div className="flex justify-between items-center mb-3">
            <h3 style={{ margin: 0 }}>Code</h3>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-muted">{code.split('\n').length} lines</span>
              <button className="btn btn-secondary btn-sm" onClick={handleExplainLine} title="AI explains the selected line">
                🔍 Explain L{commentLine}
              </button>
            </div>
          </div>
          <div className="editor-wrap" style={{ height: 'calc(100% - 48px)' }}>
            <Editor
              height="100%" language={language} theme="vs-dark"
              value={code} onChange={handleCodeChange}
              onMount={e => { editorRef.current = e; }}
              options={{ minimap: { enabled: true }, fontSize: 14, lineNumbers: 'on', padding: { top: 12 }, scrollBeyondLastLine: false }}
            />
          </div>
        </div>

        {/* Right Panel */}
        <div className="comments-panel glass-card" style={{ padding: '1.25rem' }}>
          {/* Quality Score */}
          <QualityScore score={qualityScore} breakdown={qualityBreakdown} summary={qualitySummary} />

          {/* Tabs */}
          <div className="flex gap-1 mb-4" style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '8px', padding: '3px' }}>
            {[
              { key: 'comments', label: `💬 Reviews (${comments.length})` },
              { key: 'fix', label: '🔧 Fix' },
              { key: 'history', label: '🕐 History' },
            ].map(tab => (
              <button key={tab.key} onClick={() => { setActiveTab(tab.key); if (tab.key === 'history') loadVersions(); }}
                style={{ flex: 1, padding: '0.4rem 0.2rem', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, transition: 'all 0.15s',
                  background: activeTab === tab.key ? 'rgba(56,189,248,0.15)' : 'transparent',
                  color: activeTab === tab.key ? 'var(--primary)' : 'var(--text-muted)',
                }}>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab: Comments */}
          {activeTab === 'comments' && (
            <>
              <div className="flex justify-between items-center mb-3">
                <div className="flex gap-2">
                  {aiComments.length > 0 && <span className="badge badge-ai">✨ {aiComments.length} AI</span>}
                  {resolvedCount > 0 && <span className="badge badge-success">✓ {resolvedCount}</span>}
                </div>
                <button className="btn-ghost" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}
                  onClick={() => setFilterResolved(v => !v)}>
                  {filterResolved ? 'Hide resolved' : 'Show resolved'}
                </button>
              </div>

              <div className="comments-scroll" style={{ flex: 1, marginBottom: '1rem' }}>
                {visibleComments.length === 0 ? (
                  <div className="empty-state" style={{ padding: '1.5rem 1rem' }}>
                    <div className="empty-state-icon" style={{ fontSize: '2rem' }}>💬</div>
                    <p className="text-muted">No reviews yet. Click "✨ AI Review"!</p>
                  </div>
                ) : visibleComments.map((c, i) => (
                  <div key={c._id || i} onClick={() => jumpToLine(c.lineNumber)} style={{ cursor: 'pointer' }}>
                    <CommentThread comment={c} snippetId={id} onUpdate={handleCommentUpdate} socket={socketRef.current} />
                  </div>
                ))}
                <div ref={commentsEndRef} />
              </div>

              <div className="divider" />
              <form onSubmit={handleAddComment} className="flex flex-col gap-2" style={{ marginTop: '0.75rem' }}>
                <div className="flex gap-2">
                  <input type="number" min="1" value={commentLine} onChange={e => setCommentLine(Number(e.target.value))} style={{ width: '70px', flexShrink: 0, padding: '0.5rem 0.6rem', fontSize: '0.85rem' }} title="Line number" />
                  <input value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="Add a comment..." style={{ flex: 1, padding: '0.5rem 0.75rem', fontSize: '0.85rem' }} />
                </div>
                <button id="add-comment-btn" type="submit" className="btn btn-secondary btn-sm w-full" disabled={!commentText.trim()}>💬 Post Comment</button>
              </form>
            </>
          )}

          {/* Tab: AI Fix */}
          {activeTab === 'fix' && (
            <div className="flex-1" style={{ overflowY: 'auto' }}>
              {!fixResult ? (
                <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                  <div className="empty-state-icon">🔧</div>
                  <p className="text-muted mb-4">Let AI automatically fix bugs, improve readability, and apply best practices.</p>
                  <button className="btn btn-primary" onClick={handleAIFix} disabled={fixLoading}>
                    {fixLoading ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Generating fix...</> : '🔧 Generate AI Fix'}
                  </button>
                </div>
              ) : (
                <div>
                  <div className="card-flat mb-3">
                    <h4 style={{ marginBottom: '0.5rem', color: 'var(--success)' }}>✅ What was changed</h4>
                    <p style={{ fontSize: '0.83rem', color: 'var(--text-subtle)', lineHeight: 1.6 }}>{fixResult.explanation}</p>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn btn-primary btn-sm flex-1" onClick={applyFix}>✅ Apply Fix to Editor</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => setFixResult(null)}>Discard</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab: History */}
          {activeTab === 'history' && (
            <div className="comments-scroll" style={{ flex: 1 }}>
              {versions.length === 0 ? (
                <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                  <div className="empty-state-icon">🕐</div>
                  <p className="text-muted">No version history yet. Save the snippet to create versions.</p>
                </div>
              ) : [...versions].reverse().map((v, i) => (
                <div key={i} className="card-flat mb-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-bold">Version {versions.length - i}</span>
                    <span className="text-xs text-muted">{new Date(v.savedAt).toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-muted">{v.code?.split('\n').length} lines</p>
                  <button className="btn btn-secondary btn-sm mt-2" onClick={() => { setCode(v.code); setActiveTab('comments'); showToast('🕐 Restored to version ' + (versions.length - i)); }}>
                    ↩ Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI Chat Floating Button */}
      {snippet?._id && <AIChat snippetId={snippet._id} />}
    </div>
  );
}
