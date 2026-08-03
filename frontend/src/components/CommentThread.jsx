import { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const EMOJIS = ['👍', '❤️', '🔥', '🤔'];

export default function CommentThread({ comment, snippetId, onUpdate, socket }) {
  const { user } = useAuth();
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const [showReplies, setShowReplies] = useState(false);

  const handleResolve = async () => {
    const updated = await api.resolveComment(snippetId, comment._id);
    onUpdate(updated);
    socket?.emit('comment_resolved', { snippetId, commentId: comment._id, resolved: updated.resolved });
  };

  const handleReaction = async (emoji) => {
    if (!user?.id) return;
    const updated = await api.addReaction(snippetId, comment._id, { emoji, userId: user.id });
    onUpdate(updated);
    socket?.emit('comment_reaction', { snippetId, commentId: comment._id, emoji });
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setReplyLoading(true);
    const updated = await api.addReply(snippetId, comment._id, { text: replyText, authorId: user?.id });
    setReplyText('');
    setShowReply(false);
    setShowReplies(true);
    onUpdate(updated);
    setReplyLoading(false);
  };

  const getReactionCount = (emoji) => (comment.reactions?.[emoji]?.length || 0);

  const timeAgo = (d) => {
    const s = Math.floor((new Date() - new Date(d)) / 1000);
    if (s < 60) return 'now'; if (s < 3600) return `${Math.floor(s/60)}m ago`; return `${Math.floor(s/3600)}h ago`;
  };

  return (
    <div className={`comment-item ${comment.isAi ? 'is-ai' : 'is-user'} ${comment.resolved ? 'resolved' : ''}`}
      style={{ opacity: comment.resolved ? 0.55 : 1 }}>

      {/* Header */}
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2">
          {comment.isAi
            ? <span className="badge badge-ai" style={{ fontSize: '0.7rem' }}>✨ AI</span>
            : <span className="badge badge-secondary" style={{ fontSize: '0.7rem' }}>👤 {comment.author?.username || 'Anonymous'}</span>}
          {comment.resolved && <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>✓ Resolved</span>}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs" style={{ background: 'rgba(56,189,248,0.1)', color: 'var(--primary)', padding: '0.1rem 0.45rem', borderRadius: '4px' }}>
            L{comment.lineNumber}
          </span>
          <span className="text-xs text-muted">{timeAgo(comment.createdAt)}</span>
        </div>
      </div>

      {/* Text */}
      <p style={{ fontSize: '0.83rem', lineHeight: 1.5, color: 'var(--text-subtle)', marginBottom: '0.6rem' }}>
        {comment.text}
      </p>

      {/* Reactions */}
      <div className="flex items-center gap-2 flex-wrap" style={{ marginBottom: '0.5rem' }}>
        {EMOJIS.map(emoji => {
          const count = getReactionCount(emoji);
          const reacted = comment.reactions?.[emoji]?.includes(user?.id);
          return (
            <button key={emoji} onClick={() => handleReaction(emoji)}
              style={{
                background: reacted ? 'rgba(56,189,248,0.15)' : 'rgba(255,255,255,0.04)',
                border: reacted ? '1px solid rgba(56,189,248,0.3)' : '1px solid var(--glass-border)',
                borderRadius: '99px', padding: '0.15rem 0.5rem',
                cursor: 'pointer', fontSize: '0.78rem', color: 'var(--text-main)',
                display: 'flex', alignItems: 'center', gap: '3px',
                transition: 'all 0.15s',
              }}>
              {emoji} {count > 0 && <span style={{ color: 'var(--text-muted)' }}>{count}</span>}
            </button>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
        <button className="btn-ghost text-xs" style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem', cursor: 'pointer', background: 'none', border: 'none', color: 'var(--text-muted)' }}
          onClick={() => setShowReply(v => !v)}>
          ↩ Reply
        </button>
        {comment.replies?.length > 0 && (
          <button className="btn-ghost text-xs" style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem', cursor: 'pointer', background: 'none', border: 'none', color: 'var(--text-muted)' }}
            onClick={() => setShowReplies(v => !v)}>
            {showReplies ? '▲' : '▼'} {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
          </button>
        )}
        <button className="btn-ghost text-xs" style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem', cursor: 'pointer', background: 'none', border: 'none', color: comment.resolved ? 'var(--success)' : 'var(--text-muted)' }}
          onClick={handleResolve}>
          {comment.resolved ? '✓ Resolved' : '○ Resolve'}
        </button>
      </div>

      {/* Reply Form */}
      {showReply && (
        <form onSubmit={handleReply} className="flex gap-2 mt-2">
          <input value={replyText} onChange={e => setReplyText(e.target.value)}
            placeholder="Write a reply..." style={{ flex: 1, padding: '0.4rem 0.6rem', fontSize: '0.8rem' }} />
          <button type="submit" className="btn btn-primary btn-sm" disabled={replyLoading || !replyText.trim()}>
            {replyLoading ? '...' : '→'}
          </button>
        </form>
      )}

      {/* Replies */}
      {showReplies && comment.replies?.length > 0 && (
        <div style={{ marginTop: '0.6rem', paddingLeft: '0.75rem', borderLeft: '2px solid var(--glass-border)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {comment.replies.map((r, i) => (
            <div key={i} style={{ fontSize: '0.8rem' }}>
              <div className="flex items-center gap-2 mb-1">
                <span style={{ color: 'var(--secondary)', fontSize: '0.75rem', fontWeight: 600 }}>
                  {r.isAi ? '✨ AI' : `👤 ${r.author?.username || 'Anonymous'}`}
                </span>
                <span className="text-xs text-muted">{timeAgo(r.createdAt)}</span>
              </div>
              <p style={{ color: 'var(--text-subtle)', lineHeight: 1.4 }}>{r.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
