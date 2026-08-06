const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export const api = {
  // Auth
  register: (data) => fetch(`${API_BASE}/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()),
  login: (data) => fetch(`${API_BASE}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()),

  // Snippets
  getSnippets: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return fetch(`${API_BASE}/snippets${q ? '?' + q : ''}`).then(r => r.json());
  },
  getSnippet: (id) => fetch(`${API_BASE}/snippets/${id}`).then(r => r.json()),
  createSnippet: (data) => fetch(`${API_BASE}/snippets`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()),
  updateSnippet: (id, data) => fetch(`${API_BASE}/snippets/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()),
  forkSnippet: (id, data) => fetch(`${API_BASE}/snippets/${id}/fork`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()),
  getVersions: (id) => fetch(`${API_BASE}/snippets/${id}/versions`).then(r => r.json()),

  // Comments
  addComment: (snippetId, data) => fetch(`${API_BASE}/snippets/${snippetId}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()),
  resolveComment: (snippetId, commentId) => fetch(`${API_BASE}/snippets/${snippetId}/comments/${commentId}/resolve`, { method: 'PATCH' }).then(r => r.json()),
  addReply: (snippetId, commentId, data) => fetch(`${API_BASE}/snippets/${snippetId}/comments/${commentId}/replies`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()),
  addReaction: (snippetId, commentId, data) => fetch(`${API_BASE}/snippets/${snippetId}/comments/${commentId}/react`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()),

  // AI
  requestAIReview: (snippetId) => fetch(`${API_BASE}/ai/${snippetId}/review`, { method: 'POST' }).then(r => r.json()),
  aiChat: (snippetId, question) => fetch(`${API_BASE}/ai/${snippetId}/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question }) }).then(r => r.json()),
  aiFix: (snippetId, issue) => fetch(`${API_BASE}/ai/${snippetId}/fix`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ issue }) }).then(r => r.json()),
  aiExplain: (snippetId, lineNumber) => fetch(`${API_BASE}/ai/${snippetId}/explain`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lineNumber }) }).then(r => r.json()),

  // Users
  getProfile: (username) => fetch(`${API_BASE}/users/${username}`).then(r => r.json()),

  // Notifications
  getNotifications: (userId) => fetch(`${API_BASE}/notifications/${userId}`).then(r => r.json()),
  markAllRead: (userId) => fetch(`${API_BASE}/notifications/${userId}/read-all`, { method: 'PATCH' }).then(r => r.json()),
};
