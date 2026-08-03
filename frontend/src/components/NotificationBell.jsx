import { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function NotificationBell({ socket }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const fetchNotifs = async () => {
    if (!user?.id) return;
    try {
      const data = await api.getNotifications(user.id);
      if (data.notifications) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 15000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (!socket || !user?.id) return;
    socket.on(`notification_${user.id}`, (notif) => {
      setNotifications(prev => [notif, ...prev]);
      setUnreadCount(prev => prev + 1);
    });
  }, [socket, user]);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleOpen = async () => {
    setOpen(o => !o);
    if (!open && unreadCount > 0 && user?.id) {
      await api.markAllRead(user.id);
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    }
  };

  const icons = { new_comment: '💬', mention: '📣', ai_done: '✨', fork: '🔱', reply: '↩️', reaction: '❤️' };
  const timeAgo = (d) => {
    const s = Math.floor((new Date() - new Date(d)) / 1000);
    if (s < 60) return 'now'; if (s < 3600) return `${Math.floor(s/60)}m`; return `${Math.floor(s/3600)}h`;
  };

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button className="btn btn-ghost" onClick={handleOpen} style={{ position: 'relative', fontSize: '1.2rem', padding: '0.4rem' }}>
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: 0, right: 0,
            background: 'var(--danger)', color: 'white',
            borderRadius: '99px', fontSize: '0.65rem', fontWeight: 700,
            minWidth: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '0 3px', lineHeight: 1,
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div style={{
          position: 'absolute', right: 0, top: 'calc(100% + 8px)',
          width: '320px', maxHeight: '420px',
          background: 'var(--bg-elevated)', border: '1px solid var(--glass-border)',
          borderRadius: '14px', boxShadow: '0 16px 48px rgba(0,0,0,0.5)',
          zIndex: 200, overflow: 'hidden', display: 'flex', flexDirection: 'column',
        }}>
          <div style={{ padding: '0.9rem 1rem', borderBottom: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '0.9rem' }}>Notifications</strong>
            <span className="text-xs text-muted">{notifications.length} total</span>
          </div>
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {notifications.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '2rem' }}>🔕</div>
                <p className="text-sm mt-2">No notifications yet</p>
              </div>
            ) : notifications.map((n, i) => (
              <div key={i} style={{
                padding: '0.75rem 1rem',
                borderBottom: '1px solid var(--glass-border)',
                background: !n.read ? 'rgba(56,189,248,0.05)' : 'transparent',
                display: 'flex', gap: '0.6rem', alignItems: 'flex-start',
              }}>
                <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>{icons[n.type] || '🔔'}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.83rem', color: 'var(--text-subtle)', lineHeight: 1.4 }}>{n.message}</p>
                  <span className="text-xs text-muted">{timeAgo(n.createdAt)}</span>
                </div>
                {!n.read && <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, marginTop: 4 }} />}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
