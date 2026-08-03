import { useState, useRef, useEffect } from 'react';
import { api } from '../services/api';

export default function AIChat({ snippetId }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hi! I\'m your AI assistant. Ask me anything about this code.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const q = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: q }]);
    setLoading(true);
    try {
      const res = await api.aiChat(snippetId, q);
      setMessages(prev => [...prev, { role: 'ai', text: res.answer || 'Sorry, I couldn\'t answer that.' }]);
    } catch {
      setMessages(prev => [...prev, { role: 'ai', text: '⚠️ Could not connect to AI. Check your API key.' }]);
    } finally {
      setLoading(false);
    }
  };

  const quickQuestions = ['What does this code do?', 'Find potential bugs', 'How can I optimize this?', 'Is this code secure?'];

  return (
    <>
      {/* Floating Toggle Button */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 300,
          width: '56px', height: '56px', borderRadius: '50%',
          background: 'linear-gradient(135deg, #38bdf8, #818cf8)',
          border: 'none', cursor: 'pointer', fontSize: '1.4rem',
          boxShadow: '0 4px 20px rgba(56,189,248,0.5)',
          transition: 'transform 0.2s, box-shadow 0.2s',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transform: open ? 'scale(0.9)' : 'scale(1)',
        }}
        title="AI Chat Assistant"
      >
        {open ? '✕' : '🤖'}
      </button>

      {/* Chat Panel */}
      {open && (
        <div style={{
          position: 'fixed', bottom: '5.5rem', right: '2rem', zIndex: 299,
          width: '340px', height: '480px',
          background: 'var(--bg-elevated)', border: '1px solid var(--glass-border)',
          borderRadius: '16px', boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
          animation: 'modalIn 0.25s ease',
        }}>
          {/* Header */}
          <div style={{
            padding: '0.9rem 1rem', background: 'linear-gradient(135deg, rgba(56,189,248,0.15), rgba(129,140,248,0.15))',
            borderBottom: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}>
            <span style={{ fontSize: '1.2rem' }}>🤖</span>
            <div>
              <strong style={{ fontSize: '0.9rem' }}>AI Code Assistant</strong>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Powered by Gemini</p>
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)', animation: 'pulse 2s infinite' }} />
              <span style={{ fontSize: '0.7rem', color: 'var(--success)' }}>Online</span>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {messages.map((m, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
              }}>
                <div style={{
                  maxWidth: '85%', padding: '0.6rem 0.9rem',
                  borderRadius: m.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                  background: m.role === 'user'
                    ? 'linear-gradient(135deg, #38bdf8, #818cf8)'
                    : 'rgba(255,255,255,0.06)',
                  border: m.role === 'ai' ? '1px solid var(--glass-border)' : 'none',
                  fontSize: '0.83rem', lineHeight: 1.5, color: 'var(--text-main)',
                  whiteSpace: 'pre-wrap',
                }}>
                  {m.role === 'ai' && <span style={{ marginRight: '0.3rem' }}>✨</span>}
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex', gap: '4px', alignItems: 'center', padding: '0.4rem 0.75rem' }}>
                {[0,1,2].map(i => (
                  <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--primary)', animation: `pulse 1.2s ${i * 0.2}s infinite` }} />
                ))}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Questions */}
          {messages.length === 1 && (
            <div style={{ padding: '0 0.75rem 0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {quickQuestions.map((q, i) => (
                <button key={i} className="btn btn-secondary btn-sm" style={{ fontSize: '0.72rem', padding: '0.25rem 0.6rem' }}
                  onClick={() => { setInput(q); }}>
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={{ padding: '0.75rem', borderTop: '1px solid var(--glass-border)', display: 'flex', gap: '0.5rem' }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
              placeholder="Ask about the code..."
              style={{ flex: 1, padding: '0.5rem 0.75rem', fontSize: '0.83rem', borderRadius: '8px' }}
              disabled={loading}
            />
            <button className="btn btn-primary btn-sm" onClick={send} disabled={loading || !input.trim()}>→</button>
          </div>
        </div>
      )}
    </>
  );
}
