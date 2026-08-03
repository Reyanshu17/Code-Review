const API_BASE = 'http://localhost:5001/api';

export const api = {
  // Auth
  register: (data) =>
    fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),

  login: (data) =>
    fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),

  // Snippets
  getSnippets: () =>
    fetch(`${API_BASE}/snippets`).then(r => r.json()),

  getSnippet: (id) =>
    fetch(`${API_BASE}/snippets/${id}`).then(r => r.json()),

  createSnippet: (data) =>
    fetch(`${API_BASE}/snippets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),

  addComment: (snippetId, data) =>
    fetch(`${API_BASE}/snippets/${snippetId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),

  // AI Review
  requestAIReview: (snippetId) =>
    fetch(`${API_BASE}/ai/${snippetId}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }).then(r => r.json()),
};
