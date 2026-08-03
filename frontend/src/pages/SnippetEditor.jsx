import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { io } from 'socket.io-client';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const LANGUAGES = ['javascript', 'python', 'java', 'typescript', 'cpp', 'go', 'rust', 'html', 'css'];

export default function SnippetEditor() {
  const { id } = useParams();
  const isNew = id === 'new';
  const { user } = useAuth();
  const navigate = useNavigate();

  // State
  const [snippet, setSnippet] = useState(null);
  const [code, setCode] = useState('// Start coding here...\n');
  const [language, setLanguage] = useState('javascript');
  const [title, setTitle] = useState('');
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [commentLine, setCommentLine] = useState(1);
  const [loading, setLoading] = useState(!isNew);
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showNewForm, setShowNewForm] = useState(isNew);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [liveUsers, setLiveUsers] = useState(1);

  const socketRef = useRef(null);
  const editorRef = useRef(null);
  const commentsEndRef = useRef(null);

  // Toast helper
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Socket.io setup
  useEffect(() => {
    if (isNew) return;

    const socket = io('http://localhost:5001');
    socketRef.current = socket;

    socket.emit('join_snippet', id);

    socket.on('receive_comment', (comment) => {
      setComments(prev => [...prev, comment]);
      commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });

    socket.on('user_joined', () => setLiveUsers(prev => prev + 1));
    socket.on('user_left', () => setLiveUsers(prev => Math.max(1, prev - 1)));

    return () => socket.close();
  }, [id, isNew]);

  // Fetch snippet data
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
        setComments(data.comments || []);
      } else {
        setError('Snippet not found.');
      }
    } catch (err) {
      setError('Failed to load snippet. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  // Create new snippet
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) { setError('Title is required.'); return; }
    setSaving(true);
    setError('');
    try {
      const data = await api.createSnippet({
        title, code, language,
        authorId: user?.id || null,
      });
      if (data._id) {
        navigate(`/snippet/${data._id}`, { replace: true });
      } else {
        setError(data.msg || 'Failed to create snippet.');
      }
    } catch (err) {
      setError('Failed to save snippet. Is the backend running?');
    } finally {
      setSaving(false);
    }
  };

  // Add manual comment
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      const comment = await api.addComment(id, {
        lineNumber: commentLine,
        text: commentText,
        authorId: user?.id || null,
      });
      if (comment._id) {
        setComments(prev => [...prev, comment]);
        socketRef.current?.emit('new_comment', { ...comment, snippetId: id });
        setCommentText('');
        commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        showToast('✅ Comment added!');
      }
    } catch (err) {
      showToast('❌ Failed to add comment.');
    }
  };

  // AI Review
  const handleAIReview = async () => {
    if (!snippet?._id) return;
    setAiLoading(true);
    showToast('🤖 Sending code to AI for review...');
    try {
      const result = await api.requestAIReview(snippet._id);
      if (Array.isArray(result) && result.length > 0) {
        setComments(prev => [...prev, ...result]);
        result.forEach(c => socketRef.current?.emit('new_comment', { ...c, snippetId: id }));
        showToast(`✨ AI added ${result.length} review comment(s)!`);
        commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      } else {
        showToast('✅ AI reviewed the code — no issues found!');
      }
    } catch (err) {
      showToast('❌ AI review failed. Check your Gemini API key in backend/.env');
    } finally {
      setAiLoading(false);
    }
  };

  // Jump to line in editor on comment click
  const jumpToLine = (line) => {
    if (editorRef.current) {
      editorRef.current.revealLineInCenter(line);
      editorRef.current.setPosition({ lineNumber: line, column: 1 });
      editorRef.current.focus();
    }
  };

  // ─── NEW SNIPPET FORM ───────────────────────────────────────────────────────
  if (isNew) {
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/')}>← Back</button>
          <h2 style={{ margin: 0 }}>New Code Snippet</h2>
        </div>

        {error && (
          <div style={{
            background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)',
            borderRadius: '10px', padding: '0.9rem 1.2rem', marginBottom: '1.5rem', color: 'var(--danger)'
          }}>⚠️ {error}</div>
        )}

        <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label" htmlFor="snippet-title">Snippet Title *</label>
              <input
                id="snippet-title"
                placeholder="e.g. Two Sum Algorithm"
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="snippet-lang">Language</label>
              <select id="snippet-lang" value={language} onChange={e => setLanguage(e.target.value)}
                style={{ background: 'rgba(10,15,30,0.8)' }}>
                {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <div className="flex justify-between items-center mb-4">
            <h3 style={{ margin: 0 }}>Code Editor</h3>
            <div className="flex gap-3">
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/')}>Cancel</button>
              <button
                id="create-snippet-btn"
                className="btn btn-primary btn-sm"
                onClick={handleCreate}
                disabled={saving}
              >
                {saving ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Saving...</> : '✅ Save Snippet'}
              </button>
            </div>
          </div>
          <div style={{ height: '500px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
            <Editor
              height="100%"
              language={language}
              theme="vs-dark"
              value={code}
              onChange={v => setCode(v || '')}
              onMount={e => editorRef.current = e}
              options={{ minimap: { enabled: false }, fontSize: 14, lineNumbers: 'on', padding: { top: 12 } }}
            />
          </div>
        </div>
      </div>
    );
  }

  // ─── LOADING ─────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex justify-center items-center" style={{ minHeight: '400px', gap: '1rem' }}>
        <span className="spinner" style={{ width: 36, height: 36 }} />
        <span className="text-muted">Loading snippet...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
        <h3>{error}</h3>
        <button className="btn btn-primary mt-4" onClick={() => navigate('/')}>Back to Dashboard</button>
      </div>
    );
  }

  // ─── SNIPPET VIEWER ──────────────────────────────────────────────────────────
  const aiComments = comments.filter(c => c.isAi);
  const userComments = comments.filter(c => !c.isAi);

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 9999,
          background: 'var(--bg-elevated)', border: '1px solid var(--glass-border)',
          borderRadius: '10px', padding: '0.9rem 1.3rem',
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)', fontWeight: 500,
          animation: 'slideIn 0.3s ease',
        }}>
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-3">
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/')}>← Back</button>
          <div>
            <h2 style={{ margin: 0 }}>{title}</h2>
            <div className="flex items-center gap-2 mt-2">
              <span className="badge badge-primary">{language}</span>
              {snippet?.author && (
                <span className="text-xs text-muted">by {snippet.author.username}</span>
              )}
              <span className="badge" style={{ background: 'rgba(74,222,128,0.1)', color: 'var(--success)', border: '1px solid rgba(74,222,128,0.2)' }}>
                🟢 {liveUsers} live
              </span>
            </div>
          </div>
        </div>
        <button
          id="ai-review-btn"
          className="btn btn-primary"
          onClick={handleAIReview}
          disabled={aiLoading}
        >
          {aiLoading
            ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Analyzing...</>
            : '✨ Request AI Review'}
        </button>
      </div>

      {/* Editor Layout */}
      <div className="editor-layout">
        {/* Code Editor */}
        <div className="editor-panel glass-card" style={{ padding: '1.25rem' }}>
          <div className="flex justify-between items-center mb-3">
            <h3 style={{ margin: 0 }}>Code</h3>
            <span className="text-xs font-mono text-muted">
              {code.split('\n').length} lines
            </span>
          </div>
          <div className="editor-wrap" style={{ height: 'calc(100% - 48px)' }}>
            <Editor
              height="100%"
              language={language}
              theme="vs-dark"
              value={code}
              onChange={v => setCode(v || '')}
              onMount={e => editorRef.current = e}
              options={{
                minimap: { enabled: true },
                fontSize: 14,
                lineNumbers: 'on',
                readOnly: false,
                padding: { top: 12 },
                scrollBeyondLastLine: false,
              }}
            />
          </div>
        </div>

        {/* Comments Panel */}
        <div className="comments-panel glass-card" style={{ padding: '1.25rem' }}>
          {/* Summary */}
          <div className="flex items-center justify-between mb-4">
            <h3 style={{ margin: 0 }}>Reviews</h3>
            <div className="flex gap-2">
              {aiComments.length > 0 && (
                <span className="badge badge-ai">✨ {aiComments.length} AI</span>
              )}
              {userComments.length > 0 && (
                <span className="badge badge-secondary">💬 {userComments.length}</span>
              )}
            </div>
          </div>

          {/* Comments List */}
          <div className="comments-scroll" style={{ flex: 1, marginBottom: '1rem' }}>
            {comments.length === 0 ? (
              <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                <div className="empty-state-icon">💬</div>
                <p className="text-muted">No reviews yet.<br />Click "Request AI Review" to start!</p>
              </div>
            ) : (
              <>
                {comments.map((c, i) => (
                  <div
                    key={c._id || i}
                    className={`comment-item ${c.isAi ? 'is-ai' : 'is-user'}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => jumpToLine(c.lineNumber)}
                    title="Click to jump to this line"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        {c.isAi ? (
                          <span className="badge badge-ai" style={{ fontSize: '0.7rem' }}>✨ AI</span>
                        ) : (
                          <span className="badge badge-secondary" style={{ fontSize: '0.7rem' }}>
                            👤 {c.author?.username || user?.username || 'You'}
                          </span>
                        )}
                      </div>
                      <span
                        className="font-mono text-xs"
                        style={{
                          background: 'rgba(56,189,248,0.1)',
                          color: 'var(--primary)',
                          padding: '0.1rem 0.5rem',
                          borderRadius: '4px',
                        }}
                      >
                        L{c.lineNumber}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.85rem', lineHeight: 1.5, color: 'var(--text-subtle)' }}>
                      {c.text}
                    </p>
                  </div>
                ))}
                <div ref={commentsEndRef} />
              </>
            )}
          </div>

          {/* Add Comment Form */}
          <div className="divider" />
          <form onSubmit={handleAddComment} className="flex flex-col gap-2" style={{ marginTop: '0.75rem' }}>
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                value={commentLine}
                onChange={e => setCommentLine(Number(e.target.value))}
                style={{ width: '70px', flexShrink: 0, padding: '0.5rem 0.6rem', fontSize: '0.85rem' }}
                placeholder="Line"
                title="Line number"
              />
              <input
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                style={{ flex: 1, padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
              />
            </div>
            <button id="add-comment-btn" type="submit" className="btn btn-secondary btn-sm w-full" disabled={!commentText.trim()}>
              💬 Post Comment
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
